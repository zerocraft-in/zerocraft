import { createCommerceClient } from './index'

export type PublicCatalogProduct = {
  id: string
  name: string
  slug: string
  description: string | null
  price_paise: number
  compare_at_price_paise: number | null
  images: string[]
  category: string | null
}

/**
 * Reads only the store-scoped public catalog RPC. The store id is server-only
 * configuration; never accept it from a browser request without resolving it
 * from the current store host/domain first.
 */
export async function listPublicProducts(
  storeId = process.env.COMMERCE_PUBLIC_STORE_ID
): Promise<PublicCatalogProduct[]> {
  if (!storeId) return []

  const { data, error } = await createCommerceClient().rpc('list_public_products', {
    p_store_id: storeId,
  })

  if (error) throw new Error(`Unable to load public catalog: ${error.message}`)
  return (data ?? []) as PublicCatalogProduct[]
}

export async function getPublicProductBySlug(slug: string) {
  const products = await listPublicProducts()
  return products.find((product) => product.slug === slug) ?? null
}
