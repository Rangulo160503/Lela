import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

describe('producción suma stock', () => {
  let tmpDir = ''
  let closeDatabase: () => void
  let openDatabase: () => unknown
  let createProductsRepo: (db: unknown) => {
    listActive: () => { id: string; physicalStock: number; name: string }[]
    addStock: (id: string, delta: number) => number
  }
  let createProductionRepo: (db: unknown) => unknown
  let createAppFlujo: (deps: unknown) => {
    saveProductionSheet: (lines: unknown[]) => {
      ok: boolean
      added?: { stockAfter: number; quantity: number }[]
      error?: string
    }
  }
  let db: unknown

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lela-prod-'))
    process.env.LELA_DATA_DIR = tmpDir
    process.env.PORT = '0'
    ;({ closeDatabase, openDatabase } = await import('../da/db.js'))
    ;({ createProductsRepo } = await import('../da/repositories/productsRepo.js'))
    ;({ createProductionRepo } = await import(
      '../da/repositories/productionRepo.js'
    ))
    ;({ createAppFlujo } = await import('../flujo/appFlujo.js'))
    closeDatabase()
    db = openDatabase()
    const products = createProductsRepo(db as never)
    const now = new Date().toISOString()
    ;(db as { prepare: (s: string) => { run: (...a: unknown[]) => void } })
      .prepare(
        `INSERT INTO products (id, name, physical_stock, unit_price, active, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)`,
      )
      .run('manita-media', '1/2 manita', 4, 500, now)
    void products
  })

  afterEach(() => {
    try {
      closeDatabase()
    } catch {
      /* ignore */
    }
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    } catch {
      /* ignore */
    }
    delete process.env.LELA_DATA_DIR
  })

  it('4 + 3 → 7 en 1/2 manita', async () => {
    const products = createProductsRepo(db as never)
    const production = createProductionRepo(db as never)
    const sales = {
      list: () => [],
      insert: () => undefined,
    }
    const merma = { list: () => [], insert: () => undefined }
    const movements = { insert: () => undefined }
    const flujo = createAppFlujo({
      db,
      products,
      sales,
      production,
      merma,
      movements,
    })
    const res = flujo.saveProductionSheet([
      {
        productId: 'manita-media',
        name: '1/2 manita',
        sold: 0,
        stock: 4,
        quantity: 3,
      },
    ])
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.added?.[0]?.quantity).toBe(3)
    expect(res.added?.[0]?.stockAfter).toBe(7)
    const again = products.listActive().find((p) => p.id === 'manita-media')
    expect(again?.physicalStock).toBe(7)

    const second = flujo.saveProductionSheet([
      {
        productId: 'manita-media',
        name: '1/2 manita',
        sold: 0,
        stock: 7,
        quantity: 2,
      },
    ])
    expect(second.ok).toBe(true)
    expect(products.listActive().find((p) => p.id === 'manita-media')?.physicalStock).toBe(
      9,
    )
  })
})
