import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, Heart, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import MainNav from './MainNav'
import { formatPrice } from './catalog'
import {
  StorefrontApiError,
  storefrontRequest,
  type CartItem,
  type CustomerAddress,
} from './storefrontApi'
import './shopping.css'

type AddressForm = Omit<CustomerAddress, 'id' | 'createdAt'>

const emptyAddress: AddressForm = {
  label: '',
  recipientName: '',
  phone: '',
  city: '',
  district: '',
  postalCode: '',
  addressLine: '',
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Beklenmeyen bir hata oluştu.'
}

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null)
  const [form, setForm] = useState<AddressForm>(emptyAddress)
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null)
  const [pendingAddressId, setPendingAddressId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      storefrontRequest<{ items: CartItem[] }>('/api/cart'),
      storefrontRequest<{ addresses: CustomerAddress[] }>('/api/addresses'),
    ])
      .then(([cart, addressBook]) => {
        if (!active) return
        setItems(cart.items)
        setAddresses(addressBook.addresses)
        setSelectedAddressId(addressBook.addresses[0]?.id ?? null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        if (loadError instanceof StorefrontApiError && loadError.status === 401) {
          setNeedsLogin(true)
        } else {
          setError(getErrorMessage(loadError))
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

  const submitAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      if (editingAddressId !== null) {
        const { address } = await storefrontRequest<{ address: CustomerAddress }>(
          `/api/addresses/${editingAddressId}`,
          { method: 'PATCH', body: JSON.stringify(form) },
        )
        setAddresses((current) => current.map((item) => item.id === address.id ? address : item))
        setSelectedAddressId(address.id)
      } else {
        const { address } = await storefrontRequest<{ address: CustomerAddress }>('/api/addresses', {
          method: 'POST',
          body: JSON.stringify(form),
        })
        setAddresses((current) => [address, ...current])
        setSelectedAddressId(address.id)
      }
      setForm(emptyAddress)
      setEditingAddressId(null)
    } catch (submitError: unknown) {
      setError(getErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const editAddress = (address: CustomerAddress) => {
    setError('')
    setEditingAddressId(address.id)
    setForm({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      city: address.city,
      district: address.district,
      postalCode: address.postalCode ?? '',
      addressLine: address.addressLine,
    })
  }

  const cancelEditing = () => {
    setEditingAddressId(null)
    setForm(emptyAddress)
    setError('')
  }

  const deleteAddress = async (addressId: number) => {
    setError('')
    setPendingAddressId(addressId)
    try {
      await storefrontRequest<void>(`/api/addresses/${addressId}`, { method: 'DELETE' })
      setAddresses((current) => current.filter((address) => address.id !== addressId))
      setSelectedAddressId((current) => current === addressId ? null : current)
      if (editingAddressId === addressId) cancelEditing()
    } catch (deleteError: unknown) {
      setError(getErrorMessage(deleteError))
    } finally {
      setPendingAddressId(null)
    }
  }

  return (
    <div className="shopping-page">
      <header className="shopping-header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">KARTON</Link>
        <MainNav />
        <nav aria-label="Mağaza bağlantıları">
          <Link to="/favorites"><Heart size={16} /> Favorilerim</Link>
          <Link to="/cart"><ArrowLeft size={16} /> Sepete dön</Link>
        </nav>
      </header>
      <main className="shopping-content">
        <div className="shopping-title">
          <p className="eyebrow">ALIŞVERİŞ</p>
          <h1>Teslimat ve sipariş özeti</h1>
        </div>
        {isLoading && <p className="catalog-message" role="status">Checkout bilgileri yükleniyor...</p>}
        {!isLoading && needsLogin && (
          <section className="shopping-empty">
            <p>Checkout için hesabınıza giriş yapmanız gerekir.</p>
            <Link className="primary-button" to="/account">Giriş yap / Hesap oluştur</Link>
          </section>
        )}
        {!isLoading && !needsLogin && error && items.length === 0 && (
          <p className="account-error" role="alert">{error}</p>
        )}
        {!isLoading && !needsLogin && !error && items.length === 0 && (
          <section className="shopping-empty">
            <p>Checkout önizlemesi için sepetinize ürün ekleyin.</p>
            <Link className="primary-button" to="/cart">Sepete dön <ArrowLeft size={16} /></Link>
          </section>
        )}
        {!isLoading && !needsLogin && items.length > 0 && (
          <>
            {error && <p className="account-error" role="alert">{error}</p>}
            <div className="checkout-layout">
              <div className="checkout-main">
                <section className="checkout-panel" aria-labelledby="address-list-title">
                  <div className="checkout-section-heading">
                    <div>
                      <p className="eyebrow">TESLİMAT</p>
                      <h2 id="address-list-title">Adres defterim</h2>
                    </div>
                  </div>
                  {addresses.length === 0 ? (
                    <p className="checkout-hint">Devam etmek için bir teslimat adresi ekleyin.</p>
                  ) : (
                    <div className="address-list">
                      {addresses.map((address) => (
                        <article
                          className={`address-card${selectedAddressId === address.id ? ' is-selected' : ''}`}
                          key={address.id}
                        >
                          <label className="address-choice">
                            <input
                              type="radio"
                              name="selectedAddress"
                              value={address.id}
                              checked={selectedAddressId === address.id}
                              onChange={() => setSelectedAddressId(address.id)}
                            />
                            <span className="address-details">
                              <strong>{address.label}</strong>
                              <span>{address.recipientName} · {address.phone}</span>
                              <span>{address.addressLine}</span>
                              <span>{address.district}, {address.city}{address.postalCode ? ` · ${address.postalCode}` : ''}</span>
                            </span>
                          </label>
                          <div className="address-actions">
                            <button type="button" onClick={() => editAddress(address)}>
                              <Pencil size={14} /> Düzenle
                            </button>
                            <button
                              type="button"
                              disabled={pendingAddressId === address.id}
                              onClick={() => void deleteAddress(address.id)}
                            >
                              <Trash2 size={14} /> Sil
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section className="checkout-panel" aria-labelledby="address-form-title">
                  <p className="eyebrow">{editingAddressId === null ? 'YENİ ADRES' : 'ADRESİ DÜZENLE'}</p>
                  <h2 id="address-form-title">
                    {editingAddressId === null ? 'Teslimat adresi ekle' : 'Adres bilgilerini güncelle'}
                  </h2>
                  <form className="address-form" onSubmit={(event) => void submitAddress(event)}>
                    <label>
                      Adres başlığı
                      <input
                        required minLength={2} maxLength={60}
                        value={form.label}
                        onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))}
                        placeholder="Ev, İş..."
                      />
                    </label>
                    <label>
                      Alıcı adı soyadı
                      <input
                        required minLength={2} maxLength={120}
                        value={form.recipientName}
                        onChange={(event) => setForm((current) => ({ ...current, recipientName: event.target.value }))}
                      />
                    </label>
                    <label>
                      Telefon
                      <input
                        required type="tel" minLength={7} maxLength={30}
                        value={form.phone}
                        onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                      />
                    </label>
                    <label>
                      İl
                      <input
                        required minLength={2} maxLength={80}
                        value={form.city}
                        onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))}
                      />
                    </label>
                    <label>
                      İlçe
                      <input
                        required minLength={2} maxLength={80}
                        value={form.district}
                        onChange={(event) => setForm((current) => ({ ...current, district: event.target.value }))}
                      />
                    </label>
                    <label>
                      Posta kodu <span>(isteğe bağlı)</span>
                      <input
                        maxLength={20}
                        value={form.postalCode ?? ''}
                        onChange={(event) => setForm((current) => ({ ...current, postalCode: event.target.value }))}
                      />
                    </label>
                    <label className="address-line-field">
                      Açık adres
                      <textarea
                        required minLength={5} maxLength={500} rows={3}
                        value={form.addressLine}
                        onChange={(event) => setForm((current) => ({ ...current, addressLine: event.target.value }))}
                      />
                    </label>
                    <div className="address-form-actions">
                      <button className="account-primary-button" type="submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Kaydediliyor...' : editingAddressId === null ? 'Adresi kaydet' : 'Değişiklikleri kaydet'}
                      </button>
                      {editingAddressId !== null && (
                        <button className="account-secondary-button" type="button" onClick={cancelEditing}>
                          Vazgeç
                        </button>
                      )}
                    </div>
                  </form>
                </section>
              </div>
              <aside className="cart-summary checkout-summary">
                <h2>Sipariş özeti</h2>
                <ul className="checkout-items">
                  {items.map((item) => (
                    <li key={item.productId}>
                      <span>{item.name} × {item.quantity}</span>
                      <strong>{formatPrice(item.price * item.quantity)}</strong>
                    </li>
                  ))}
                </ul>
                <div><span>Ara toplam</span><strong>{formatPrice(subtotal)}</strong></div>
                <p>Kargo ve kesin ödeme tutarı ödeme sağlayıcısı belirlendikten sonra hesaplanacaktır.</p>
                <button type="button" disabled>
                  Ödeme sağlayıcısı seçilmedi
                </button>
                <small>Sipariş oluşturma ve ödeme bu aşamada kapalıdır. Bu ekran yalnızca inceleme içindir.</small>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
