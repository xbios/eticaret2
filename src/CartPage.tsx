import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Heart, Minus, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import MainNav from './MainNav'
import { formatPrice } from './catalog'
import { StorefrontApiError, storefrontRequest, type CartItem } from './storefrontApi'
import './shopping.css'

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pendingProductId, setPendingProductId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)

  useEffect(() => {
    let active = true
    storefrontRequest<{ items: CartItem[] }>('/api/cart')
      .then(({ items: currentItems }) => {
        if (active) setItems(currentItems)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        if (loadError instanceof StorefrontApiError && loadError.status === 401) {
          setNeedsLogin(true)
        } else {
          setError(loadError instanceof Error ? loadError.message : 'Sepet yüklenemedi.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  const subtotal = useMemo(
    () => items.reduce((total, item) => total + item.price * item.quantity, 0),
    [items],
  )

  const updateQuantity = async (item: CartItem, quantity: number) => {
    setError('')
    setPendingProductId(item.productId)
    try {
      await storefrontRequest(`/api/cart/items/${item.productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      })
      const result = await storefrontRequest<{ items: CartItem[] }>('/api/cart')
      setItems(result.items)
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : 'Sepet güncellenemedi.')
    } finally {
      setPendingProductId(null)
    }
  }

  const removeItem = async (productId: number) => {
    setError('')
    setPendingProductId(productId)
    try {
      await storefrontRequest<void>(`/api/cart/items/${productId}`, { method: 'DELETE' })
      setItems((current) => current.filter((item) => item.productId !== productId))
    } catch (removeError: unknown) {
      setError(removeError instanceof Error ? removeError.message : 'Ürün sepetten çıkarılamadı.')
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
          <Link to="/favorites"><Heart size={16} /> Favorilerim</Link>
          <Link to="/"><ArrowLeft size={16} /> Alışverişe devam et</Link>
        </nav>
      </header>
      <main className="shopping-content">
        <div className="shopping-title">
          <p className="eyebrow">ALIŞVERİŞ</p>
          <h1>Sepetim</h1>
        </div>
        {isLoading && <p className="catalog-message" role="status">Sepet yükleniyor...</p>}
        {!isLoading && needsLogin && (
          <section className="shopping-empty">
            <p>Sepetinizi görüntülemek ve kullanmak için hesabınıza giriş yapın.</p>
            <Link className="primary-button" to="/account">Giriş yap / Hesap oluştur</Link>
          </section>
        )}
        {!isLoading && error && items.length === 0 && <p className="account-error" role="alert">{error}</p>}
        {!isLoading && !needsLogin && !error && items.length === 0 && (
          <section className="shopping-empty">
            <p>Sepetiniz henüz boş.</p>
            <Link className="primary-button" to="/">Ürünleri keşfet <ArrowLeft size={16} /></Link>
          </section>
        )}
        {!isLoading && !needsLogin && items.length > 0 && (
          <>
            {error && <p className="account-error" role="alert">{error}</p>}
            <div className="cart-layout">
              <section className="cart-items" aria-label="Sepet ürünleri">
                {items.map((item) => (
                  <article className="cart-item" key={item.productId}>
                    <Link className="cart-item-image" to={`/products/${item.productId}`}>
                      {item.imageUrl
                        ? <img src={item.imageUrl} alt={item.name} />
                        : <span>Görsel yok</span>}
                    </Link>
                    <div className="cart-item-info">
                      <p className="cart-item-category">{item.category}</p>
                      <h2><Link to={`/products/${item.productId}`}>{item.name}</Link></h2>
                      <p className="cart-item-stock">Stokta {item.stock} adet</p>
                      <strong>{formatPrice(item.price)}</strong>
                    </div>
                    <div className="cart-item-actions">
                      <div className="quantity-control" aria-label={`${item.name} adedi`}>
                        <button
                          type="button"
                          aria-label={`${item.name} adetini azalt`}
                          disabled={pendingProductId === item.productId || item.quantity <= 1}
                          onClick={() => void updateQuantity(item, item.quantity - 1)}
                        >
                          <Minus size={14} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`${item.name} adetini artır`}
                          disabled={pendingProductId === item.productId || item.quantity >= item.stock || item.quantity >= 1000}
                          onClick={() => void updateQuantity(item, item.quantity + 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        className="remove-cart-item"
                        type="button"
                        disabled={pendingProductId === item.productId}
                        onClick={() => void removeItem(item.productId)}
                      >
                        <Trash2 size={15} /> Kaldır
                      </button>
                    </div>
                  </article>
                ))}
              </section>
              <aside className="cart-summary">
                <h2>Sipariş özeti</h2>
                <div><span>Ara toplam</span><strong>{formatPrice(subtotal)}</strong></div>
                <p>Kargo ve ödeme bilgileri sipariş adımında hesaplanır.</p>
                <Link className="checkout-link" to="/checkout">Teslimat bilgilerine geç</Link>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
