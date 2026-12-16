import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  Box,
  Check,
  ChevronRight,
  CircleAlert,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { apiRequest, ApiError, type AdminProduct, type AdminUser } from './api'
import './admin.css'

type View = 'overview' | 'products' | 'users'
type ProductForm = Omit<AdminProduct, 'id' | 'createdAt' | 'updatedAt'>
type Role = AdminUser['role']

const emptyProduct: ProductForm = {
  sku: '',
  name: '',
  category: '',
  price: 0,
  stock: 0,
  imageUrl: '',
  description: '',
  status: 'active',
}

const roleLabels: Record<Role, string> = {
  admin: 'Yönetici',
  product_manager: 'Ürün yöneticisi',
  customer: 'Müşteri',
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 2,
  }).format(price)
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Beklenmeyen bir hata oluştu'
}

export default function AdminApp() {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [view, setView] = useState<View>('overview')
  const [loginError, setLoginError] = useState('')
  const [serverError, setServerError] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    apiRequest<{ user: AdminUser }>('/api/auth/me')
      .then(({ user: currentUser }) => {
        setUser(currentUser)
        if (currentUser.role === 'product_manager') setView('products')
      })
      .catch((error: unknown) => {
        if (!(error instanceof ApiError && error.status === 401)) {
          setServerError(getErrorMessage(error))
        }
      })
      .finally(() => setCheckingSession(false))
  }, [])

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoginError('')
    try {
      const result = await apiRequest<{ user: AdminUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setUser(result.user)
      setPassword('')
      setServerError('')
      setLoginError('')
      setView(result.user.role === 'admin' ? 'overview' : 'products')
    } catch (error) {
      setLoginError(getErrorMessage(error))
    }
  }

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
      setServerError('')
      setUser(null)
      setView('overview')
    } catch (error) {
      setServerError(getErrorMessage(error))
    }
  }

  if (checkingSession) {
    return <div className="admin-loading"><span className="admin-spinner" /> Oturum kontrol ediliyor</div>
  }

  if (!user) {
    return (
      <main className="admin-login-page">
        <a className="admin-back-link" href="/"><ArrowLeft size={16} /> Mağazaya dön</a>
        <form className="admin-login-card" onSubmit={handleLogin}>
          <div className="admin-login-mark"><ShieldCheck size={24} /></div>
          <p className="admin-kicker">KARTON / YÖNETİM</p>
          <h1>Yönetim paneli</h1>
          <p className="admin-login-copy">Devam etmek için yönetici hesabınızla giriş yapın.</p>
          {serverError && <p className="admin-alert"><CircleAlert size={16} /> API bağlantısı: {serverError}</p>}
          {loginError && <p className="admin-alert"><CircleAlert size={16} /> {loginError}</p>}
          <label>
            E-posta
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Parola
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="admin-primary-button" type="submit">Giriş yap <ChevronRight size={17} /></button>
          <p className="admin-login-footnote">Hesaplar yalnızca yetkili yöneticiler tarafından oluşturulur.</p>
        </form>
      </main>
    )
  }

  if (user.role === 'customer') {
    return (
      <main className="admin-login-page">
        <section className="admin-login-card">
          <div className="admin-login-mark"><ShieldCheck size={24} /></div>
          <p className="admin-kicker">ERİŞİM KONTROLÜ</p>
          <h1>Bu alan size açık değil</h1>
          <p className="admin-login-copy">Müşteri hesapları yönetim paneline erişemez. Mağazaya dönebilir veya başka bir hesapla giriş yapabilirsiniz.</p>
          {serverError && <p className="admin-alert"><CircleAlert size={16} /> {serverError}</p>}
          <a className="admin-secondary-button" href="/">Mağazaya dön <ArrowLeft size={16} /></a>
          <button className="admin-primary-button" type="button" onClick={() => void handleLogout()}>Oturumu kapat <LogOut size={16} /></button>
        </section>
      </main>
    )
  }

  const visibleView = user.role === 'product_manager' && view === 'users' ? 'products' : view

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/">KARTON<span> / ADMIN</span></a>
        <div className="admin-workspace"><span className="admin-workspace-icon">K</span><span>Mağaza yönetimi<small>Yönetim alanı</small></span></div>
        <p className="admin-nav-label">MENÜ</p>
        <nav className="admin-nav" aria-label="Yönetim menüsü">
          {user.role === 'admin' && (
            <button className={visibleView === 'overview' ? 'selected' : ''} onClick={() => setView('overview')} type="button">
              <LayoutDashboard size={17} /> Genel bakış
            </button>
          )}
          <button className={visibleView === 'products' ? 'selected' : ''} onClick={() => setView('products')} type="button">
            <Box size={17} /> Ürünler
          </button>
          {user.role === 'admin' && (
            <button className={visibleView === 'users' ? 'selected' : ''} onClick={() => setView('users')} type="button">
              <Users size={17} /> Kullanıcılar ve yetkiler
            </button>
          )}
        </nav>
        <div className="admin-sidebar-bottom">
          <a href="/"><ShoppingBag size={16} /> Mağazayı görüntüle</a>
          <div className="admin-profile">
            <div className="admin-avatar">{user.fullName.slice(0, 1).toLocaleUpperCase('tr-TR')}</div>
            <div className="admin-profile-info"><strong>{user.fullName}</strong><span>{roleLabels[user.role]}</span></div>
            <button type="button" aria-label="Oturumu kapat" title="Oturumu kapat" onClick={() => void handleLogout()}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">Yönetim <ChevronRight size={14} /> {visibleView === 'overview' ? 'Genel bakış' : visibleView === 'products' ? 'Ürünler' : 'Kullanıcılar'}</div>
          <div className="admin-topbar-user"><span>{user.fullName}</span><span className="admin-role-pill">{roleLabels[user.role]}</span></div>
        </header>
        <div className="admin-content">
          {serverError && <p className="admin-alert"><CircleAlert size={16} /> Oturum kapatılamadı: {serverError}</p>}
          {visibleView === 'overview' && user.role === 'admin' && <Overview onNavigate={setView} />}
          {visibleView === 'products' && <ProductsPanel />}
          {visibleView === 'users' && user.role === 'admin' && <UsersPanel currentUser={user} />}
        </div>
      </main>
    </div>
  )
}

function Overview({ onNavigate }: { onNavigate: (view: View) => void }) {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiRequest<{ products: AdminProduct[] }>('/api/admin/products'),
      apiRequest<{ users: AdminUser[] }>('/api/admin/users'),
    ])
      .then(([productResult, userResult]) => {
        setProducts(productResult.products)
        setUsers(userResult.users)
      })
      .catch((loadError: unknown) => setError(getErrorMessage(loadError)))
  }, [])

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="admin-kicker">MAĞAZA ÖZETİ</p><h1>Genel bakış</h1><p>Mağaza kullanıcılarını ve ürün kataloğunu buradan yönetin.</p></div>
      </div>
      {error && <p className="admin-alert"><CircleAlert size={16} /> {error}</p>}
      <div className="admin-stat-grid">
        <StatCard label="Toplam ürün" value={products.length} icon={<Box size={19} />} detail={`${products.filter((item) => item.status === 'active').length} yayında`} />
        <StatCard label="Kullanıcı hesabı" value={users.length} icon={<Users size={19} />} detail={`${users.filter((item) => item.isActive).length} aktif hesap`} />
        <StatCard label="Stok uyarısı" value={products.filter((item) => item.stock < 5).length} icon={<CircleAlert size={19} />} detail="5 adetten az stok" />
      </div>
      <div className="admin-overview-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Son eklenen ürünler</h2><p>Kataloğunuzdaki son ürünler</p></div><button className="admin-text-button" type="button" onClick={() => onNavigate('products')}>Tüm ürünler <ChevronRight size={15} /></button></div>
          {products.slice(0, 4).map((product) => (
            <div className="admin-mini-row" key={product.id}>
              <div className="admin-mini-image">{product.imageUrl ? <img src={product.imageUrl} alt="" /> : <Box size={18} />}</div>
              <div className="admin-mini-copy"><strong>{product.name}</strong><span>{product.sku} · {product.category}</span></div>
              <strong className="admin-mini-price">{formatPrice(product.price)}</strong>
            </div>
          ))}
          {products.length === 0 && !error && <p className="admin-empty-inline">Henüz ürün eklenmedi.</p>}
        </section>
        <section className="admin-panel admin-shortcuts">
          <p className="admin-kicker">HIZLI İŞLEMLER</p>
          <button type="button" onClick={() => onNavigate('products')}><span><PackagePlus size={18} /></span><span><strong>Ürün ekle</strong><small>Yeni ürün tanımı oluştur</small></span><ChevronRight size={16} /></button>
          <button type="button" onClick={() => onNavigate('users')}><span><Users size={18} /></span><span><strong>Kullanıcı tanımla</strong><small>Hesap ve rol yönetimi</small></span><ChevronRight size={16} /></button>
        </section>
      </div>
    </>
  )
}

function StatCard({ label, value, icon, detail }: { label: string; value: number; icon: React.ReactNode; detail: string }) {
  return <section className="admin-stat-card"><span className="admin-stat-icon">{icon}</span><p>{label}</p><strong>{value}</strong><small>{detail}</small></section>
}

function ProductsPanel() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const result = await apiRequest<{ products: AdminProduct[] }>('/api/admin/products')
      setProducts(result.products)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR')
    if (!normalizedQuery) return products
    return products.filter((product) =>
      `${product.name} ${product.sku} ${product.category}`.toLocaleLowerCase('tr-TR').includes(normalizedQuery),
    )
  }, [products, query])

  const openNewProduct = () => {
    setEditingProduct(null)
    setModalOpen(true)
    setSuccess('')
  }

  const saveProduct = async (form: ProductForm) => {
    setError('')
    setSuccess('')
    try {
      if (editingProduct) {
        await apiRequest(`/api/admin/products/${editingProduct.id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        })
        setSuccess('Ürün bilgileri güncellendi.')
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(form),
        })
        setSuccess('Ürün kataloğa eklendi.')
      }
      setModalOpen(false)
      await refresh()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    }
  }

  const deleteProduct = async (product: AdminProduct) => {
    if (!window.confirm(`"${product.name}" ürününü silmek istiyor musunuz?`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/api/admin/products/${product.id}`, { method: 'DELETE' })
      setSuccess('Ürün silindi.')
      await refresh()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    }
  }

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="admin-kicker">KATALOG</p><h1>Ürünler</h1><p>Ürün bilgilerini, fiyatı, stok miktarını ve yayındaki durumunu yönetin.</p></div>
        <button className="admin-primary-button" type="button" onClick={openNewProduct}><Plus size={17} /> Ürün ekle</button>
      </div>
      {error && <p className="admin-alert"><CircleAlert size={16} /> {error}</p>}
      {success && <p className="admin-success"><Check size={16} /> {success}</p>}
      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div><strong>Ürün kataloğu</strong><span>{products.length} ürün</span></div>
          <label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ürün veya stok kodu ara" /></label>
        </div>
        {loading ? <div className="admin-empty-state"><span className="admin-spinner" /> Ürünler yükleniyor</div> : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>ÜRÜN</th><th>STOK KODU</th><th>KATEGORİ</th><th>FİYAT</th><th>STOK</th><th>DURUM</th><th><span className="sr-only">İşlemler</span></th></tr></thead>
              <tbody>
                {visibleProducts.map((product) => (
                  <tr key={product.id}>
                    <td><div className="admin-product-cell"><div className="admin-product-thumb">{product.imageUrl ? <img src={product.imageUrl} alt="" /> : <Box size={18} />}</div><div><strong>{product.name}</strong><small>{product.description || 'Açıklama eklenmemiş'}</small></div></div></td>
                    <td className="admin-code">{product.sku}</td>
                    <td>{product.category}</td>
                    <td className="admin-price-cell">{formatPrice(product.price)}</td>
                    <td><span className={product.stock < 5 ? 'admin-stock low' : 'admin-stock'}>{product.stock}</span></td>
                    <td><span className={`admin-status ${product.status}`}>{product.status === 'active' ? 'Yayında' : 'Taslak'}</span></td>
                    <td><div className="admin-row-actions"><button title="Düzenle" aria-label={`${product.name} ürününü düzenle`} type="button" onClick={() => { setEditingProduct(product); setModalOpen(true); setSuccess('') }}><Pencil size={16} /></button><button title="Sil" aria-label={`${product.name} ürününü sil`} type="button" onClick={() => void deleteProduct(product)}><Trash2 size={16} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && visibleProducts.length === 0 && <p className="admin-empty-state">{query ? 'Aramayla eşleşen ürün bulunamadı.' : 'Henüz ürün eklenmedi. İlk ürününüzü oluşturun.'}</p>}
          </div>
        )}
      </section>
      {modalOpen && <ProductModal error={error} initialProduct={editingProduct} onClose={() => setModalOpen(false)} onSave={saveProduct} />}
    </>
  )
}

function ProductModal({
  initialProduct,
  error,
  onClose,
  onSave,
}: {
  initialProduct: AdminProduct | null
  error: string
  onClose: () => void
  onSave: (form: ProductForm) => Promise<void>
}) {
  const [form, setForm] = useState<ProductForm>(
    initialProduct ? {
      sku: initialProduct.sku,
      name: initialProduct.name,
      category: initialProduct.category,
      price: initialProduct.price,
      stock: initialProduct.stock,
      imageUrl: initialProduct.imageUrl ?? '',
      description: initialProduct.description,
      status: initialProduct.status,
    } : emptyProduct,
  )
  const [saving, setSaving] = useState(false)

  const update = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    await onSave(form)
    setSaving(false)
  }

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
        <div className="admin-modal-heading"><div><p className="admin-kicker">ÜRÜN TANIMI</p><h2 id="product-modal-title">{initialProduct ? 'Ürünü düzenle' : 'Yeni ürün ekle'}</h2></div><button type="button" aria-label="Kapat" onClick={onClose}><X size={20} /></button></div>
        <form onSubmit={(event) => void submit(event)}>
          {error && <p className="admin-alert"><CircleAlert size={16} /> {error}</p>}
          <div className="admin-form-grid">
            <label>Ürün adı<input value={form.name} onChange={(event) => update('name', event.target.value)} required minLength={2} maxLength={150} /></label>
            <label>Stok kodu<input value={form.sku} onChange={(event) => update('sku', event.target.value.toUpperCase())} required minLength={2} maxLength={40} placeholder="Örn. NUV-KLT-005" /></label>
            <label>Kategori<input value={form.category} onChange={(event) => update('category', event.target.value)} required minLength={2} maxLength={60} placeholder="Örn. Oturma Odası" /></label>
            <label>Fiyat (TL)<input type="number" value={form.price} onChange={(event) => update('price', Number(event.target.value))} required min="0" max="999999999" step="0.01" /></label>
            <label>Stok adedi<input type="number" value={form.stock} onChange={(event) => update('stock', Number(event.target.value))} required min="0" step="1" /></label>
            <label>Yayın durumu<select value={form.status} onChange={(event) => update('status', event.target.value as ProductForm['status'])}><option value="active">Yayında</option><option value="draft">Taslak</option></select></label>
            <label className="admin-form-wide">Görsel adresi<input type="url" value={form.imageUrl ?? ''} onChange={(event) => update('imageUrl', event.target.value)} placeholder="https://..." /></label>
            <label className="admin-form-wide">Açıklama<textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={4} maxLength={4000} /></label>
          </div>
          <div className="admin-modal-actions"><button className="admin-secondary-button" type="button" onClick={onClose}>Vazgeç</button><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Kaydediliyor…' : initialProduct ? 'Değişiklikleri kaydet' : 'Ürünü oluştur'}</button></div>
        </form>
      </section>
    </div>
  )
}

function UsersPanel({ currentUser }: { currentUser: AdminUser }) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [edits, setEdits] = useState<Record<number, { role: Role; isActive: boolean }>>({})

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const result = await apiRequest<{ users: AdminUser[] }>('/api/admin/users')
      setUsers(result.users)
      setEdits(Object.fromEntries(result.users.map((user) => [user.id, { role: user.role, isActive: user.isActive }])))
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const saveUser = async (id: number) => {
    const edit = edits[id]
    if (!edit) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(edit),
      })
      setSuccess('Kullanıcı yetkileri güncellendi.')
      await refresh()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    }
  }

  const createUser = async (form: { fullName: string; email: string; password: string; role: Role }) => {
    setError('')
    setSuccess('')
    try {
      await apiRequest('/api/admin/users', { method: 'POST', body: JSON.stringify(form) })
      setModalOpen(false)
      setSuccess('Kullanıcı hesabı oluşturuldu.')
      await refresh()
    } catch (createError) {
      setError(getErrorMessage(createError))
    }
  }

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="admin-kicker">ERİŞİM KONTROLÜ</p><h1>Kullanıcılar ve yetkiler</h1><p>Hesap oluşturun, rol atayın ve erişimi gerektiğinde devre dışı bırakın.</p></div>
        <button className="admin-primary-button" type="button" onClick={() => setModalOpen(true)}><Plus size={17} /> Kullanıcı ekle</button>
      </div>
      {error && <p className="admin-alert"><CircleAlert size={16} /> {error}</p>}
      {success && <p className="admin-success"><Check size={16} /> {success}</p>}
      <div className="admin-permission-note"><ShieldCheck size={18} /><span><strong>Rol kuralları</strong>Yönetici tüm alanlara erişir. Ürün yöneticisi yalnızca ürün kataloğunu yönetir. Müşteri hesabı yönetim paneline erişemez.</span></div>
      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar"><div><strong>Kullanıcı hesapları</strong><span>{users.length} hesap</span></div></div>
        {loading ? <div className="admin-empty-state"><span className="admin-spinner" /> Kullanıcılar yükleniyor</div> : (
          <div className="admin-table-scroll">
            <table className="admin-table admin-users-table">
              <thead><tr><th>KULLANICI</th><th>ROL</th><th>HESAP DURUMU</th><th>OLUŞTURULMA</th><th><span className="sr-only">Kaydet</span></th></tr></thead>
              <tbody>
                {users.map((account) => {
                  const edit = edits[account.id] ?? { role: account.role, isActive: account.isActive }
                  const hasChanges = edit.role !== account.role || edit.isActive !== account.isActive
                  const isSelf = account.id === currentUser.id
                  return (
                    <tr key={account.id}>
                      <td><div className="admin-user-cell"><div className="admin-avatar">{account.fullName.slice(0, 1).toLocaleUpperCase('tr-TR')}</div><div><strong>{account.fullName}</strong><small>{account.email}</small></div></div></td>
                      <td><select disabled={isSelf} value={edit.role} onChange={(event) => setEdits((current) => ({ ...current, [account.id]: { ...edit, role: event.target.value as Role } }))}><option value="admin">Yönetici</option><option value="product_manager">Ürün yöneticisi</option><option value="customer">Müşteri</option></select></td>
                      <td><button className={`admin-toggle ${edit.isActive ? 'on' : ''}`} type="button" disabled={isSelf} aria-pressed={edit.isActive} onClick={() => setEdits((current) => ({ ...current, [account.id]: { ...edit, isActive: !edit.isActive } }))}><span />{edit.isActive ? 'Aktif' : 'Devre dışı'}</button></td>
                      <td>{new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(account.createdAt))}</td>
                      <td><button className="admin-save-row" type="button" disabled={!hasChanges || isSelf} onClick={() => void saveUser(account.id)}>Kaydet</button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {users.length === 0 && <p className="admin-empty-state">Kayıtlı kullanıcı bulunamadı.</p>}
          </div>
        )}
      </section>
      {modalOpen && <UserModal error={error} onClose={() => setModalOpen(false)} onSave={createUser} />}
    </>
  )
}

function UserModal({
  error,
  onClose,
  onSave,
}: {
  error: string
  onClose: () => void
  onSave: (form: { fullName: string; email: string; password: string; role: Role }) => Promise<void>
}) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('customer')
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    await onSave({ fullName, email, password, role })
    setSaving(false)
  }

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="admin-modal admin-user-modal" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
        <div className="admin-modal-heading"><div><p className="admin-kicker">YENİ HESAP</p><h2 id="user-modal-title">Kullanıcı tanımla</h2></div><button type="button" aria-label="Kapat" onClick={onClose}><X size={20} /></button></div>
        <form onSubmit={(event) => void submit(event)}>
          {error && <p className="admin-alert"><CircleAlert size={16} /> {error}</p>}
          <div className="admin-form-grid">
            <label className="admin-form-wide">Ad soyad<input value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={120} autoComplete="name" /></label>
            <label className="admin-form-wide">E-posta<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} autoComplete="email" /></label>
            <label className="admin-form-wide">İlk parola<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={200} autoComplete="new-password" /><small>En az 12 karakter. Kullanıcı daha sonra değiştirebilir.</small></label>
            <label className="admin-form-wide">Rol<select value={role} onChange={(event) => setRole(event.target.value as Role)}><option value="customer">Müşteri — yönetim paneline erişemez</option><option value="product_manager">Ürün yöneticisi — katalog yönetimi</option><option value="admin">Yönetici — tüm yönetim alanları</option></select></label>
          </div>
          <div className="admin-modal-actions"><button className="admin-secondary-button" type="button" onClick={onClose}>Vazgeç</button><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Oluşturuluyor…' : 'Hesap oluştur'}</button></div>
        </form>
      </section>
    </div>
  )
}
