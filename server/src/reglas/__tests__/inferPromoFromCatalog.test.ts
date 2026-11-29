import { describe, expect, it } from 'vitest'
import {
  inferPromoFromCatalog,
  parsePromoIntent,
} from '../inferPromoFromCatalog.js'

const catalog = [
  { id: 'sin', name: 'baguette sin queso', active: 1 },
  { id: 'con', name: 'baguette con queso', active: 1 },
  { id: 'bon', name: 'bonetes unidad', active: 1 },
  { id: 'fake', name: 'promo bonette', active: 1 },
]

describe('inferPromoFromCatalog', () => {
  it('parse promo 2 bag', () => {
    expect(parsePromoIntent('promo 2 bag')).toEqual({
      qty: 2,
      needle: 'bag',
    })
  })

  it('promo 2 bag → baguette sin queso × 2', () => {
    const r = inferPromoFromCatalog('promo 2 bag', catalog)
    expect(r?.productId).toBe('sin')
    expect(r?.qty).toBe(2)
  })

  it('8 bonetes → bonetes unidad × 8', () => {
    const r = inferPromoFromCatalog('8 bonetes', catalog)
    expect(r?.productId).toBe('bon')
    expect(r?.qty).toBe(8)
  })

  it('no elige productos que son promo', () => {
    const r = inferPromoFromCatalog('Promo bonetes', catalog)
    expect(r?.productId).toBe('bon')
  })
})
