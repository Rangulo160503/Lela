import type { Product, Proforma } from './types.js'

/** Precio de línea para producto por peso: quantity = gramos, unitPrice catálogo = ₡/kg */
export function weightLineSubtotal(pricePerKg: number, grams: number): number {
  return Math.round((Number(pricePerKg) || 0) * grams / 1000)
}

export function buildProforma(
  products: Product[],
  quantities: Record<string, number>,
): Proforma {
  const lines = []

  for (const product of products) {
    const quantity = quantities[product.id] ?? 0
    if (!Number.isInteger(quantity) || quantity <= 0) continue
    if (product.soldByWeight) {
      const grams = quantity
      const subtotal = weightLineSubtotal(product.unitPrice, grams)
      lines.push({
        productId: product.id,
        name: `${product.name} (${grams} g)`,
        quantity: grams,
        unitPrice: grams ? subtotal / grams : 0,
        subtotal,
      })
      continue
    }
    lines.push({
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: product.unitPrice,
      subtotal: quantity * product.unitPrice,
    })
  }

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0)
  return { lines, total }
}
