export type Product = {
  id: number
  name: string
  category: string
  price: number
  imageUrl: string | null
  description: string
}

export type ProductSortOrder = 'newest' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc'

export function filterProducts(products: Product[], category: string, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR')
  const normalizedCategory = category.toLocaleLowerCase('tr-TR')

  return products.filter((product) => {
    const matchesCategory =
      category === 'Tümü' || product.category.toLocaleLowerCase('tr-TR') === normalizedCategory
    const searchableText = `${product.name} ${product.category} ${product.description}`
      .toLocaleLowerCase('tr-TR')

    return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery))
  })
}

export function sortProducts(products: Product[], order: ProductSortOrder) {
  return products
    .map((product, index) => ({ product, index }))
    .sort((left, right) => {
      let comparison = 0
      if (order === 'price-asc') comparison = left.product.price - right.product.price
      if (order === 'price-desc') comparison = right.product.price - left.product.price
      if (order === 'name-asc') comparison = left.product.name.localeCompare(right.product.name, 'tr')
      if (order === 'name-desc') comparison = right.product.name.localeCompare(left.product.name, 'tr')
      return comparison || left.index - right.index
    })
    .map(({ product }) => product)
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(price) + ' TL'
}
