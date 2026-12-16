import { ArrowRight, Heart, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import MainNav from './MainNav'
import './shopping.css'

export default function BlogPage() {
  return (
    <div className="shopping-page">
      <header className="shopping-header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">KARTON</Link>
        <MainNav />
        <nav aria-label="Mağaza bağlantıları">
          <Link to="/favorites"><Heart size={16} /> Favorilerim</Link>
          <Link to="/cart"><ShoppingBag size={16} /> Sepetim</Link>
        </nav>
      </header>
      <main className="shopping-content">
        <div className="shopping-title">
          <p className="eyebrow">KARTON / BLOG</p>
          <h1>Blog</h1>
        </div>
        <section className="shopping-empty">
          <p>Dekorasyon önerileri ve koleksiyon hikayeleri çok yakında burada.</p>
          <Link className="primary-button" to="/products">Ürünleri keşfet <ArrowRight size={16} /></Link>
        </section>
      </main>
    </div>
  )
}
