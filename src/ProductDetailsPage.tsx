import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import MainNav from './MainNav'
import { formatPrice, type Product } from './catalog'

export default function ProductDetailsPage() {
  const { productId } = useParams()
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    setProduct(null)
    setError('')
    setIsLoading(true)

    fetch(`/api/products/${productId}`)
      .then(async (response) => {
        if (response.status === 404) throw new Error('Ürün bulunamadı veya artık yayında değil.')
        if (!response.ok) throw new Error('Ürün detayı şu anda yüklenemiyor.')
        const result = await response.json() as { product: Product }
        if (active) setProduct(result.product)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Ürün detayı yüklenemedi.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [productId])

  return (
    <div className="app">
      <header className="header product-detail-header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">KARTON</Link>
        <MainNav />
        <Link className="product-back-link" to="/#urunler"><ArrowLeft size={16} /> Ürünlere dön</Link>
      </header>
      <main className="product-detail-page">
        {isLoading && <p className="catalog-message" role="status">Ürün detayı yükleniyor...</p>}
        {!isLoading && error && <p className="catalog-message" role="alert">{error}</p>}
        {!isLoading && !error && !product && (
          <p className="catalog-message" role="alert">Ürün bulunamadı veya artık yayında değil.</p>
        )}
        {!isLoading && !error && product && (
          <article className="product-detail">
            <div className="product-detail-image">
              {product.imageUrl
                ? <img src={product.imageUrl} alt={product.name} />
                : <span>Ürün görseli bulunmuyor</span>}
            </div>
            <div className="product-detail-copy">
              <p className="eyebrow">{product.category}</p>
              <h1>{product.name}</h1>
              <p className="product-detail-price">{formatPrice(product.price)}</p>
              <p className="product-detail-description">
                {product.description || 'Bu ürün için henüz açıklama eklenmemiş.'}
              </p>
              <Link className="primary-button" to="/#urunler">Kataloğa dön <ArrowLeft size={18} /></Link>
            </div>
          </article>
        )}
      </main>
    </div>
  )
}
