import { describe, expect, it } from 'vitest'
import { filterProducts, sortProducts, type Product } from './catalog'

const products: Product[] = [
  {
    id: 1,
    name: 'Lina Koltuk',
    category: 'Oturma Odası',
    price: 25000,
    imageUrl: null,
    description: 'Yumuşak dokulu kadife kumaş',
  },
  {
    id: 2,
    name: 'Masa Lambası',
    category: 'Aydınlatma',
    price: 3200,
    imageUrl: null,
    description: 'El yapımı seramik gövde',
  },
]

describe('filterProducts', () => {
  it('searches product names, categories, and descriptions without case sensitivity', () => {
    expect(filterProducts(products, 'Tümü', 'KOLTUK').map((product) => product.id)).toEqual([1])
    expect(filterProducts(products, 'Tümü', 'aydınlatma').map((product) => product.id)).toEqual([2])
    expect(filterProducts(products, 'Tümü', 'kadife').map((product) => product.id)).toEqual([1])
  })

  it('combines the selected category with the search query', () => {
    expect(filterProducts(products, 'Aydınlatma', 'seramik').map((product) => product.id)).toEqual([2])
    expect(filterProducts(products, 'Oturma Odası', 'seramik')).toEqual([])
  })
})

describe('sortProducts', () => {
  it('sorts by price while preserving the original order for equal prices', () => {
    const samePrice = { ...products[0], id: 3, name: 'Yemek Masası' }
    const sorted = sortProducts([products[0], samePrice, products[1]], 'price-asc')

    expect(sorted.map((product) => product.id)).toEqual([2, 1, 3])
    expect(sortProducts(products, 'price-desc').map((product) => product.id)).toEqual([1, 2])
  })

  it('sorts product names using Turkish collation', () => {
    expect(sortProducts(products, 'name-asc').map((product) => product.id)).toEqual([1, 2])
  })
})
