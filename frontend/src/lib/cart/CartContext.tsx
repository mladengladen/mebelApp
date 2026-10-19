import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/** Persisted shape — server is source of truth for prices/names. */
export type CartStoredItem = {
  variantId: number
  quantity: number
}

/** Optional display cache until /api/cart/price returns. */
export type CartDisplayMeta = {
  articleSlug?: string
  articleName?: string
  finalPrice?: number
  imageUrl?: string | null
}

export type CartItem = CartStoredItem & CartDisplayMeta

type CartContextValue = {
  items: CartItem[]
  count: number
  addItem: (item: CartItem) => void
  removeItem: (variantId: number) => void
  setQuantity: (variantId: number, quantity: number) => void
  removeMany: (variantIds: number[]) => void
  clear: () => void
  replaceMeta: (lines: CartItem[]) => void
}

const STORAGE_KEY = 'mebel_cart_v1'
const CartContext = createContext<CartContextValue | null>(null)

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CartItem[]
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((i) => i.variantId && i.quantity > 0)
      .map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
        articleSlug: i.articleSlug,
        articleName: i.articleName,
        finalPrice: i.finalPrice,
        imageUrl: i.imageUrl,
      }))
  } catch {
    return []
  }
}

function persist(items: CartItem[]) {
  const stored: CartStoredItem[] = items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => load())

  useEffect(() => {
    persist(items)
  }, [items])

  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((p) => p.variantId === item.variantId)
      if (existing) {
        return prev.map((p) =>
          p.variantId === item.variantId
            ? { ...p, ...item, quantity: p.quantity + item.quantity }
            : p,
        )
      }
      return [...prev, item]
    })
  }, [])

  const removeItem = useCallback((variantId: number) => {
    setItems((prev) => prev.filter((p) => p.variantId !== variantId))
  }, [])

  const removeMany = useCallback((variantIds: number[]) => {
    const set = new Set(variantIds)
    setItems((prev) => prev.filter((p) => !set.has(p.variantId)))
  }, [])

  const setQuantity = useCallback((variantId: number, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((p) => p.variantId !== variantId)
        : prev.map((p) => (p.variantId === variantId ? { ...p, quantity } : p)),
    )
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const replaceMeta = useCallback((lines: CartItem[]) => {
    setItems((prev) =>
      prev.map((p) => {
        const line = lines.find((l) => l.variantId === p.variantId)
        return line ? { ...p, ...line, quantity: p.quantity } : p
      }),
    )
  }, [])

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      addItem,
      removeItem,
      removeMany,
      setQuantity,
      clear,
      replaceMeta,
    }),
    [items, addItem, removeItem, removeMany, setQuantity, clear, replaceMeta],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
