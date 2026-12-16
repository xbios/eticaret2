import { useEffect, useState } from 'react'
import { ArrowLeft, Heart, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import MainNav from './MainNav'
import { formatPrice } from './catalog'
import { StorefrontApiError, storefrontRequest, type FavoriteProduct } from './storefrontApi'
import './shopping.css'

export default function FavoritesPage() {
  const [products, setProducts] = useState<FavoriteProduct[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pendingProductId, setPendingProductId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)

  useEffect(() => {
    let active = true
    storefrontRequest<{ products: FavoriteProduct[] }>('/api/favorites')
      .then(({ products: favoriteProducts }) => {
        if (active) setProducts(favoriteProducts)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        if (loadError instanceof StorefrontApiError && loadError.status === 401) {
          setNeedsLogin(true)
        } else {
          setError(loadError instanceof Error ? loadError.message : 'Favoriler yüklenemedi.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  const removeFavorite = async (productId: number) => {
    setError('')
    setPendingProductId(productId)
    try {
      await storefrontRequest<void>(`/api/favorites/${productId}`, { method: 'DELETE' })
      setProducts((current) => current.filter((product) => product.productId !== productId))
    } catch (removeError: unknown) {
      setError(removeError instanceof Error ? removeError.message : 'Favori kaldırılamadı.')
    } finally {
      setPendingProductId(null)
    }
  }

  const addToCart = async (productId: number) => {
    setError('')
    setPendingProductId(productId)
    try {
      await storefrontRequest('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: 1 }),
      })
      setError('Ürün sepete eklendi.')
    } catch (addError: unknown) {
      setError(addError instanceof Error ? addError.message : 'Ürün sepete eklenemedi.')
    } finally {
      setPendingProductId(null)
    }
  }

  return (
    <div className="shopping-page">
      <header className="shopping-header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">KARTON</Link>
        <MainNav />
        <nav aria-label="Mağaza bağlantıları">
          <Link to="/cart"><ShoppingBag size={16} /> Sepetim</Link>
          <Link to="/"><ArrowLeft size={16} /> Alışverişe devam et</Link>
        </nav>
      </header>
      <main className="shopping-content">
        <div className="shopping-title">
          <p className="eyebrow">ALIŞVERİŞ</p>
          <h1>Favorilerim</h1>
        </div>
        {isLoading && <p className="catalog-message" role="status">Favoriler yükleniyor...</p>}
        {!isLoading && needsLogin && (
          <section className="shopping-empty">
            <p>Favorilerinizi görüntülemek için hesabınıza giriş yapın.</p>
            <Link className="primary-button" to="/account">Giriş yap / Hesap oluştur</Link>
          </section>
        )}
        {!isLoading && error && <p className={error === 'Ürün sepete eklendi.' ? 'account-notice' : 'account-error'} role={error === 'Ürün sepete eklendi.' ? 'status' : 'alert'}>{error}</p>}
        {!isLoading && !needsLogin && !error && products.length === 0 && (
          <section className="shopping-empty">
            <p>Henüz favori ürününüz yok.</p>
            <Link className="primary-button" to="/">Ürünleri keşfet <ArrowLeft size={16} /></Link>
          </section>
        )}
        {!isLoading && !needsLogin && products.length > 0 && (
          <div className="favorite-grid">
            {products.map((product) => (
              <article className="favorite-card" key={product.productId}>
                <Link className="favorite-card-image" to={`/products/${product.productId}`}>
                  {product.imageUrl
                    ? <img src={product.imageUrl} alt={product.name} />
                    : <span>Görsel yok</span>}
                </Link>
                <p>{product.category}</p>
                <h2><Link to={`/products/${product.productId}`}>{product.name}</Link></h2>
                <strong>{formatPrice(product.price)}</strong>
                <div className="favorite-card-actions">
                  <button
                    type="button"
                    disabled={pendingProductId === product.productId || product.stock < 1}
                    onClick={() => void addToCart(product.productId)}
                  >
                    <ShoppingBag size={15} /> Sepete ekle
                  </button>
                  <button
                    className="favorite-remove"
                    type="button"
                    disabled={pendingProductId === product.productId}
                    onClick={() => void removeFavorite(product.productId)}
                    aria-label={`${product.name} favorilerden çıkar`}
                  >
                    <Heart size={15} fill="currentColor" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
