import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Heart,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'
import { Link } from 'react-router'
import { filterProducts, formatPrice, type Product } from './catalog'
import MainNav from './MainNav'
import { StorefrontApiError, storefrontRequest } from './storefrontApi'

const categories = ['Tümü', 'Oturma Odası', 'Yemek Odası', 'Yatak Odası', 'Aydınlatma']

export default function App() {
  const [category, setCategory] = useState('Tümü')
  const [products, setProducts] = useState<Product[]>([])
  const [productError, setProductError] = useState('')
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const [favorites, setFavorites] = useState<number[]>([])
  const [cartCount, setCartCount] = useState(0)
  const [accountStatus, setAccountStatus] = useState<'checking' | 'guest' | 'customer'>('checking')
  const [interactionMessage, setInteractionMessage] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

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
        if (error instanceof StorefrontApiError && error.status === 401) {
          setAccountStatus('guest')
          return
        }
        setAccountStatus('guest')
        setInteractionMessage(error instanceof Error ? error.message : 'Hesap verileri yüklenemedi.')
      })
    return () => { active = false }
  }, [])

  const visibleProducts = useMemo(() => {
    return filterProducts(products, category, searchQuery)
  }, [category, products, searchQuery])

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
    }
  }

  return (
    <div className="app">
      <div className="announcement">
        <span>2.000 TL ve üzeri siparişlerde ücretsiz kargo</span>
        <button type="button">Kolay iade <ArrowRight size={14} /></button>
      </div>

      <header className="header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">
          KARTON
        </Link>
        <MainNav />
        <div className="header-actions">
          <button
            className="icon-button"
            type="button"
            aria-label="Ara"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
          >
            <Search size={20} />
          </button>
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
        {searchOpen && (
          <div className="search-panel">
            <Search size={18} />
            <input
              autoFocus
              aria-label="Ürün ara"
              placeholder="Ne aramıştınız?"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            <button type="button" aria-label="Aramayı kapat" onClick={() => setSearchOpen(false)}><X size={18} /></button>
          </div>
        )}
      </header>

      <main>
        <section className="hero" id="yeni">
          <div className="hero-copy">
            <p className="eyebrow">2026 / YAZ KOLEKSİYONU</p>
            <h1>Sakinliği eve<br />taşıyan tasarım.</h1>
            <p className="hero-text">Doğal dokular, zarif çizgiler ve her gün yaşanmaya hazır parçalar.</p>
            <a className="primary-button" href="#urunler">Koleksiyonu keşfet <ArrowRight size={18} /></a>
          </div>
          <div className="hero-visual">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=90"
              alt="Doğal tonlarda tasarlanmış modern oturma odası"
            />
            <div className="hero-card">
              <span>Yeni koleksiyon</span>
              <strong>Ritüel serisi</strong>
              <a href="#urunler" aria-label="Ritüel serisini incele"><ArrowRight size={18} /></a>
            </div>
          </div>
        </section>

        <section className="values" aria-label="Hizmet avantajları">
          <div><strong>Ücretsiz kargo</strong><span>2.000 TL üzeri</span></div>
          <div><strong>Kolay iade</strong><span>30 gün içinde</span></div>
          <div><strong>Özel tasarım</strong><span>Uzman ekibimizden</span></div>
        </section>

        <section className="products-section" id="urunler">
          <div className="section-heading">
            <div>
              <p className="eyebrow">SEÇİLİ PARÇALAR</p>
              <h2>Günün trendleri</h2>
            </div>
            <Link to="/products">Tümünü gör <ArrowRight size={17} /></Link>
          </div>

          <div className="category-tabs" role="tablist" aria-label="Ürün kategorileri">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={category === item ? 'active' : ''}
                onClick={() => setCategory(item)}
                role="tab"
                aria-selected={category === item}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {visibleProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <button
                    className={favorites.includes(product.id) ? 'favorite active' : 'favorite'}
                    type="button"
                    aria-label={favorites.includes(product.id)
                      ? `${product.name} favorilerden çıkar`
                      : `${product.name} favorilere ekle`}
                    onClick={() => void toggleFavorite(product.id)}
                  >
                    <Heart size={18} fill={favorites.includes(product.id) ? 'currentColor' : 'none'} />
                  </button>
                  {product.imageUrl && <img src={product.imageUrl} alt={product.name} />}
                  <button className="quick-add" type="button" onClick={() => void addToCart(product.id)}>
                    Sepete ekle <ShoppingBag size={16} />
                  </button>
                </div>
                <div className="product-meta">
                  <p>{product.category}</p>
                </div>
                <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
                <div className="product-bottom">
                  <div className="price">
                    <strong>{formatPrice(product.price)}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {productError && <p className="catalog-message" role="alert">{productError}</p>}
          {!productError && isLoadingProducts && <p className="catalog-message" role="status">Ürünler yükleniyor...</p>}
          {!productError && !isLoadingProducts && products.length === 0 && <p className="catalog-message">Henüz yayında ürün bulunmuyor.</p>}
          {!productError && !isLoadingProducts && products.length > 0 && visibleProducts.length === 0 && (
            <p className="catalog-message">Aramanızla eşleşen ürün bulunamadı.</p>
          )}
          {interactionMessage && (
            <p className="catalog-message" role={needsLogin ? 'alert' : 'status'}>
              {interactionMessage}{needsLogin && <> <Link to="/account">Hesabınıza giriş yapın</Link></>}
            </p>
          )}
        </section>

        <section className="collection" id="koleksiyonlar">
          <img
            src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85"
            alt="Sıcak tonlarda doğal yaşam alanı"
          />
          <div className="collection-copy">
            <p className="eyebrow">SINIRLI KOLEKSİYON</p>
            <h2>Toprak Tonları</h2>
            <p>Yerin, ağacın ve kumaşın yumuşak tonlarıyla yeniden başlayan mekanlar.</p>
            <a href="#urunler">Koleksiyonu keşfet <ArrowRight size={18} /></a>
          </div>
        </section>
      </main>
    </div>
  )
}
