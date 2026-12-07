import { describe, expect, it } from 'vitest'
import { inferFamilyId } from '../reglas/inferProductFamily.js'

describe('inferFamilyId', () => {
  it('groups baguettes', () => {
    expect(inferFamilyId('01 baguette')).toBe('fam-baguettes')
    expect(inferFamilyId('baguette queso SAL')).toBe('fam-baguettes')
  })

  it('groups saladas', () => {
    expect(inferFamilyId('LAGARTO SAL')).toBe('fam-saladas')
    expect(inferFamilyId('SEMISALADA SAL')).toBe('fam-saladas')
  })

  it('groups promos and breakfast', () => {
    expect(inferFamilyId('promo 2 bag')).toBe('fam-promos')
    expect(inferFamilyId('DESAYUNOS SAL')).toBe('fam-desayunos')
  })
})
