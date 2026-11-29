/** Infiere qty + producto base desde el nombre (ej. "promo 2 bag" → 2 × baguette). */

export type InferProduct = {
  id: string
  name: string
  active?: number | boolean
  unitPrice?: number
}

export type InferResult = {
  qty: number
  needle: string
  productId: string
  productName: string
}

function norm(s: string): string {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function isActive(p: InferProduct): boolean {
  return p.active !== 0 && p.active !== false
}

/** "promo 2 bag" | "8 bonetes" | "Promo bonetes" */
export function parsePromoIntent(
  name: string,
): { qty: number; needle: string } | null {
  let s = norm(name)
  if (!s) return null
  const hasPromo = /\bpromo\b/.test(s)
  const leadNum = /^(\d+)\s+/.test(s)
  if (!hasPromo && !leadNum) return null

  s = s.replace(/\bpromo\b/g, ' ').replace(/\s+/g, ' ').trim()
  let qty = 1
  const m = s.match(/^(\d+)\s*(.*)$/)
  if (m) {
    qty = Math.max(1, parseInt(m[1], 10) || 1)
    s = (m[2] || '').trim()
  }
  if (!s) return null
  // limpia conectores
  s = s
    .replace(/\b(de|del|la|el|los|las|un|una|simples?|unidad(es)?)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!s) return null
  return { qty, needle: s }
}

export function pickBaseProduct(
  needle: string,
  originalName: string,
  products: InferProduct[],
): { productId: string; name: string } | null {
  const needleN = norm(needle)
  const orig = norm(originalName)
  const wantsCheese = /\bqueso\b/.test(orig) && !/\bsin\s*queso\b/.test(orig)
  const baggish = /\bbag/.test(needleN) || /\bbaguete|\bbaguette/.test(needleN)
  const wantsNoCheese =
    /\bsin\s*queso\b/.test(orig) || (baggish && !/\bqueso\b/.test(orig))

  let best: { id: string; name: string; score: number } | null = null

  for (const p of products) {
    if (!isActive(p)) continue
    const pn = norm(p.name)
    if (/\bpromo\b/.test(pn)) continue

    let score = 0
    if (pn === needleN) score = 100
    else if (pn.includes(needleN) && needleN.length >= 3) score = 75
    else if (needleN.includes(pn) && pn.length >= 4) score = 65
    else {
      const tokens = needleN.split(/[^a-z0-9]+/).filter((t) => t.length >= 2)
      let hits = 0
      for (const t of tokens) {
        if (pn.includes(t)) hits += 1
        if (t.startsWith('bag') && /baguete|baguette|\bbag/.test(pn)) hits += 2
        if (t.startsWith('bon') && /bonet/.test(pn)) hits += 2
        if (t.startsWith('barr') && /barra/.test(pn)) hits += 2
      }
      if (hits) score = 35 + hits * 12
    }
    if (score <= 0) continue

    if (wantsNoCheese && /\bsin\s*queso\b/.test(pn)) score += 30
    if (wantsCheese && /\bcon\s*queso\b/.test(pn)) score += 30
    if (wantsNoCheese && /\bcon\s*queso\b/.test(pn)) score -= 25
    if (wantsCheese && /\bsin\s*queso\b/.test(pn)) score -= 25

    if (!best || score > best.score) {
      best = { id: p.id, name: p.name, score }
    }
  }

  if (!best || best.score < 40) return null
  return { productId: best.id, name: best.name }
}

export function inferPromoFromCatalog(
  name: string,
  products: InferProduct[],
): InferResult | null {
  const intent = parsePromoIntent(name)
  if (!intent) return null
  const base = pickBaseProduct(intent.needle, name, products)
  if (!base) return null
  return {
    qty: intent.qty,
    needle: intent.needle,
    productId: base.productId,
    productName: base.name,
  }
}
