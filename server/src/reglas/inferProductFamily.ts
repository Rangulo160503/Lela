/** Asigna familia POS a partir del nombre (panadería CR). */

function fold(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/í/g, 'i')
    .replace(/ó/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/ñ/g, 'n')
}

export const DEFAULT_PRODUCT_FAMILIES: {
  id: string
  name: string
  sortOrder: number
  color: string
}[] = [
  { id: 'fam-baguettes', name: 'Baguettes', sortOrder: 10, color: '#6f9e3e' },
  { id: 'fam-saladas', name: 'Saladas', sortOrder: 20, color: '#5f8f4a' },
  { id: 'fam-dulces', name: 'Dulces', sortOrder: 30, color: '#c48a3a' },
  { id: 'fam-desayunos', name: 'Desayunos', sortOrder: 40, color: '#8a6b3d' },
  { id: 'fam-bebidas', name: 'Bebidas', sortOrder: 50, color: '#6b5a45' },
  { id: 'fam-promos', name: 'Promos', sortOrder: 60, color: '#9a5b2e' },
  { id: 'fam-otros', name: 'Otros', sortOrder: 90, color: '#7a6a58' },
]

export function inferFamilyId(name: string): string {
  const n = fold(name)
  if (/promo/.test(n)) return 'fam-promos'
  if (/baguette|baguete|\bbag\b/.test(n)) return 'fam-baguettes'
  if (/desayuno/.test(n)) return 'fam-desayunos'
  if (/cafe|\bte\b|jugo|bebida|agua|refresco/.test(n)) return 'fam-bebidas'
  if (
    /\bsal\b|salada|salado|lagarto|trensa|semisal|relleno/.test(n)
  ) {
    return 'fam-saladas'
  }
  if (
    /concha|oreja|galleta|pastel|manita|bonete|cuernito|croissant|dulce|pina|empanada/.test(
      n,
    )
  ) {
    return 'fam-dulces'
  }
  return 'fam-otros'
}
