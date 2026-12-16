import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Heart, ShoppingBag, SlidersHorizontal, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { filterProducts, formatPrice, sortProducts, type Product, type ProductSortOrder } from './catalog'
import MainNav from './MainNav'
import { StorefrontApiError, storefrontRequest } from './storefrontApi'
import './products.css'

const sortOptions: { value: ProductSortOrder; label: string }[] = [
  { value: 'newest', label: 'En yeni' },
  { value: 'price-asc', label: 'Fiyat: artan' },
  { value: 'price-desc', label: 'Fiyat: azalan' },
  { value: 'name-asc', label: 'İsim: A-Z' },
  { value: 'name-desc', label: 'İsim: Z-A' },
]

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [category, setCategory] = useState('Tümü')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<ProductSortOrder>('newest')
  const [priceLimit, setPriceLimit] = useState<number | null>(null)
  const [favorites, setFavorites] = useState<number[]>([])
  const [cartCount, setCartCount] = useState(0)
  const [accountStatus, setAccountStatus] = useState<'checking' | 'guest' | 'customer'>('checking')
  const [interactionMessage, setInteractionMessage] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)
  const [pendingProductId, setPendingProductId] = useState<number | null>(null)
  const [productError, setProductError] = useState('')
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/products')
      .then(async (response) => {
        if (!response.ok) throw new Error('Ürün kataloğu şu anda yüklenemiyor.')
        const result = await response.json() as { products: Product[] }
        if (active) {
          setProducts(result.products)
          setProductError('')
        }
      })
      .catch((error: unknown) => {
        if (active) setProductError(error instanceof Error ? error.message : 'Ürün kataloğu yüklenemedi.')
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    storefrontRequest<{ user: { role: string } }>('/api/auth/me')
      .then(({ user }) => {
        if (!active) return
        if (user.role !== 'customer') {
          setAccountStatus('guest')
          return
        }
        setAccountStatus('customer')
        return Promise.all([
          storefrontRequest<{ cartCount: number }>('/api/cart'),
          storefrontRequest<{ productIds: number[] }>('/api/favorites'),
        ]).then(([cart, favoriteResult]) => {
          if (active) {
            setCartCount(cart.cartCount)
            setFavorites(favoriteResult.productIds)
          }
        })
      })
      .catch((error: unknown) => {
        if (!active) return
        if (!(error instanceof StorefrontApiError && error.status === 401)) {
          setInteractionMessage(error instanceof Error ? error.message : 'Hesap verileri yüklenemedi.')
        }
        setAccountStatus('guest')
      })
    return () => { active = false }
  }, [])

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))]
      .sort((left, right) => left.localeCompare(right, 'tr')),
    [products],
  )

  const highestPrice = useMemo(
    () => products.reduce((highest, product) => Math.max(highest, product.price), 0),
    [products],
  )

  const visibleProducts = useMemo(() => {
    const filtered = filterProducts(products, category, searchQuery)
      .filter((product) => priceLimit === null || product.price <= priceLimit)
    return sortProducts(filtered, sortOrder)
  }, [category, priceLimit, products, searchQuery, sortOrder])

  const toggleFavorite = async (id: number) => {
    setInteractionMessage('')
    setNeedsLogin(false)
    if (accountStatus !== 'customer') {
      setInteractionMessage(
        accountStatus === 'checking'
          ? 'Hesap durumunuz kontrol ediliyor; tekrar deneyin.'
          : 'Favorilerinizi kullanmak için giriş yapın.',
      )
      setNeedsLogin(accountStatus !== 'checking')
      return
    }

    const isFavorite = favorites.includes(id)
    setPendingProductId(id)
    try {
      await storefrontRequest<void>(`/api/favorites/${id}`, { method: isFavorite ? 'DELETE' : 'POST' })
      setFavorites((current) =>
        isFavorite ? current.filter((item) => item !== id) : [...current, id],
      )
      setInteractionMessage(isFavorite ? 'Ürün favorilerden çıkarıldı.' : 'Ürün favorilere eklendi.')
    } catch (error: unknown) {
      if (error instanceof StorefrontApiError && error.status === 401) {
        setAccountStatus('guest')
        setNeedsLogin(true)
        setInteractionMessage('Favorilerinizi kullanmak için giriş yapın.')
        return
      }
      setInteractionMessage(error instanceof Error ? error.message : 'Favori güncellenemedi.')
    } finally {
      setPendingProductId(null)
    }
  }

  const addToCart = async (id: number) => {
    setInteractionMessage('')
    setNeedsLogin(false)
    if (accountStatus !== 'customer') {
      setInteractionMessage(
        accountStatus === 'checking'
          ? 'Hesap durumunuz kontrol ediliyor; tekrar deneyin.'
          : 'Sepetinizi kullanmak için giriş yapın.',
      )
      setNeedsLogin(accountStatus !== 'checking')
      return
    }

    setPendingProductId(id)
    try {
      const result = await storefrontRequest<{ cartCount: number }>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId: id, quantity: 1 }),
      })
      setCartCount(result.cartCount)
      setInteractionMessage('Ürün sepete eklendi.')
    } catch (error: unknown) {
      if (error instanceof StorefrontApiError && error.status === 401) {
        setAccountStatus('guest')
        setNeedsLogin(true)
        setInteractionMessage('Sepetinizi kullanmak için giriş yapın.')
        return
      }
      setInteractionMessage(error instanceof Error ? error.message : 'Ürün sepete eklenemedi.')
    } finally {
      setPendingProductId(null)
    }
  }

  const clearFilters = () => {
    setCategory('Tümü')
    setSearchQuery('')
    setPriceLimit(null)
  }

  return (
    <div className="app products-page">
      <div className="announcement">
        <span>2.000 TL ve üzeri siparişlerde ücretsiz kargo</span>
      </div>
      <header className="header product-listing-header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">KARTON</Link>
        <MainNav />
        <div className="header-actions">
          <Link className="icon-button" to="/account" aria-label="Hesabım" title="Hesabım">
            <UserRound size={20} />
          </Link>
          <Link className="icon-button" to="/favorites" aria-label={`Favoriler (${favorites.length})`} title="Favoriler">
            <Heart size={20} />
            {favorites.length > 0 && <span className="cart-count">{favorites.length}</span>}
          </Link>
          <Link className="icon-button cart-button" to="/cart" aria-label={`Sepet (${cartCount})`} title="Sepet">
            <ShoppingBag size={20} />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
        </div>
      </header>

      <main className="listing-content">
        <nav className="listing-breadcrumb" aria-label="Sayfa yolu">
          <Link to="/">Ana sayfa</Link>
          <ArrowRight size={14} aria-hidden="true" />
          <span>Ürünler</span>
        </nav>

        <div className="listing-heading">
          <div className="listing-title">
            <h1>Ürünler</h1>
            <span>{visibleProducts.length} ürün bulundu</span>
          </div>
          <label className="sort-control">
            Sırala
            <select
              aria-label="Sırala"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as ProductSortOrder)}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="listing-layout">
          <aside className="listing-sidebar" aria-label="Ürün filtreleri">
            <section className="listing-filter-card">
              <div className="filter-heading">
                <h2><SlidersHorizontal size={19} /> Filtrele</h2>
                <button type="button" onClick={clearFilters}>Temizle</button>
              </div>
              <label className="filter-field">
                Kategori
                <select aria-label="Kategori" value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="Tümü">Tüm kategoriler</option>
                  {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="filter-field">
                Ürün ara
                <input
                  type="search"
                  placeholder="Ürün adı veya açıklama"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </label>
              <div className="filter-field">
                <label htmlFor="price-limit">En yüksek fiyat</label>
                <input
                  id="price-limit"
                  type="range"
                  min={0}
                  max={highestPrice || 1}
                  step={Math.max(1, Math.ceil((highestPrice || 1) / 100))}
                  value={priceLimit ?? highestPrice}
                  onChange={(event) => setPriceLimit(Number(event.target.value))}
                  disabled={highestPrice === 0}
                />
                <div className="price-range-labels">
                  <span>0 TL</span>
                  <strong>{formatPrice(priceLimit ?? highestPrice)}</strong>
                </div>
              </div>
            </section>
            <section className="listing-shipping-card">
              <ShoppingBag size={22} />
              <div>
                <strong>Ücretsiz kargo</strong>
                <p>2.000 TL üzeri siparişlerde kargo bizden.</p>
              </div>
            </section>
          </aside>

          <section className="listing-results" aria-label="Ürün sonuçları">
            {productError && <p className="catalog-message" role="alert">{productError}</p>}
            {!productError && isLoadingProducts && (
              <p className="catalog-message" role="status">Ürünler yükleniyor...</p>
            )}
            {!productError && !isLoadingProducts && products.length === 0 && (
              <p className="catalog-message">Henüz yayında ürün bulunmuyor.</p>
            )}
            {!productError && !isLoadingProducts && products.length > 0 && visibleProducts.length === 0 && (
              <div className="listing-empty">
                <h2>Aramanızla eşleşen ürün bulunamadı</h2>
                <p>Filtrelerinizi değiştirerek tekrar deneyin.</p>
                <button type="button" onClick={clearFilters}>Filtreleri temizle</button>
              </div>
            )}
            <div className="listing-grid">
              {visibleProducts.map((product) => (
                <article className="listing-product-card" key={product.id}>
                  <div className="listing-product-image">
                    <Link to={`/products/${product.id}`} aria-label={`${product.name} ürün detayını görüntüle`}>
                      {product.imageUrl
                        ? <img src={product.imageUrl} alt={product.name} />
                        : <span>Görsel eklenmedi</span>}
                    </Link>
                    <span className="listing-product-category">{product.category}</span>
                    <button
                      className={favorites.includes(product.id) ? 'listing-favorite is-favorite' : 'listing-favorite'}
                      type="button"
                      aria-label={favorites.includes(product.id)
                        ? `${product.name} favorilerden çıkar`
                        : `${product.name} favorilere ekle`}
                      disabled={pendingProductId === product.id}
                      onClick={() => void toggleFavorite(product.id)}
                    >
                      <Heart size={18} fill={favorites.includes(product.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="listing-product-info">
                    <h2><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
                    <strong className="listing-product-price">{formatPrice(product.price)}</strong>
                    <button
                      className="listing-add-button"
                      type="button"
                      disabled={pendingProductId === product.id}
                      onClick={() => void addToCart(product.id)}
                    >
                      <ShoppingBag size={16} />
                      {pendingProductId === product.id ? 'İşleniyor...' : 'Sepete ekle'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {interactionMessage && (
              <p className="catalog-message" role={needsLogin ? 'alert' : 'status'}>
                {interactionMessage}{needsLogin && <> <Link to="/account">Hesabınıza giriş yapın</Link></>}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
