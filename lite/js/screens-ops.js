/* ES5 ops screens — Facturación · Inventario · Cierre (iOS 9) */
(function (global) {
  var Lela = global.Lela || (global.Lela = {})
  Lela.screens = Lela.screens || {}

  var CAJA_IDS = ['acc-efectivo', 'acc-tarjeta', 'acc-sinpe']
  var CAJA_LABELS = {
    'acc-efectivo': 'Efectivo',
    'acc-tarjeta': 'Tarjetas',
    'acc-sinpe': 'SINPE',
  }

  var posCart = {}
  var posPackCart = {}
  var posFilter = ''
  var posMethod = 'efectivo'
  var posAmount = ''
  /* families → products → cart */
  var posStep = 'families'
  var posFamilyId = ''
  var posHostMain = null

  var cierreSection = 'caja'
  var cierreCounted = null
  var cierreInventory = null
  var cierreExpenses = null

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function snap() {
    return (Lela.state && Lela.state.snapshot) || {}
  }

  function activeProducts() {
    var list = snap().products || []
    var out = []
    var i
    for (i = 0; i < list.length; i++) {
      if (Lela.isActive(list[i])) out.push(list[i])
    }
    return out
  }

  function activePromos() {
    var list = snap().promos || []
    var out = []
    var i
    for (i = 0; i < list.length; i++) {
      if (Lela.isActive(list[i])) out.push(list[i])
    }
    return out
  }

  function findProduct(id) {
    var list = snap().products || []
    var i
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i]
    }
    return null
  }

  function findPromo(id) {
    var list = snap().promos || []
    var i
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i]
    }
    return null
  }

  function accountBalance(id) {
    var list = snap().accounts || []
    var i
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return Number(list[i].balance) || 0
    }
    return 0
  }

  function stockOf(p) {
    if (!p) return 0
    if (p.physicalStock != null) return Number(p.physicalStock) || 0
    return Number(p.stock) || 0
  }

  function rerender(screenFn, main) {
    Lela.state.refreshSnapshot(function () {
      screenFn(main)
    })
  }

  function el(tag, className, text) {
    var node = document.createElement(tag)
    if (className) node.className = className
    if (text != null) node.textContent = text
    return node
  }

  function field(labelText, inputEl) {
    var lab = el('label', 'field')
    lab.appendChild(el('span', null, labelText))
    lab.appendChild(inputEl)
    return lab
  }

  function clearPosCart() {
    posCart = {}
    posPackCart = {}
    posAmount = ''
  }

  function cartLines() {
    var lines = []
    var id
    for (id in posCart) {
      if (!posCart.hasOwnProperty(id)) continue
      if (!posCart[id]) continue
      lines.push({ productId: id, quantity: posCart[id] })
    }
    return lines
  }

  function cartPacks() {
    var packs = []
    var id
    for (id in posPackCart) {
      if (!posPackCart.hasOwnProperty(id)) continue
      if (!posPackCart[id]) continue
      packs.push({ promoId: id, quantity: posPackCart[id] })
    }
    return packs
  }

  function packAvailableQty(promo) {
    if (!promo) return 0
    var comps = promo.components || []
    if (!comps.length) return 0
    var max = null
    var i
    for (i = 0; i < comps.length; i++) {
      var c = comps[i]
      var per = Math.floor(Number(c.quantity) || 0)
      if (per <= 0) return 0
      var p = findProduct(c.productId)
      var avail = Math.floor(stockOf(p) / per)
      if (max == null || avail < max) max = avail
    }
    return max == null ? 0 : Math.max(0, max)
  }

  function packCompLabel(promo) {
    var comps = (promo && promo.components) || []
    if (!comps.length) return 'pack'
    var parts = []
    var i
    for (i = 0; i < Math.min(comps.length, 3); i++) {
      var c = comps[i]
      var p = findProduct(c.productId)
      parts.push(
        (c.quantity || 1) + '× ' + (p ? p.name : 'ítem')
      )
    }
    return parts.join(', ')
  }

  function isSoldByWeight(p) {
    return !!(p && (p.soldByWeight || p.sold_by_weight))
  }

  /** Precio de venta: por unidad, o ₡/kg × gramos/1000 */
  function lineMoney(p, qty) {
    if (!p) return 0
    var n = Number(qty) || 0
    if (isSoldByWeight(p)) {
      return Math.round((Number(p.unitPrice) || 0) * n / 1000)
    }
    return (Number(p.unitPrice) || 0) * n
  }

  function cartTotal() {
    var total = 0
    var id
    for (id in posCart) {
      if (!posCart.hasOwnProperty(id) || !posCart[id]) continue
      var p = findProduct(id)
      if (p) total += lineMoney(p, posCart[id])
    }
    for (id in posPackCart) {
      if (!posPackCart.hasOwnProperty(id) || !posPackCart[id]) continue
      var promo = findPromo(id)
      if (promo) total += (Number(promo.price) || 0) * posPackCart[id]
    }
    return total
  }

  function cartHasItems() {
    var id
    for (id in posCart) {
      if (posCart.hasOwnProperty(id) && posCart[id] > 0) return true
    }
    for (id in posPackCart) {
      if (posPackCart.hasOwnProperty(id) && posPackCart[id] > 0) return true
    }
    return false
  }

  function findPromoByName(name) {
    var key = String(name || '')
      .toLowerCase()
      .replace(/^\s+|\s+$/g, '')
    if (!key) return null
    var list = activePromos()
    var i
    for (i = 0; i < list.length; i++) {
      var n = String(list[i].name || '')
        .toLowerCase()
        .replace(/^\s+|\s+$/g, '')
      if (n === key) return list[i]
    }
    return null
  }

  function setCartQty(productId, qty) {
    var p = findProduct(productId)
    if (!p || !Lela.isActive(p)) return
    var matched = findPromoByName(p.name)
    if (matched) {
      setPackQty(matched.id, qty)
      return
    }
    /* Productos “promo …” / “2 bag”: el servidor arma la rebaja solo; refrescamos */
    var looksPromo =
      /promo/i.test(String(p.name || '')) || /^\d+\s/.test(String(p.name || '').replace(/^\s+/, ''))
    if (looksPromo) {
      Lela.state.refreshSnapshot(function () {
        var again = findPromoByName(p.name)
        if (again) {
          setPackQty(again.id, qty)
          renderPosOverlay()
          return
        }
        Lela.toast(
          'No se pudo armar sola esa promo. Revisá que exista el producto base (ej. baguette).',
          'err'
        )
      })
      return
    }
    var max = stockOf(p)
    var n = Math.floor(Number(qty) || 0)
    if (n <= 0) {
      delete posCart[productId]
      return
    }
    if (n > max) {
      Lela.toast('Stock insuficiente (' + max + ')', 'err')
      n = max
    }
    if (n <= 0) {
      delete posCart[productId]
      return
    }
    posCart[productId] = n
  }

  function setPackQty(promoId, qty) {
    var promo = findPromo(promoId)
    if (!promo || !Lela.isActive(promo)) return
    var max = packAvailableQty(promo)
    var n = Math.floor(Number(qty) || 0)
    if (n <= 0) {
      delete posPackCart[promoId]
      return
    }
    if (n > max) {
      Lela.toast('Stock insuficiente para el pack (' + max + ')', 'err')
      n = max
    }
    if (n <= 0) {
      delete posPackCart[promoId]
      return
    }
    posPackCart[promoId] = n
  }

  /* ——— Facturación (mismo flujo que la app original) ——— */
  function closePosOverlay() {
    var ov = document.getElementById('pos-overlay')
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov)
    try {
      document.body.style.overflow = ''
    } catch (e) {}
  }

  Lela.closePosOverlay = closePosOverlay

  function daySales() {
    var sales = snap().sales || []
    var out = []
    var i
    for (i = 0; i < sales.length; i++) out.push(sales[i])
    out.sort(function (a, b) {
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    })
    return out.slice(0, 40)
  }

  function formatSaleWhen(iso) {
    if (!iso) return ''
    var s = String(iso)
    if (s.length >= 16) return s.slice(0, 16).replace('T', ' ')
    return s
  }

  function activeFamilies() {
    var list = snap().families || []
    var out = []
    var i
    for (i = 0; i < list.length; i++) {
      if (list[i] && list[i].active !== 0) out.push(list[i])
    }
    return out
  }

  function findFamily(id) {
    var list = activeFamilies()
    var i
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i]
    }
    return null
  }

  function productFamilyId(p) {
    return (p && (p.familyId || p.family_id)) || 'fam-otros'
  }

  function promoFamilyId(promo) {
    var name = String((promo && promo.name) || '')
    if (/promo/i.test(name)) return 'fam-promos'
    var comps = (promo && promo.components) || []
    if (comps.length) {
      var base = findProduct(comps[0].productId)
      if (base) return productFamilyId(base)
    }
    return 'fam-promos'
  }

  function familyItemCount(familyId, products, promos, promoNameSet) {
    var n = 0
    var i
    for (i = 0; i < products.length; i++) {
      var nameKey = String(products[i].name || '')
        .toLowerCase()
        .replace(/^\s+|\s+$/g, '')
      if (promoNameSet[nameKey]) continue
      if (productFamilyId(products[i]) === familyId) n++
    }
    for (i = 0; i < promos.length; i++) {
      if (promoFamilyId(promos[i]) === familyId) n++
    }
    return n
  }

  function openPosOverlay() {
    clearPosCart()
    posStep = 'families'
    posFamilyId = ''
    posFilter = ''
    renderPosOverlay()
  }

  /** Modal: gramos → precio (₡/kg) → suma a la venta */
  function openWeightPicker(product) {
    var stock = stockOf(product)
    var existing = posCart[product.id] || 0
    var body =
      '<p class="hint">Precio ' +
      Lela.money(product.unitPrice) +
      ' / kg · stock ' +
      stock +
      ' g</p>' +
      '<label class="field"><span>Peso en gramos</span>' +
      '<input id="wgt-grams" class="field__input" type="number" inputmode="numeric" min="1" step="1" value="' +
      esc(existing || '') +
      '" placeholder="Ej. 250" /></label>' +
      '<p id="wgt-preview" class="total">Total —</p>'
    var foot =
      '<button type="button" id="wgt-add" class="btn btn--primary btn--block">Agregar a la venta</button>' +
      (existing
        ? '<button type="button" id="wgt-clear" class="soft-link soft-link--muted">Quitar del carrito</button>'
        : '')
    Lela.openDrawer(product.name || 'Por peso', body, foot, 'Pesá y cobrá')
    var gramsEl = Lela.$('wgt-grams')
    var preview = Lela.$('wgt-preview')
    function paintPreview() {
      var g = Math.floor(Number(gramsEl.value) || 0)
      if (!(g > 0)) {
        preview.textContent = 'Total —'
        return
      }
      preview.textContent =
        g + ' g → ' + Lela.money(lineMoney(product, g))
    }
    gramsEl.oninput = paintPreview
    gramsEl.onkeyup = paintPreview
    paintPreview()
    try {
      gramsEl.focus()
    } catch (e) {}
    Lela.$('wgt-add').onclick = function () {
      var g = Math.floor(Number(gramsEl.value) || 0)
      if (!(g > 0)) {
        Lela.toast('Indicá los gramos', 'err')
        return
      }
      if (g > stock) {
        Lela.toast('Solo hay ' + stock + ' g', 'err')
        return
      }
      setCartQty(product.id, g)
      posAmount = ''
      Lela.closeDrawer()
      renderPosOverlay()
    }
    var clearBtn = Lela.$('wgt-clear')
    if (clearBtn) {
      clearBtn.onclick = function () {
        setCartQty(product.id, 0)
        posAmount = ''
        Lela.closeDrawer()
        renderPosOverlay()
      }
    }
  }

  function renderPosOverlay() {
    closePosOverlay()
    var products = activeProducts()
    var promos = activePromos()
    var families = activeFamilies()
    var total = cartTotal()
    if (posAmount === '' || posAmount == null) posAmount = String(total)

    var ov = el('div', 'pos-overlay')
    ov.id = 'pos-overlay'
    var modal = el(
      'div',
      posStep === 'cart' ? 'pos-modal' : 'pos-modal pos-modal--tiles'
    )

    var head = el('div', 'pos-overlay__head')
    var titleWrap = el('div', null)
    var fam = posFamilyId ? findFamily(posFamilyId) : null
    var headTitle = 'Nueva venta'
    var headMeta = cartHasItems()
      ? 'Total ' + Lela.money(total)
      : 'Elegí una familia'
    if (posStep === 'products' && fam) {
      headTitle = fam.name || 'Familia'
      headMeta = cartHasItems()
        ? 'Total ' + Lela.money(total)
        : 'Tocá un producto'
    } else if (posStep === 'cart') {
      headTitle = 'Cobrar'
      headMeta = 'Total ' + Lela.money(total)
    }
    titleWrap.appendChild(el('h2', 'pos-overlay__title', headTitle))
    titleWrap.appendChild(el('p', 'pos-overlay__meta', headMeta))
    head.appendChild(titleWrap)

    var headActs = el('div', 'pos-overlay__acts')
    if (posStep === 'products') {
      var backFam = el('button', 'btn btn--ghost btn--sm', 'Familias')
      backFam.type = 'button'
      backFam.onclick = function () {
        posStep = 'families'
        posFamilyId = ''
        posFilter = ''
        renderPosOverlay()
      }
      headActs.appendChild(backFam)
    }
    if (posStep === 'cart') {
      var backCat = el('button', 'btn btn--ghost btn--sm', 'Familias')
      backCat.type = 'button'
      backCat.onclick = function () {
        posStep = 'families'
        posFamilyId = ''
        renderPosOverlay()
      }
      headActs.appendChild(backCat)
    } else {
      var toCart = el('button', 'btn btn--primary btn--sm', 'Cobrar')
      toCart.type = 'button'
      toCart.disabled = !cartHasItems()
      toCart.onclick = function () {
        if (!cartHasItems()) {
          Lela.toast('Agregá productos al carrito', 'err')
          return
        }
        posStep = 'cart'
        posAmount = String(cartTotal())
        renderPosOverlay()
      }
      headActs.appendChild(toCart)
    }
    var closeBtn = el('button', 'btn btn--secondary btn--sm', 'Cerrar')
    closeBtn.type = 'button'
    closeBtn.onclick = function () {
      closePosOverlay()
      if (posHostMain) Lela.screens.pos(posHostMain)
    }
    headActs.appendChild(closeBtn)
    head.appendChild(headActs)
    modal.appendChild(head)

    var body = el('div', 'pos-overlay__body')

    if (posStep === 'families' || posStep === 'products') {
      var searchRow = el('div', 'field pos-search')
      var search = document.createElement('input')
      search.type = 'search'
      search.className = 'field__input'
      search.placeholder = 'Buscar por nombre…'
      search.value = posFilter
      search.id = 'pos-search'
      search.setAttribute('autocapitalize', 'off')
      search.setAttribute('autocomplete', 'off')
      search.onkeydown = function (ev) {
        ev = ev || window.event
        if ((ev.keyCode || ev.which) === 13) {
          if (ev.preventDefault) ev.preventDefault()
          return false
        }
      }
      searchRow.appendChild(search)
      body.appendChild(searchRow)

      var tileHost = el('div', 'pos-tile-grid')
      tileHost.id = 'pos-tile-grid'
      body.appendChild(tileHost)

      var promoNameSet = {}
      var pi
      for (pi = 0; pi < promos.length; pi++) {
        var pn = String(promos[pi].name || '')
          .toLowerCase()
          .replace(/^\s+|\s+$/g, '')
        if (pn) promoNameSet[pn] = true
      }

      function paintPosTiles() {
        tileHost.innerHTML = ''
        var q = (posFilter || '').toLowerCase()
        var searching = !!q

        if (posStep === 'families' && !searching) {
          var shownFam = 0
          var fi
          for (fi = 0; fi < families.length; fi++) {
            ;(function (family) {
              var count = familyItemCount(
                family.id,
                products,
                promos,
                promoNameSet
              )
              if (!count && family.id !== 'fam-otros') return
              shownFam++
              var tile = el('button', 'pos-tile pos-tile--family', '')
              tile.type = 'button'
              tile.style.backgroundColor = family.color || '#6f9e3e'
              tile.appendChild(
                el('span', 'pos-tile__name', family.name || 'Familia')
              )
              tile.appendChild(
                el(
                  'span',
                  'pos-tile__meta',
                  count ? count + ' ítems' : 'Vacía'
                )
              )
              tile.onclick = function () {
                posFamilyId = family.id
                posStep = 'products'
                posFilter = ''
                renderPosOverlay()
              }
              tileHost.appendChild(tile)
            })(families[fi])
          }
          if (!shownFam) {
            tileHost.appendChild(
              el('div', 'row empty', 'Todavía no hay familias con productos.')
            )
          }
          return
        }

        /* Productos (familia o búsqueda global) */
        var shown = 0
        for (pi = 0; pi < promos.length; pi++) {
          ;(function (promo) {
            var name = String(promo.name || '')
            if (q && name.toLowerCase().indexOf(q) === -1) return
            if (
              !searching &&
              posStep === 'products' &&
              promoFamilyId(promo) !== posFamilyId
            ) {
              return
            }
            shown++
            var avail = packAvailableQty(promo)
            var qty = posPackCart[promo.id] || 0
            var tile = el('button', 'pos-tile pos-tile--item', '')
            tile.type = 'button'
            if (avail <= 0) tile.className += ' is-disabled'
            tile.appendChild(el('span', 'pos-tile__name', name))
            tile.appendChild(
              el(
                'span',
                'pos-tile__meta',
                Lela.money(promo.price) + (qty ? ' · ×' + qty : '')
              )
            )
            tile.onclick = function () {
              if (avail <= 0 || qty >= avail) {
                Lela.toast('Sin stock para el pack', 'err')
                return
              }
              setPackQty(promo.id, qty + 1)
              posAmount = ''
              renderPosOverlay()
            }
            tileHost.appendChild(tile)
          })(promos[pi])
        }
        var i
        for (i = 0; i < products.length; i++) {
          ;(function (p) {
            var name = String(p.name || '')
            var nameKey = name.toLowerCase().replace(/^\s+|\s+$/g, '')
            if (promoNameSet[nameKey]) return
            if (q && name.toLowerCase().indexOf(q) === -1) return
            if (
              !searching &&
              posStep === 'products' &&
              productFamilyId(p) !== posFamilyId
            ) {
              return
            }
            shown++
            var stock = stockOf(p)
            var qty = posCart[p.id] || 0
            var byW = isSoldByWeight(p)
            var tile = el('button', 'pos-tile pos-tile--item', '')
            tile.type = 'button'
            if (stock <= 0) tile.className += ' is-disabled'
            tile.appendChild(el('span', 'pos-tile__name', name))
            tile.appendChild(
              el(
                'span',
                'pos-tile__meta',
                byW
                  ? Lela.money(p.unitPrice) +
                      '/kg' +
                      (qty ? ' · ' + qty + ' g' : '')
                  : Lela.money(p.unitPrice) + (qty ? ' · ×' + qty : '')
              )
            )
            tile.onclick = function () {
              if (stock <= 0) {
                Lela.toast('Stock insuficiente', 'err')
                return
              }
              if (byW) {
                openWeightPicker(p)
                return
              }
              if (qty >= stock) {
                Lela.toast('Stock insuficiente', 'err')
                return
              }
              setCartQty(p.id, qty + 1)
              posAmount = ''
              renderPosOverlay()
            }
            tileHost.appendChild(tile)
          })(products[i])
        }
        if (!shown) {
          tileHost.appendChild(el('div', 'row empty', 'Sin productos.'))
        }
      }

      function onPosSearch() {
        posFilter = search.value || ''
        paintPosTiles()
      }
      search.oninput = onPosSearch
      search.onkeyup = onPosSearch
      paintPosTiles()
    } else {
      var cartPanel = el('div', 'panel')
      cartPanel.appendChild(el('h2', 'h2', 'Carrito'))
      var cartList = el('div', 'list')
      var empty = true
      var packId
      for (packId in posPackCart) {
        if (!posPackCart.hasOwnProperty(packId) || !posPackCart[packId]) continue
        empty = false
        ;(function (pid, qty) {
          var pr = findPromo(pid)
          if (!pr) return
          var row = el('div', 'row row--line')
          var left = el('div', 'row__body')
          left.appendChild(el('div', 'row__name', pr.name))
          left.appendChild(
            el(
              'div',
              'row__meta',
              qty + ' × ' + Lela.money(pr.price) + ' · ' + packCompLabel(pr)
            )
          )
          row.appendChild(left)
          var act = el('div', 'row__act')
          var minus = el('button', 'btn btn-sm btn-ghost', '−')
          minus.type = 'button'
          minus.onclick = function () {
            setPackQty(pid, qty - 1)
            posAmount = ''
            renderPosOverlay()
          }
          var plus = el('button', 'btn btn-sm btn-secondary', '+')
          plus.type = 'button'
          plus.onclick = function () {
            setPackQty(pid, qty + 1)
            posAmount = ''
            renderPosOverlay()
          }
          act.appendChild(minus)
          act.appendChild(document.createTextNode(' '))
          act.appendChild(plus)
          row.appendChild(act)
          cartList.appendChild(row)
        })(packId, posPackCart[packId])
      }
      var cid
      for (cid in posCart) {
        if (!posCart.hasOwnProperty(cid) || !posCart[cid]) continue
        empty = false
        ;(function (pid, qty) {
          var p = findProduct(pid)
          if (!p) return
          var byW = isSoldByWeight(p)
          var row = el('div', 'row row--line')
          var left = el('div', 'row__body')
          left.appendChild(
            el(
              'div',
              'row__name',
              byW ? p.name + ' (' + qty + ' g)' : p.name
            )
          )
          left.appendChild(
            el(
              'div',
              'row__meta',
              byW
                ? Lela.money(lineMoney(p, qty)) +
                    ' · ' +
                    Lela.money(p.unitPrice) +
                    '/kg'
                : qty + ' × ' + Lela.money(p.unitPrice)
            )
          )
          row.appendChild(left)
          var act = el('div', 'row__act')
          if (byW) {
            var editW = el('button', 'btn btn-sm btn-secondary', 'Peso')
            editW.type = 'button'
            editW.onclick = function () {
              openWeightPicker(p)
            }
            var rmW = el('button', 'btn btn-sm btn-ghost', '−')
            rmW.type = 'button'
            rmW.onclick = function () {
              setCartQty(pid, 0)
              posAmount = ''
              renderPosOverlay()
            }
            act.appendChild(editW)
            act.appendChild(document.createTextNode(' '))
            act.appendChild(rmW)
          } else {
            var minus = el('button', 'btn btn-sm btn-ghost', '−')
            minus.type = 'button'
            minus.onclick = function () {
              setCartQty(pid, qty - 1)
              posAmount = ''
              renderPosOverlay()
            }
            var plus = el('button', 'btn btn-sm btn-secondary', '+')
            plus.type = 'button'
            plus.onclick = function () {
              setCartQty(pid, qty + 1)
              posAmount = ''
              renderPosOverlay()
            }
            act.appendChild(minus)
            act.appendChild(document.createTextNode(' '))
            act.appendChild(plus)
          }
          row.appendChild(act)
          cartList.appendChild(row)
        })(cid, posCart[cid])
      }
      if (empty) {
        cartList.appendChild(el('div', 'row empty', 'El carrito está vacío.'))
      }
      cartPanel.appendChild(cartList)
      cartPanel.appendChild(el('p', 'total', 'Total ' + Lela.money(total)))

      var payField = el('div', 'field')
      payField.appendChild(el('span', 'field__label', 'Método de pago'))
      var payRow = el('div', 'pay-methods')
      var methods = [
        { id: 'efectivo', label: 'Efectivo' },
        { id: 'sinpe', label: 'SINPE' },
        { id: 'tarjeta', label: 'Tarjeta' },
      ]
      var mi
      for (mi = 0; mi < methods.length; mi++) {
        ;(function (m) {
          var b = el(
            'button',
            'btn btn--sm ' +
              (posMethod === m.id ? 'btn--primary' : 'btn--secondary'),
            m.label
          )
          b.type = 'button'
          b.style.marginRight = '0.35rem'
          b.onclick = function () {
            posMethod = m.id
            renderPosOverlay()
          }
          payRow.appendChild(b)
        })(methods[mi])
      }
      payField.appendChild(payRow)
      cartPanel.appendChild(payField)

      var amountInp = document.createElement('input')
      amountInp.type = 'number'
      amountInp.className = 'field__input'
      amountInp.value = posAmount
      var changeEl = el('p', 'row__meta', '')
      function paintChange() {
        var paid = Number(amountInp.value)
        var due = cartTotal()
        if (posMethod === 'efectivo' && paid >= due) {
          changeEl.textContent = 'Vuelto ' + Lela.money(paid - due)
        } else if (paid < due) {
          changeEl.textContent = 'Falta ' + Lela.money(due - paid)
        } else {
          changeEl.textContent = ''
        }
      }
      amountInp.oninput = function () {
        posAmount = amountInp.value
        paintChange()
      }
      cartPanel.appendChild(field('Paga con', amountInp))
      paintChange()
      cartPanel.appendChild(changeEl)

      var sellBtn = el('button', 'btn btn--primary btn--block', 'Registrar venta')
      sellBtn.type = 'button'
      sellBtn.onclick = function () {
        if (!cartHasItems()) {
          Lela.toast('El carrito está vacío', 'err')
          return
        }
        var amount = Number(posAmount)
        if (!(amount >= 0) || isNaN(amount)) {
          Lela.toast('Monto inválido', 'err')
          return
        }
        var lines = cartLines()
        var packs = cartPacks()
        var li
        for (li = 0; li < lines.length; li++) {
          var prod = findProduct(lines[li].productId)
          if (!prod || lines[li].quantity > stockOf(prod)) {
            Lela.toast('Stock insuficiente', 'err')
            return
          }
        }
        var pk
        for (pk = 0; pk < packs.length; pk++) {
          var promo = findPromo(packs[pk].promoId)
          if (!promo || packs[pk].quantity > packAvailableQty(promo)) {
            Lela.toast('Stock insuficiente para el pack', 'err')
            return
          }
        }
        var payload = {
          lines: lines,
          packs: packs,
          paymentMethod: posMethod,
          amountPaid: amount,
        }
        sellBtn.disabled = true
        Lela.post('/sales', payload, function (data) {
          sellBtn.disabled = false
          if (!data || !data.ok) {
            var err = (data && data.error) || 'No se pudo cobrar'
            if (err === 'promo_sin_rebaja') {
              Lela.toast(
                'La promo no rebaja inventario. En Catálogo configurá “Al vender, rebajar de”.',
                'err'
              )
              return
            }
            Lela.toast(Lela.friendlyError(err, err), 'err')
            return
          }
          var sale = data.sale || {}
          clearPosCart()
          Lela.state.refreshSnapshot(function () {
            Lela.toast('Venta registrada. ' + Lela.money(sale.total), 'ok')
            showCompletedSale(sale)
          })
        })
      }
      cartPanel.appendChild(sellBtn)
      body.appendChild(cartPanel)
    }

    modal.appendChild(body)
    ov.appendChild(modal)
    document.body.appendChild(ov)
    try {
      document.body.style.overflow = 'hidden'
    } catch (e3) {}
  }

  function showCompletedSale(sale) {
    closePosOverlay()
    var ov = el('div', 'pos-overlay')
    ov.id = 'pos-overlay'
    var modal = el('div', 'pos-modal')
    var head = el('div', 'pos-overlay__head')
    head.appendChild(el('h2', 'pos-overlay__title', 'Venta registrada'))
    modal.appendChild(head)
    var body = el('div', 'pos-overlay__body')
    var panel = el('div', 'panel')
    panel.appendChild(
      el('p', 'total', 'Total ' + Lela.money(sale && sale.total))
    )
    panel.appendChild(
      el(
        'p',
        'row__meta',
        (sale && sale.paymentMethod ? String(sale.paymentMethod) : '') +
          (sale && sale.id ? ' · ' + sale.id : '')
      )
    )
    var printBtn = el('button', 'btn btn--secondary btn--block', 'Imprimir')
    printBtn.type = 'button'
    printBtn.onclick = function () {
      if (!sale || !sale.id) return
      Lela.post('/sales/' + sale.id + '/print', {}, function (pr) {
        if (!pr || !pr.ok) {
          Lela.toast((pr && pr.error) || 'No se pudo imprimir', 'err')
        } else {
          Lela.toast('Enviado a imprimir', 'ok')
        }
      })
    }
    var again = el('button', 'btn btn--primary btn--block', 'Nueva factura')
    again.type = 'button'
    again.onclick = function () {
      openPosOverlay()
    }
    var done = el('button', 'btn btn--ghost btn--block', 'Volver al registro')
    done.type = 'button'
    done.onclick = function () {
      closePosOverlay()
      Lela.state.refreshSnapshot(function () {
        if (posHostMain) Lela.screens.pos(posHostMain)
      })
    }
    panel.appendChild(printBtn)
    panel.appendChild(again)
    panel.appendChild(done)
    body.appendChild(panel)
    modal.appendChild(body)
    ov.appendChild(modal)
    document.body.appendChild(ov)
  }

  Lela.screens.pos = function (main) {
    posHostMain = main
    closePosOverlay()
    main.innerHTML = ''

    var head = el('header', 'module-head module-head--ops')
    var copy = el('div', 'module-head__copy')
    copy.appendChild(el('p', 'module-head__kicker', 'Punto de venta'))
    copy.appendChild(el('h1', 'module-head__title', 'Facturación'))
    copy.appendChild(
      el(
        'p',
        'module-head__lede',
        'Historial del día. Abrí el POS para cobrar una venta nueva.'
      )
    )
    head.appendChild(copy)
    var acts = el('div', 'module-head__actions')
    var nueva = el('button', 'btn btn--primary', 'Nueva venta')
    nueva.type = 'button'
    nueva.onclick = function () {
      openPosOverlay()
    }
    acts.appendChild(nueva)
    head.appendChild(acts)
    main.appendChild(head)

    var section = el('section', 'panel')
    section.appendChild(el('h2', 'h2', 'Registro de facturas'))
    var sales = daySales()
    section.appendChild(
      el(
        'p',
        'row__meta',
        sales.length
          ? sales.length + ' recientes · tocá una para ver detalle'
          : 'Sin facturas aún'
      )
    )
    var list = el('div', 'list')
    if (!sales.length) {
      list.appendChild(
        el('div', 'row empty', 'Todavía no hay facturas. Usá Nueva venta para cobrar.')
      )
    }
    var si
    for (si = 0; si < sales.length; si++) {
      ;(function (sale) {
        var row = el('div', 'row row--tap')
        var left = document.createElement('div')
        left.style.webkitFlex = '1'
        left.style.flex = '1'
        left.appendChild(
          el(
            'div',
            'row__name',
            Lela.money(sale.total) +
              ' · ' +
              (sale.paymentMethod || 'pago')
          )
        )
        left.appendChild(
          el(
            'div',
            'row__meta',
            formatSaleWhen(sale.createdAt) +
              (saleLinesSummary(sale) ? ' · ' + saleLinesSummary(sale) : '')
          )
        )
        row.appendChild(left)
        row.onclick = function () {
          openSaleDetail(sale)
        }
        list.appendChild(row)
      })(sales[si])
    }
    section.appendChild(list)
    main.appendChild(section)
  }

  function saleLinesSummary(sale) {
    var lines = (sale && sale.lines) || []
    var names = []
    var i
    for (i = 0; i < lines.length; i++) {
      var line = lines[i]
      var name = String(line.name || '')
      if (!name || name.indexOf('(comp.)') !== -1) continue
      if (Number(line.unitPrice) === 0 && Number(line.subtotal) === 0) continue
      names.push(name)
      if (names.length >= 3) break
    }
    return names.join(', ')
  }

  function openSaleDetail(sale) {
    var lines = (sale && sale.lines) || []
    var body = '<div class="list">'
    var i
    var shown = 0
    for (i = 0; i < lines.length; i++) {
      var line = lines[i]
      var name = String(line.name || 'Ítem')
      if (name.indexOf('(comp.)') !== -1) continue
      if (
        Number(line.unitPrice) === 0 &&
        Number(line.subtotal) === 0 &&
        String(line.productId || '').indexOf('pack:') !== 0
      ) {
        continue
      }
      shown++
      body +=
        '<div class="row"><div class="row__name">' +
        esc(name) +
        '</div><div class="row__meta">' +
        esc(line.quantity || 0) +
        ' × ' +
        esc(Lela.money(line.unitPrice)) +
        ' = ' +
        esc(Lela.money(line.subtotal)) +
        '</div></div>'
    }
    if (!shown) body += '<div class="row empty">Sin líneas.</div>'
    body += '</div>'
    body +=
      '<p class="total">Total ' +
      esc(Lela.money(sale && sale.total)) +
      '</p>'
    body +=
      '<p class="row__meta">' +
      esc(sale && sale.paymentMethod ? sale.paymentMethod : '') +
      ' · pagó ' +
      esc(Lela.money(sale && sale.amountPaid)) +
      (sale && sale.change
        ? ' · vuelto ' + esc(Lela.money(sale.change))
        : '') +
      '</p>'
    body +=
      '<p class="row__meta">' + esc(formatSaleWhen(sale && sale.createdAt)) + '</p>'
    Lela.openDrawer('Factura', body, '')
  }

  /* ——— Inventario ——— */
  function pickPhoto(kind, onDone) {
    var input = Lela.$('file-pick')
    if (!input) {
      onDone(null)
      return
    }
    input.onchange = function () {
      var file = input.files && input.files[0]
      input.value = ''
      input.onchange = null
      if (!file) {
        onDone(null)
        return
      }
      Lela.fileToJpegDataUrl(file, 1280, 0.82, function (dataUrl) {
        if (!dataUrl) {
          Lela.toast('No se pudo leer la foto', 'err')
          onDone(null)
          return
        }
        Lela.uploadDataUrl(dataUrl, kind || 'product', function (res) {
          if (!res || !res.ok || !res.path) {
            Lela.toast((res && res.error) || 'Error al subir foto', 'err')
            onDone(null)
            return
          }
          onDone(res.path)
        })
      })
    }
    input.click()
  }

  function openProductDrawer(main, product) {
    var editing = !!(product && product.id)
    var draft = {
      id: editing ? product.id : undefined,
      name: editing ? product.name || '' : '',
      unitPrice: editing ? Number(product.unitPrice) || 0 : 0,
      physicalStock: editing ? stockOf(product) : 0,
      photoPath: editing
        ? product.photoPath || Lela.productImage(product)
        : '',
      presentationName: editing
        ? product.presentationName || 'Unidad'
        : 'Unidad',
      soldByWeight: editing ? isSoldByWeight(product) : false,
    }

    function paint() {
      var preview =
        draft.photoPath ||
        Lela.productImage({ name: draft.name || 'producto' })
      var body =
        '<label class="field"><span>Nombre</span>' +
        '<input id="inv-name" class="field__input" type="text" value="' +
        esc(draft.name) +
        '" placeholder="Ej. Manitas" /></label>' +
        '<label class="field"><span><input id="inv-weight" type="checkbox"' +
        (draft.soldByWeight ? ' checked' : '') +
        ' /> Se vende por peso (gramos)</span></label>' +
        '<div class="field-row">' +
        '<label class="field"><span>' +
        (draft.soldByWeight ? 'Precio / kg' : 'Precio') +
        '</span>' +
        '<input id="inv-price" class="field__input" type="number" inputmode="decimal" value="' +
        esc(draft.unitPrice) +
        '" /></label>' +
        '<label class="field"><span>' +
        (draft.soldByWeight ? 'Stock (gramos)' : 'Stock (queda)') +
        '</span>' +
        '<input id="inv-stock" class="field__input" type="number" inputmode="numeric" min="0" step="1" value="' +
        esc(draft.physicalStock) +
        '" /></label>' +
        '</div>' +
        '<p class="hint">' +
        (draft.soldByWeight
          ? 'Al facturar se pide el peso en gramos y se calcula el precio.'
          : 'Poné el stock final (ej. hay 2 y llegan 3 → escribí <strong>5</strong>).') +
        '</p>' +
        '<div class="photo-prev" id="inv-photo-prev" style="background-image:url(\'' +
        esc(preview) +
        '\')"></div>' +
        '<button type="button" id="inv-photo-btn" class="btn btn-secondary btn-block">Cambiar foto</button>'

      var foot =
        '<button type="button" id="inv-save" class="btn btn-primary">' +
        (editing ? 'Guardar' : 'Crear producto') +
        '</button>'
      if (editing) {
        foot +=
          '<button type="button" id="inv-del" class="soft-link soft-link--muted">Eliminar del catálogo</button>'
      }

      Lela.openDrawer(
        editing ? 'Editar · ' + (draft.name || 'producto') : 'Nuevo producto',
        body,
        foot
      )

      var nameEl = Lela.$('inv-name')
      var priceEl = Lela.$('inv-price')
      var stockEl = Lela.$('inv-stock')
      var weightEl = Lela.$('inv-weight')
      var photoBtn = Lela.$('inv-photo-btn')
      var saveBtn = Lela.$('inv-save')
      var delBtn = Lela.$('inv-del')

      function readDraft() {
        draft.name = (nameEl.value || '').replace(/^\s+|\s+$/g, '')
        draft.unitPrice = Number(priceEl.value)
        draft.soldByWeight = !!(weightEl && weightEl.checked)
        var stockRaw = stockEl ? stockEl.value : ''
        var stockN = Number(stockRaw)
        if (stockRaw === '' || isNaN(stockN) || stockN < 0) {
          draft.physicalStock = NaN
        } else {
          draft.physicalStock = Math.floor(stockN)
        }
      }

      if (weightEl) {
        weightEl.onchange = function () {
          readDraft()
          paint()
        }
      }

      photoBtn.onclick = function () {
        readDraft()
        pickPhoto('product', function (path) {
          if (!path) return
          draft.photoPath = path
          paint()
        })
      }

      saveBtn.onclick = function () {
        readDraft()
        if (!draft.name) {
          Lela.toast('Nombre requerido', 'err')
          return
        }
        if (isNaN(draft.physicalStock)) {
          Lela.toast('Stock inválido: poné el número que debe quedar', 'err')
          return
        }
        if (isNaN(draft.unitPrice) || draft.unitPrice < 0) {
          Lela.toast('Precio inválido', 'err')
          return
        }
        saveBtn.disabled = true
        Lela.post(
          '/admin/products',
          {
            id: draft.id,
            name: draft.name,
            presentationName: draft.soldByWeight
              ? 'kg'
              : draft.presentationName || 'Unidad',
            unitPrice: draft.unitPrice,
            physicalStock: draft.physicalStock,
            photoPath: draft.photoPath || undefined,
            soldByWeight: !!draft.soldByWeight,
            active: true,
          },
          function (res) {
            saveBtn.disabled = false
            if (!res || !res.ok) {
              Lela.toast((res && res.error) || 'No se pudo guardar', 'err')
              return
            }
            Lela.closeDrawer()
            Lela.toast(
              editing
                ? 'Guardado · stock ' + draft.physicalStock
                : 'Producto creado',
              'ok'
            )
            rerender(Lela.screens.inv, main)
          }
        )
      }

      if (delBtn) {
        delBtn.onclick = function () {
          readDraft()
          Lela.confirmSoft(
            {
              title: '¿Eliminar producto?',
              body: 'Se ocultará del catálogo.',
              confirmLabel: 'Eliminar',
              danger: true,
            },
            function () {
              Lela.post(
                '/admin/products',
                {
                  id: draft.id,
                  name: draft.name || (product && product.name) || '',
                  presentationName: draft.presentationName || 'Unidad',
                  unitPrice: draft.unitPrice,
                  physicalStock: draft.physicalStock,
                  photoPath: draft.photoPath || undefined,
                  active: false,
                },
                function (res) {
                  if (!res || !res.ok) {
                    Lela.toast(
                      (res && res.error) || 'No se pudo eliminar',
                      'err'
                    )
                    return
                  }
                  Lela.closeDrawer()
                  Lela.toast('Producto eliminado', 'ok')
                  rerender(Lela.screens.inv, main)
                }
              )
            }
          )
        }
      }
    }

    paint()
  }

  /* Merma / Producción: mismo modal de catálogo que Nueva venta (búsqueda + filas +/−) */
  var opsFilter = ''
  var opsHostMain = null
  var mermaCart = {}
  var mermaReason = 'Producto dañado'
  var prodQtyMap = {}
  var prodDraftLines = []

  function closeOpsOverlay() {
    var ov = document.getElementById('ops-overlay')
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov)
    try {
      if (
        !document.getElementById('pos-overlay') &&
        !document.getElementById('drawer')
      ) {
        document.body.style.overflow = ''
      }
    } catch (e) {}
  }

  function opsCartCount(map) {
    var n = 0
    var id
    for (id in map) {
      if (map.hasOwnProperty(id) && map[id] > 0) n += Number(map[id]) || 0
    }
    return n
  }

  function setOpsQty(map, id, n) {
    n = Number(n) || 0
    if (n <= 0) delete map[id]
    else map[id] = n
  }

  function buildOpsShell(title, meta, primaryLabel, primaryDisabled, onPrimary) {
    if (Lela.closePosOverlay) {
      try {
        Lela.closePosOverlay()
      } catch (e0) {}
    }
    if (Lela.closeDrawer) {
      try {
        Lela.closeDrawer()
      } catch (e1) {}
    }
    closeOpsOverlay()

    var ov = el('div', 'pos-overlay')
    ov.id = 'ops-overlay'
    var modal = el('div', 'pos-modal')

    var head = el('div', 'pos-overlay__head')
    var titleWrap = el('div', null)
    titleWrap.appendChild(el('h2', 'pos-overlay__title', title))
    var metaEl = el('p', 'pos-overlay__meta', meta)
    metaEl.id = 'ops-shell-meta'
    titleWrap.appendChild(metaEl)
    head.appendChild(titleWrap)

    var headActs = el('div', 'pos-overlay__acts')
    var primary = el('button', 'btn btn--primary btn--sm', primaryLabel)
    primary.type = 'button'
    primary.id = 'ops-primary-btn'
    primary.disabled = !!primaryDisabled
    primary.onclick = onPrimary
    headActs.appendChild(primary)
    var closeBtn = el('button', 'btn btn--secondary btn--sm', 'Cerrar')
    closeBtn.type = 'button'
    closeBtn.onclick = function () {
      closeOpsOverlay()
    }
    headActs.appendChild(closeBtn)
    head.appendChild(headActs)
    modal.appendChild(head)

    var body = el('div', 'pos-overlay__body')
    modal.appendChild(body)
    ov.appendChild(modal)
    document.body.appendChild(ov)
    try {
      document.body.style.overflow = 'hidden'
    } catch (e2) {}
    return { ov: ov, modal: modal, body: body }
  }

  function appendOpsSearch(body, onChange) {
    var searchRow = el('div', 'field pos-search')
    var search = document.createElement('input')
    search.type = 'search'
    search.className = 'field__input'
    search.placeholder = 'Buscar por nombre…'
    search.value = opsFilter
    search.id = 'ops-search'
    search.setAttribute('autocapitalize', 'off')
    search.setAttribute('autocomplete', 'off')
    search.onkeydown = function (ev) {
      ev = ev || window.event
      if ((ev.keyCode || ev.which) === 13) {
        if (ev.preventDefault) ev.preventDefault()
        return false
      }
    }
    function onSearch() {
      opsFilter = search.value || ''
      onChange()
    }
    search.oninput = onSearch
    search.onkeyup = onSearch
    searchRow.appendChild(search)
    body.appendChild(searchRow)
    return search
  }

  function paintOpsProductRow(list, p, metaText, qty, maxQty, onMinus, onPlus) {
    var row = el('div', 'row row--line')
    var thumb = el('div', 'row__thumb')
    thumb.style.backgroundImage =
      'url("' + Lela.productImage(p).replace(/"/g, '') + '")'
    var left = document.createElement('div')
    left.className = 'row__body'
    left.appendChild(el('div', 'row__name', p.name || ''))
    left.appendChild(el('div', 'row__meta', metaText))
    var act = el('div', 'row__act')
    var minus = el('button', 'btn btn-sm btn-ghost', '−')
    minus.type = 'button'
    minus.onclick = onMinus
    var plus = el('button', 'btn btn-sm btn-secondary', '+')
    plus.type = 'button'
    plus.disabled = maxQty != null && (maxQty <= 0 || qty >= maxQty)
    plus.onclick = onPlus
    act.appendChild(minus)
    act.appendChild(document.createTextNode(' '))
    act.appendChild(plus)
    row.appendChild(thumb)
    row.appendChild(left)
    row.appendChild(act)
    list.appendChild(row)
  }

  function openMermaDrawer(main) {
    opsHostMain = main
    mermaCart = {}
    opsFilter = ''
    mermaReason = 'Producto dañado'
    renderMermaOverlay()
  }

  function renderMermaOverlay() {
    var products = activeProducts()
    var totalQ = opsCartCount(mermaCart)
    var shell = buildOpsShell(
      'Merma',
      totalQ ? totalQ + ' unidades' : 'Baja de inventario',
      'Registrar',
      !totalQ,
      function () {
        submitMerma()
      }
    )
    var body = shell.body

    var reasonField = el('div', 'field')
    var reasonLab = document.createElement('span')
    reasonLab.className = 'field__label'
    reasonLab.textContent = 'Motivo'
    reasonField.appendChild(reasonLab)
    var reasonInp = document.createElement('input')
    reasonInp.type = 'text'
    reasonInp.className = 'field__input'
    reasonInp.value = mermaReason
    reasonInp.oninput = function () {
      mermaReason = reasonInp.value
    }
    reasonField.appendChild(reasonInp)
    body.appendChild(reasonField)

    appendOpsSearch(body, function () {
      paintMermaList()
    })

    var prodPanel = el('div', 'panel')
    prodPanel.appendChild(el('h2', 'h2', 'Productos'))
    var prodList = el('div', 'list')
    prodList.id = 'ops-prod-list'
    prodPanel.appendChild(prodList)
    body.appendChild(prodPanel)

    function paintMermaList() {
      prodList.innerHTML = ''
      var q = (opsFilter || '').toLowerCase()
      var shown = 0
      var i
      for (i = 0; i < products.length; i++) {
        ;(function (p) {
          var name = String(p.name || '')
          if (q && name.toLowerCase().indexOf(q) === -1) return
          shown++
          var stock = stockOf(p)
          var qty = mermaCart[p.id] || 0
          paintOpsProductRow(
            prodList,
            p,
            'stock ' +
              stock +
              (qty ? ' · merma ' + qty : ''),
            qty,
            stock,
            function () {
              setOpsQty(mermaCart, p.id, qty - 1)
              renderMermaOverlay()
            },
            function () {
              setOpsQty(mermaCart, p.id, qty + 1)
              renderMermaOverlay()
            }
          )
        })(products[i])
      }
      if (!shown) {
        prodList.appendChild(el('div', 'row empty', 'Sin productos.'))
      }
    }
    paintMermaList()
  }

  function submitMerma() {
    var reason = String(mermaReason || '').replace(/^\s+|\s+$/g, '')
    var ids = []
    var id
    for (id in mermaCart) {
      if (mermaCart.hasOwnProperty(id) && mermaCart[id] > 0) ids.push(id)
    }
    if (!ids.length) {
      Lela.toast('Agregá productos a la merma', 'err')
      return
    }
    var i = 0
    function next() {
      if (i >= ids.length) {
        closeOpsOverlay()
        Lela.toast('Merma registrada', 'ok')
        if (opsHostMain) rerender(Lela.screens.inv, opsHostMain)
        return
      }
      var pid = ids[i]
      var qty = mermaCart[pid]
      var p = findProduct(pid)
      if (p && qty > stockOf(p)) {
        Lela.toast('Stock insuficiente: ' + (p.name || ''), 'err')
        return
      }
      i++
      Lela.post(
        '/merma',
        { productId: pid, quantity: qty, reason: reason || 'Producto dañado' },
        function (res) {
          if (!res || !res.ok) {
            Lela.toast((res && res.error) || 'No se pudo registrar', 'err')
            return
          }
          next()
        }
      )
    }
    next()
  }

  function openProductionDrawer(main) {
    opsHostMain = main
    opsFilter = ''
    prodQtyMap = {}
    Lela.get('/production/draft', function (data) {
      if (!data || !data.ok || !data.lines) {
        Lela.toast(
          (data && data.error) || 'No se pudo cargar la producción',
          'err'
        )
        return
      }
      prodDraftLines = data.lines
      var j
      for (j = 0; j < prodDraftLines.length; j++) {
        prodQtyMap[prodDraftLines[j].productId] = 0
      }
      renderProductionOverlay()
    })
  }

  function renderProductionOverlay() {
    var totalQ = opsCartCount(prodQtyMap)
    var shell = buildOpsShell(
      'Producción',
      totalQ ? 'Sumar ' + totalQ + ' al stock' : 'Tocá + o escribí cuántos',
      'Guardar',
      !totalQ,
      function () {
        submitProduction()
      }
    )
    var body = shell.body

    appendOpsSearch(body, function () {
      paintProdList()
    })

    var prodPanel = el('div', 'panel')
    prodPanel.appendChild(el('h2', 'h2', 'Productos'))
    var prodList = el('div', 'list')
    prodList.id = 'ops-prod-list'
    prodPanel.appendChild(prodList)
    body.appendChild(prodPanel)

    function refreshHead() {
      var tq = opsCartCount(prodQtyMap)
      var meta = document.getElementById('ops-shell-meta')
      if (meta) {
        meta.textContent = tq
          ? 'Sumar ' + tq + ' al stock'
          : 'Tocá + o escribí cuántos'
      }
      var btn = document.getElementById('ops-primary-btn')
      if (btn) btn.disabled = !tq
    }

    function paintProdList() {
      prodList.innerHTML = ''
      var q = (opsFilter || '').toLowerCase()
      var shown = 0
      var i
      for (i = 0; i < prodDraftLines.length; i++) {
        ;(function (line) {
          var name = String(line.name || '')
          if (q && name.toLowerCase().indexOf(q) === -1) return
          shown++
          var p =
            findProduct(line.productId) || {
              id: line.productId,
              name: line.name,
            }
          var qty = prodQtyMap[line.productId] || 0
          var liveStock = stockOf(p)
          var row = el('div', 'row row--line')
          var thumb = el('div', 'row__thumb')
          thumb.style.backgroundImage =
            'url("' + Lela.productImage(p).replace(/"/g, '') + '")'
          var left = document.createElement('div')
          left.className = 'row__body'
          left.appendChild(el('div', 'row__name', p.name || name))
          left.appendChild(
            el(
              'div',
              'row__meta',
              'stock ' +
                liveStock +
                (qty ? ' → ' + (liveStock + qty) : '') +
                ' · vendido ' +
                line.sold
            )
          )
          var act = el('div', 'row__act')
          var minus = el('button', 'btn btn-sm btn-ghost', '−')
          minus.type = 'button'
          minus.onclick = function () {
            setOpsQty(prodQtyMap, line.productId, (prodQtyMap[line.productId] || 0) - 1)
            paintProdList()
            refreshHead()
          }
          var qtyInp = document.createElement('input')
          qtyInp.type = 'number'
          qtyInp.className = 'field__input prod-qty-inp'
          qtyInp.setAttribute('inputmode', 'numeric')
          qtyInp.min = '0'
          qtyInp.step = '1'
          qtyInp.value = String(qty || 0)
          qtyInp.style.width = '3.2rem'
          qtyInp.style.margin = '0 0.25rem'
          qtyInp.style.textAlign = 'center'
          qtyInp.oninput = function () {
            var n = Math.floor(Number(qtyInp.value) || 0)
            if (n < 0 || isNaN(n)) n = 0
            setOpsQty(prodQtyMap, line.productId, n)
            refreshHead()
          }
          var plus = el('button', 'btn btn-sm btn-secondary', '+')
          plus.type = 'button'
          plus.onclick = function () {
            setOpsQty(prodQtyMap, line.productId, (prodQtyMap[line.productId] || 0) + 1)
            paintProdList()
            refreshHead()
          }
          act.appendChild(minus)
          act.appendChild(qtyInp)
          act.appendChild(plus)
          row.appendChild(thumb)
          row.appendChild(left)
          row.appendChild(act)
          prodList.appendChild(row)
        })(prodDraftLines[i])
      }
      if (!shown) {
        prodList.appendChild(el('div', 'row empty', 'Sin productos.'))
      }
    }
    paintProdList()
  }

  function submitProduction() {
    var payload = []
    var totalAdd = 0
    var i
    for (i = 0; i < prodDraftLines.length; i++) {
      var line = prodDraftLines[i]
      var qty = Math.floor(Number(prodQtyMap[line.productId]) || 0)
      if (qty < 0 || isNaN(qty)) {
        Lela.toast('Cantidades inválidas', 'err')
        return
      }
      if (qty > 0) totalAdd += qty
      var p = findProduct(line.productId)
      payload.push({
        productId: line.productId,
        name: line.name || '',
        sold: line.sold || 0,
        stock: p ? stockOf(p) : line.stock || 0,
        quantity: qty,
      })
    }
    if (!(totalAdd > 0)) {
      Lela.toast('Indicá cuánto produjo (botón +)', 'err')
      return
    }
    Lela.post('/production', { lines: payload }, function (res) {
      if (!res || !res.ok) {
        var err = (res && res.error) || 'No se pudo guardar'
        Lela.toast(Lela.friendlyError(err, err), 'err')
        return
      }
      closeOpsOverlay()
      var detail = ''
      if (res.added && res.added.length === 1) {
        detail =
          ' · ' +
          res.added[0].name +
          ' queda en ' +
          res.added[0].stockAfter
      }
      Lela.toast(
        'Producción sumada · +' + totalAdd + ' al stock' + detail,
        'ok'
      )
      if (opsHostMain) rerender(Lela.screens.inv, opsHostMain)
    })
  }

  var invFilter = ''

  Lela.screens.inv = function (main) {
    main.innerHTML = ''
    var products = activeProducts()
    var mermaRecords = snap().mermaRecords || []
    var sheets = snap().productionSheets || []

    var head = el('header', 'module-head module-head--ops')
    var copy = el('div', 'module-head__copy')
    copy.appendChild(el('p', 'module-head__kicker', 'Bodega y horno'))
    copy.appendChild(el('h1', 'module-head__title', 'Saldos de inventario'))
    copy.appendChild(
      el(
        'p',
        'module-head__lede',
        'Tocá un producto para cambiar nombre, precio, stock o foto.'
      )
    )
    var addLink = el('button', 'soft-link', 'Agregar producto')
    addLink.type = 'button'
    addLink.onclick = function () {
      openProductDrawer(main, null)
    }
    copy.appendChild(addLink)
    head.appendChild(copy)
    var actions = el('div', 'module-head__actions')
    var btnProd = el('button', 'btn btn--secondary btn--sm', 'Producción')
    btnProd.type = 'button'
    btnProd.onclick = function () {
      openProductionDrawer(main)
    }
    var btnMerma = el('button', 'btn btn--secondary btn--sm', 'Merma')
    btnMerma.type = 'button'
    btnMerma.style.marginLeft = '0.4rem'
    btnMerma.onclick = function () {
      openMermaDrawer(main)
    }
    actions.appendChild(btnProd)
    actions.appendChild(btnMerma)
    head.appendChild(actions)
    main.appendChild(head)

    var filterWrap = el('div', 'field inv-filter')
    var filterInp = document.createElement('input')
    filterInp.type = 'search'
    filterInp.className = 'field__input'
    filterInp.placeholder = 'Buscar producto…'
    filterInp.value = invFilter
    filterInp.id = 'inv-search'
    filterInp.setAttribute('autocapitalize', 'off')
    filterInp.setAttribute('autocomplete', 'off')
    filterWrap.appendChild(filterInp)
    main.appendChild(filterWrap)

    var list = el('div', 'list')
    list.id = 'inv-list'

    function paintInvList() {
      list.innerHTML = ''
      var q = (invFilter || '').toLowerCase()
      var shown = 0
      var i
      for (i = 0; i < products.length; i++) {
        ;(function (p) {
          var name = String(p.name || '')
          if (q && name.toLowerCase().indexOf(q) === -1) return
          shown++
          var row = el('div', 'row row--line row--tap')
          var thumb = el('div', 'row__thumb')
          thumb.style.backgroundImage =
            'url("' + Lela.productImage(p).replace(/"/g, '') + '")'
          var left = el('div', 'row__body')
          left.appendChild(el('div', 'row__name', name))
          left.appendChild(
            el(
              'div',
              'row__meta',
              Lela.money(p.unitPrice) + ' · stock ' + stockOf(p)
            )
          )
          row.appendChild(thumb)
          row.appendChild(left)
          row.onclick = function () {
            openProductDrawer(main, p)
          }
          list.appendChild(row)
        })(products[i])
      }
      if (!shown) {
        list.appendChild(
          el(
            'div',
            'row empty',
            products.length
              ? 'Ningún producto coincide.'
              : 'Sin productos activos.'
          )
        )
      }
    }

    function onInvSearch() {
      invFilter = filterInp.value || ''
      paintInvList()
    }
    filterInp.oninput = onInvSearch
    filterInp.onkeyup = onInvSearch
    paintInvList()
    main.appendChild(list)

    var recent = el('div', 'panel')
    recent.appendChild(el('h2', 'h2', 'Reciente'))
    var mMax = Math.min(5, mermaRecords.length)
    if (mMax) {
      recent.appendChild(el('h2', 'h2', 'Mermas'))
      var ml = el('div', 'list')
      var mi
      for (mi = 0; mi < mMax; mi++) {
        var m = mermaRecords[mi]
        ml.appendChild(
          el(
            'div',
            'row',
            (m.productName || m.productId || '—') +
              ' · ' +
              (m.quantity || 0) +
              (m.reason ? ' · ' + m.reason : '')
          )
        )
      }
      recent.appendChild(ml)
    }
    var sMax = Math.min(3, sheets.length)
    if (sMax) {
      recent.appendChild(el('h2', 'h2', 'Producción'))
      var sl = el('div', 'list')
      var si
      for (si = 0; si < sMax; si++) {
        var s = sheets[si]
        sl.appendChild(
          el(
            'div',
            'row',
            (s.businessDate || '') +
              (s.createdAt ? ' · ' + String(s.createdAt).slice(0, 16).replace('T', ' ') : '')
          )
        )
      }
      recent.appendChild(sl)
    }
    if (!mMax && !sMax) {
      recent.appendChild(el('p', 'empty', 'Sin mermas ni hojas recientes.'))
    }
    main.appendChild(recent)
  }

  /* ——— Cierre ——— */
  function seedCierreCounted(key) {
    cierreCounted = { _key: key }
    var i
    for (i = 0; i < CAJA_IDS.length; i++) {
      cierreCounted[CAJA_IDS[i]] = accountBalance(CAJA_IDS[i])
    }
  }

  function seedCierreInventory(key) {
    cierreInventory = { _key: key }
    var products = activeProducts()
    var j
    for (j = 0; j < products.length; j++) {
      cierreInventory[products[j].id] = stockOf(products[j])
    }
  }

  function ensureCierreState() {
    var open = snap().openShift
    var key = open && open.id ? open.id : 'none'
    if (!cierreCounted || cierreCounted._key !== key) {
      seedCierreCounted(key)
    }
    if (!cierreInventory || cierreInventory._key !== key) {
      seedCierreInventory(key)
    }
  }

  /** Vuelve conteos de caja e inventario a los valores del sistema. */
  function resetCierreConteo(main) {
    Lela.confirmSoft(
      {
        title: '¿Reiniciar conteo?',
        body: 'Se borran los montos y cantidades que apuntaste. Caja e inventario vuelven a lo del sistema.',
        confirmLabel: 'Reiniciar',
        cancelLabel: 'Cancelar',
        danger: true,
      },
      function () {
        var open = snap().openShift
        var key = open && open.id ? open.id : 'none'
        seedCierreCounted(key)
        seedCierreInventory(key)
        Lela.toast('Conteo reiniciado', 'ok')
        if (cierreSection !== 'caja' && cierreSection !== 'conteo') {
          cierreSection = 'caja'
        }
        Lela.screens.cierre(main)
      }
    )
  }

  function openingCashError(code) {
    return Lela.friendlyError(code, 'No se pudo abrir')
  }

  function readOpeningCashInput(inp) {
    var raw = String(inp.value || '').trim()
    if (raw === '') return null
    var n = Number(raw)
    if (!isFinite(n) || n < 0) return null
    return n
  }

  function renderNoShift(main) {
    main.appendChild(el('p', 'empty', 'No hay turno abierto.'))
    var panel = el('div', 'panel')
    panel.appendChild(el('h2', 'h2', 'Abrir turno'))
    panel.appendChild(
      el(
        'p',
        'hint',
        'Contá el efectivo en caja e indicá el monto. Es obligatorio para abrir.'
      )
    )
    var amountInp = document.createElement('input')
    amountInp.type = 'number'
    amountInp.className = 'field__input'
    amountInp.min = '0'
    amountInp.step = '1'
    amountInp.placeholder = '0'
    amountInp.setAttribute('inputmode', 'decimal')
    amountInp.setAttribute('aria-label', 'Monto de apertura')
    panel.appendChild(field('Monto de apertura (efectivo)', amountInp))
    var list = el('div', 'list')
    list.appendChild(el('div', 'row empty', 'Cargando…'))
    panel.appendChild(list)
    main.appendChild(panel)

    Lela.get('/shifts/templates', function (data) {
      list.innerHTML = ''
      var items = (data && data.items) || []
      if (!items.length) {
        list.appendChild(el('div', 'row empty', 'No hay turnos para abrir.'))
        return
      }
      var i
      for (i = 0; i < items.length; i++) {
        ;(function (t) {
          var row = el('div', 'row')
          row.appendChild(el('div', 'row__name', t.name || 'Turno'))
          var act = el('div', 'row__act')
          var btn = el('button', 'btn btn-sm btn-primary', 'Abrir')
          btn.type = 'button'
          btn.style.width = 'auto'
          btn.onclick = function () {
            var openingCash = readOpeningCashInput(amountInp)
            if (openingCash == null) {
              Lela.toast('Indicá el monto de apertura', 'err')
              try {
                amountInp.focus()
              } catch (e) {}
              return
            }
            btn.disabled = true
            Lela.post(
              '/shifts/open',
              { templateId: t.id, openingCash: openingCash },
              function (res) {
                btn.disabled = false
                if (!res || !res.ok) {
                  Lela.toast(openingCashError(res && res.error), 'err')
                  return
                }
                Lela.toast('Turno abierto', 'ok')
                cierreCounted = null
                cierreInventory = null
                cierreExpenses = null
                rerender(Lela.screens.cierre, main)
              }
            )
          }
          act.appendChild(btn)
          row.appendChild(act)
          list.appendChild(row)
        })(items[i])
      }
    })
  }

  function renderOpeningCashCard(main, host) {
    var open = snap().openShift
    if (!open || !open.id) return
    var card = el('div', 'count-card')
    card.appendChild(el('div', 'count-card__title', 'Fondo de apertura'))
    var current =
      open.expectedCash != null ? Number(open.expectedCash) : null
    card.appendChild(
      el(
        'div',
        'count-card__meta',
        current != null && isFinite(current)
          ? 'Registrado ' + Lela.money(current)
          : 'Sin monto registrado'
      )
    )
    if (Lela.state.isAdmin()) {
      var inp = document.createElement('input')
      inp.type = 'number'
      inp.className = 'field__input'
      inp.min = '0'
      inp.step = '1'
      inp.value = current != null && isFinite(current) ? String(current) : ''
      inp.setAttribute('aria-label', 'Editar fondo de apertura')
      card.appendChild(field('Monto de apertura', inp))
      var save = el('button', 'btn btn-sm btn-primary', 'Guardar monto')
      save.type = 'button'
      save.style.width = 'auto'
      save.style.marginTop = '0.5rem'
      save.onclick = function () {
        var openingCash = readOpeningCashInput(inp)
        if (openingCash == null) {
          Lela.toast('Indicá un monto válido', 'err')
          return
        }
        save.disabled = true
        Lela.post(
          '/shifts/' + open.id + '/opening-cash',
          { openingCash: openingCash },
          function (res) {
            save.disabled = false
            if (!res || !res.ok) {
              Lela.toast(
                openingCashError(res && res.error) || 'No se pudo guardar',
                'err'
              )
              return
            }
            Lela.toast('Monto de apertura actualizado', 'ok')
            cierreCounted = null
            rerender(Lela.screens.cierre, main)
          }
        )
      }
      card.appendChild(save)
    }
    host.appendChild(card)
  }

  function renderCaja(main, host) {
    ensureCierreState()
    renderOpeningCashCard(main, host)
    var totalMeta = el('div', 'count-card__meta', '')
    function paintCajaTotal() {
      var sumSistema = 0
      var sumContado = 0
      var ti
      for (ti = 0; ti < CAJA_IDS.length; ti++) {
        var tid = CAJA_IDS[ti]
        sumSistema += accountBalance(tid)
        sumContado += Number(cierreCounted[tid]) || 0
      }
      var diff = sumContado - sumSistema
      totalMeta.textContent =
        'Sistema ' +
        Lela.money(sumSistema) +
        ' · Contado ' +
        Lela.money(sumContado) +
        ' · Diff ' +
        (diff >= 0 ? '+' : '') +
        Lela.money(diff)
    }
    var i
    for (i = 0; i < CAJA_IDS.length; i++) {
      ;(function (id) {
        var sistema = accountBalance(id)
        if (cierreCounted[id] == null) cierreCounted[id] = sistema
        var card = el('div', 'count-card')
        card.appendChild(el('div', 'count-card__title', CAJA_LABELS[id] || id))
        var meta = el('div', 'count-card__meta', '')
        function paintMeta() {
          var contado = Number(cierreCounted[id]) || 0
          var diff = contado - sistema
          meta.textContent =
            'Sistema ' +
            Lela.money(sistema) +
            ' · Diff ' +
            (diff >= 0 ? '+' : '') +
            Lela.money(diff)
          paintCajaTotal()
        }
        paintMeta()
        card.appendChild(meta)
        var inp = document.createElement('input')
        inp.type = 'number'
        inp.className = 'field__input'
        inp.value = String(cierreCounted[id])
        inp.oninput = function () {
          cierreCounted[id] = Number(inp.value) || 0
          paintMeta()
        }
        card.appendChild(field('Contado', inp))
        host.appendChild(card)
      })(CAJA_IDS[i])
    }
    var totalCard = el('div', 'count-card count-card--total')
    totalCard.appendChild(el('div', 'count-card__title', 'Total'))
    paintCajaTotal()
    totalCard.appendChild(totalMeta)
    host.appendChild(totalCard)
    host.appendChild(
      el('p', 'hint', 'Los gastos se registran en Gastos (foto o manual).')
    )
  }

  function afterExpenseSaved(main, accountId, amount) {
    ensureCierreState()
    if (cierreCounted[accountId] != null) {
      cierreCounted[accountId] = Math.max(
        0,
        (Number(cierreCounted[accountId]) || 0) - amount
      )
    }
    cierreExpenses = null
    Lela.closeDrawer()
    Lela.toast('Gasto registrado', 'ok')
    if (main && Lela.screens) {
      if (location.hash === '#/gastos' && Lela.screens.gastos) {
        Lela.screens.gastos(main)
      } else if (Lela.screens.cierre) {
        cierreSection = 'gastos'
        Lela.screens.cierre(main)
      }
    }
  }

  /**
   * Drawer de gasto: foto de factura (rellena campos si hay visión) o manual.
   * opts.preferPhoto = true abre el picker al instante.
   */
  function openExpenseDrawer(main, opts) {
    opts = opts || {}
    var photoPath = null
    var desc = document.createElement('input')
    desc.type = 'text'
    desc.className = 'field__input'
    desc.placeholder = 'Ej. Factura proveedor, gasolina…'
    var amt = document.createElement('input')
    amt.type = 'number'
    amt.className = 'field__input'
    amt.value = ''
    amt.placeholder = '0'
    var acc = document.createElement('select')
    acc.className = 'field__input'
    var ai
    for (ai = 0; ai < CAJA_IDS.length; ai++) {
      var o = document.createElement('option')
      o.value = CAJA_IDS[ai]
      o.textContent = CAJA_LABELS[CAJA_IDS[ai]]
      acc.appendChild(o)
    }
    var cat = document.createElement('select')
    cat.className = 'field__input'
    var cats = [
      { id: 'factura', label: 'Factura' },
      { id: 'gasto', label: 'Gasto' },
      { id: 'compra', label: 'Compra' },
      { id: 'otro', label: 'Otro' },
    ]
    var ci
    for (ci = 0; ci < cats.length; ci++) {
      var co = document.createElement('option')
      co.value = cats[ci].id
      co.textContent = cats[ci].label
      cat.appendChild(co)
    }

    Lela.openDrawer(
      'Registrar gasto',
      '',
      '<button type="button" id="exp-save" class="btn btn--primary btn--block">Guardar gasto</button>'
    )
    var db = Lela.$('drawer-body')
    db.innerHTML = ''

    var status = el('p', 'hint', 'Podés cargar la factura con foto o llenar a mano.')
    status.id = 'exp-status'

    var preview = el('div', 'photo-prev')
    preview.id = 'exp-photo-prev'
    preview.style.display = 'none'

    var btnFoto = el('button', 'btn btn--secondary btn--block', 'Foto de factura')
    btnFoto.type = 'button'
    btnFoto.id = 'exp-photo-btn'

    db.appendChild(status)
    db.appendChild(preview)
    db.appendChild(btnFoto)
    db.appendChild(field('Categoría', cat))
    db.appendChild(field('Descripción', desc))
    db.appendChild(field('Monto', amt))
    db.appendChild(field('Cuenta que paga', acc))

    function setPhotoPreview(path) {
      photoPath = path || null
      if (path) {
        preview.style.display = 'block'
        preview.style.backgroundImage = 'url("' + String(path).replace(/"/g, '') + '")'
      } else {
        preview.style.display = 'none'
        preview.style.backgroundImage = ''
      }
    }

    function applyParsed(expense) {
      if (!expense) return
      if (expense.description) desc.value = expense.description
      if (expense.amount > 0) amt.value = String(expense.amount)
      if (expense.category) {
        var optsEl = cat.options
        var oi
        for (oi = 0; oi < optsEl.length; oi++) {
          if (optsEl[oi].value === expense.category) {
            cat.value = expense.category
            break
          }
        }
      }
    }

    function captureFoto() {
      var input = Lela.$('file-pick')
      if (!input) {
        Lela.toast('Cámara no disponible', 'err')
        return
      }
      status.textContent = 'Elegí o tomá la foto…'
      input.onchange = function () {
        var file = input.files && input.files[0]
        input.value = ''
        input.onchange = null
        if (!file) {
          status.textContent = 'Podés cargar la factura con foto o llenar a mano.'
          return
        }
        status.textContent = 'Subiendo foto…'
        btnFoto.disabled = true
        Lela.fileToJpegDataUrl(file, 1280, 0.82, function (dataUrl) {
          if (!dataUrl) {
            btnFoto.disabled = false
            status.textContent = 'No se pudo leer la foto. Probá de nuevo o llená a mano.'
            Lela.toast('No se pudo leer la foto', 'err')
            return
          }
          Lela.uploadDataUrl(dataUrl, 'expense', function (res) {
            if (!res || !res.ok || !res.path) {
              btnFoto.disabled = false
              status.textContent = 'Error al subir. Podés llenar a mano.'
              Lela.toast((res && res.error) || 'Error al subir foto', 'err')
              return
            }
            setPhotoPreview(res.path)
            status.textContent = 'Leyendo factura…'
            Lela.post('/expenses/parse-photo', { dataUrl: dataUrl }, function (parsed) {
              btnFoto.disabled = false
              if (parsed && parsed.ok && parsed.expense) {
                applyParsed(parsed.expense)
                status.textContent =
                  'Foto lista. Revisá monto y descripción antes de guardar.'
                Lela.toast('Datos leídos de la foto', 'ok')
              } else {
                status.textContent =
                  'Foto guardada. Completá monto y descripción a mano.'
                if (parsed && parsed.error === 'vision_not_configured') {
                  /* sin API de visión: flujo manual con foto adjunta */
                } else if (parsed && parsed.error) {
                  Lela.toast('No se pudo leer la factura; llená a mano', 'err')
                }
              }
            })
          })
        })
      }
      input.click()
    }

    btnFoto.onclick = function () {
      captureFoto()
    }

    Lela.$('exp-save').onclick = function () {
      var description = (desc.value || '').replace(/^\s+|\s+$/g, '')
      var amount = Number(amt.value)
      if (!description) {
        Lela.toast('Escribí la descripción', 'err')
        return
      }
      if (!(amount > 0)) {
        Lela.toast('Monto inválido', 'err')
        return
      }
      var saveBtn = Lela.$('exp-save')
      if (saveBtn) saveBtn.disabled = true
      Lela.post(
        '/expenses',
        {
          description: description,
          amount: amount,
          accountId: acc.value,
          category: cat.value,
          photoPath: photoPath || undefined,
        },
        function (res) {
          if (saveBtn) saveBtn.disabled = false
          if (!res || !res.ok) {
            Lela.toast((res && res.error) || 'No se pudo guardar', 'err')
            return
          }
          afterExpenseSaved(main, acc.value, amount)
        }
      )
    }

    if (opts.preferPhoto) {
      setTimeout(function () {
        captureFoto()
      }, 200)
    }
  }

  Lela.openExpenseDrawer = openExpenseDrawer

  function paintExpenseList(list, totalEl, items) {
    list.innerHTML = ''
    if (totalEl) totalEl.textContent = ''
    if (!items || !items.length) {
      list.appendChild(
        el('div', 'row empty', 'Sin gastos aún. Usá Foto de factura o Manual.')
      )
      if (totalEl) totalEl.textContent = 'Total gastos ₡0'
      return
    }
    var total = 0
    var i
    for (i = 0; i < items.length; i++) {
      ;(function (e) {
        total += Number(e.amount) || 0
        var row = el('div', 'row row--line')
        if (e.photoPath) {
          var thumb = el('div', 'row__thumb')
          thumb.style.backgroundImage =
            'url("' + String(e.photoPath).replace(/"/g, '') + '")'
          row.appendChild(thumb)
        }
        var body = el('div', 'row__body')
        body.appendChild(el('div', 'row__name', e.description || '—'))
        body.appendChild(
          el(
            'div',
            'row__meta',
            (e.category ? e.category + ' · ' : '') +
              (CAJA_LABELS[e.accountId] || e.accountId || '') +
              (e.createdAt
                ? ' · ' + String(e.createdAt).slice(0, 16).replace('T', ' ')
                : '')
          )
        )
        row.appendChild(body)
        row.appendChild(el('div', 'row__right', Lela.money(e.amount)))
        list.appendChild(row)
      })(items[i])
    }
    if (totalEl) totalEl.textContent = 'Total gastos ' + Lela.money(total)
  }

  function loadShiftExpenses(cb) {
    var open = snap().openShift
    if (cierreExpenses) {
      cb(cierreExpenses)
      return
    }
    var path = '/expenses'
    if (open && open.openedAt) {
      path += '?since=' + encodeURIComponent(open.openedAt)
    }
    Lela.get(path, function (data) {
      cierreExpenses = (data && data.items) || []
      cb(cierreExpenses)
    })
  }

  function renderGastosHost(main, host) {
    var actions = el('div', 'gastos-actions')
    var btnFoto = el('button', 'btn btn--primary', 'Foto de factura')
    btnFoto.type = 'button'
    btnFoto.onclick = function () {
      openExpenseDrawer(main, { preferPhoto: true })
    }
    var btnManual = el('button', 'btn btn--secondary', 'Manual')
    btnManual.type = 'button'
    btnManual.onclick = function () {
      openExpenseDrawer(main, {})
    }
    actions.appendChild(btnFoto)
    actions.appendChild(btnManual)
    host.appendChild(actions)
    host.appendChild(
      el(
        'p',
        'hint',
        'La foto intenta llenar monto y descripción. Siempre podés corregir antes de guardar.'
      )
    )

    var list = el('div', 'list')
    list.appendChild(el('div', 'row empty', 'Cargando…'))
    host.appendChild(list)
    var totalEl = el('p', 'total', '')
    host.appendChild(totalEl)
    loadShiftExpenses(function (items) {
      paintExpenseList(list, totalEl, items)
    })
  }

  function renderMovimientos(main, host) {
    renderGastosHost(main, host)
  }

  Lela.screens.gastos = function (main) {
    main.innerHTML = ''
    var head = el('header', 'module-head module-head--ops')
    var copy = el('div', 'module-head__copy')
    copy.appendChild(el('p', 'module-head__kicker', 'Egresos del turno'))
    copy.appendChild(el('h1', 'module-head__title', 'Gastos'))
    copy.appendChild(
      el(
        'p',
        'module-head__lede',
        'Subí la foto de una factura o registrá el gasto a mano. Queda en el Cierre.'
      )
    )
    head.appendChild(copy)
    main.appendChild(head)

    var open = snap().openShift
    if (!open || !open.id) {
      main.appendChild(
        el(
          'p',
          'empty',
          'Abrí un turno en Cierre para registrar gastos del día.'
        )
      )
      var go = el('button', 'btn btn--primary btn--block', 'Ir a Cierre')
      go.type = 'button'
      go.onclick = function () {
        Lela.state.go('#/cierre')
      }
      main.appendChild(go)
      return
    }

    var host = el('div', 'cierre-host')
    main.appendChild(host)
    renderGastosHost(main, host)
  }

  function renderConteo(main, host) {
    ensureCierreState()
    var products = activeProducts()
    if (!products.length) {
      host.appendChild(el('p', 'empty', 'Sin productos.'))
      return
    }
    var i
    for (i = 0; i < products.length; i++) {
      ;(function (p) {
        var sistema = stockOf(p)
        if (cierreInventory[p.id] == null) cierreInventory[p.id] = sistema
        var card = el('div', 'count-card')
        card.appendChild(el('div', 'count-card__title', p.name))
        card.appendChild(el('div', 'count-card__meta', 'Sistema ' + sistema))
        var inp = document.createElement('input')
        inp.type = 'number'
        inp.className = 'field__input'
        inp.inputMode = 'numeric'
        inp.value = String(cierreInventory[p.id])
        inp.oninput = function () {
          cierreInventory[p.id] = Number(inp.value) || 0
        }
        card.appendChild(field('Contado', inp))
        host.appendChild(card)
      })(products[i])
    }
  }

  function renderCerrar(main, host) {
    ensureCierreState()
    var open = snap().openShift
    var products = activeProducts()

    var cajaDiffs = []
    var i
    for (i = 0; i < CAJA_IDS.length; i++) {
      var id = CAJA_IDS[i]
      var sistema = accountBalance(id)
      var contado = Number(cierreCounted[id]) || 0
      var diff = contado - sistema
      if (Math.abs(diff) >= 0.01) {
        cajaDiffs.push({
          name: CAJA_LABELS[id],
          sistema: sistema,
          contado: contado,
          diff: diff,
        })
      }
    }

    var invDiffs = []
    var j
    for (j = 0; j < products.length; j++) {
      var p = products[j]
      var sys = stockOf(p)
      var cnt = cierreInventory[p.id] != null ? Number(cierreInventory[p.id]) : sys
      var d = cnt - sys
      if (d !== 0) {
        invDiffs.push({ name: p.name, sistema: sys, contado: cnt, diff: d })
      }
    }

    var sum = el('div', 'panel')
    sum.appendChild(el('h2', 'h2', 'Diferencias de caja'))
    if (!cajaDiffs.length) {
      sum.appendChild(el('p', 'empty', 'Sin diferencias de caja.'))
    } else {
      var cl = el('div', 'list')
      var ci
      for (ci = 0; ci < cajaDiffs.length; ci++) {
        var c = cajaDiffs[ci]
        cl.appendChild(
          el(
            'div',
            'row',
            c.name +
              ': sistema ' +
              Lela.money(c.sistema) +
              ' · contado ' +
              Lela.money(c.contado) +
              ' · diff ' +
              Lela.money(c.diff)
          )
        )
      }
      sum.appendChild(cl)
    }
    host.appendChild(sum)

    var invSum = el('div', 'panel')
    invSum.appendChild(el('h2', 'h2', 'Diferencias de inventario'))
    if (!invDiffs.length) {
      invSum.appendChild(el('p', 'empty', 'Sin diferencias de inventario.'))
    } else {
      var il = el('div', 'list')
      var ii
      for (ii = 0; ii < invDiffs.length; ii++) {
        var r = invDiffs[ii]
        il.appendChild(
          el(
            'div',
            'row',
            r.name +
              ': sistema ' +
              r.sistema +
              ' · contado ' +
              r.contado +
              ' · diff ' +
              r.diff
          )
        )
      }
      invSum.appendChild(il)
    }
    host.appendChild(invSum)

    var movSum = el('div', 'panel')
    movSum.appendChild(el('h2', 'h2', 'Gastos del turno'))
    function paintMovClose(items) {
      movSum.innerHTML = ''
      movSum.appendChild(el('h2', 'h2', 'Gastos del turno'))
      if (!items || !items.length) {
        movSum.appendChild(el('p', 'empty', 'Sin gastos.'))
        return
      }
      var totalMov = 0
      var ml = el('div', 'list')
      var mi
      for (mi = 0; mi < items.length; mi++) {
        var e = items[mi]
        totalMov += Number(e.amount) || 0
        var row = el('div', 'row row--line')
        if (e.photoPath) {
          var thumb = el('div', 'row__thumb')
          thumb.style.backgroundImage =
            'url("' + String(e.photoPath).replace(/"/g, '') + '")'
          row.appendChild(thumb)
        }
        var body = el('div', 'row__body')
        body.appendChild(el('div', 'row__name', e.description || '—'))
        body.appendChild(
          el(
            'div',
            'row__meta',
            (e.category ? e.category + ' · ' : '') +
              (CAJA_LABELS[e.accountId] || '')
          )
        )
        row.appendChild(body)
        row.appendChild(el('div', 'row__right', Lela.money(e.amount)))
        ml.appendChild(row)
      }
      movSum.appendChild(ml)
      movSum.appendChild(el('p', 'total', 'Total gastos ' + Lela.money(totalMov)))
    }
    host.appendChild(movSum)
    if (cierreExpenses) {
      paintMovClose(cierreExpenses)
    } else {
      var path = '/expenses'
      if (open && open.openedAt) {
        path += '?since=' + encodeURIComponent(open.openedAt)
      }
      Lela.get(path, function (data) {
        cierreExpenses = (data && data.items) || []
        paintMovClose(cierreExpenses)
      })
    }

    var closeBtn = el('button', 'btn btn--primary btn--block', 'Confirmar cierre')
    closeBtn.type = 'button'
    closeBtn.onclick = function () {
      Lela.confirmSoft(
        {
          title: '¿Cerrar turno?',
          body: 'Se guardarán conteos de caja e inventario.',
          confirmLabel: 'Cerrar',
          danger: true,
        },
        function () {
          var countedAccounts = {}
          var ai
          for (ai = 0; ai < CAJA_IDS.length; ai++) {
            countedAccounts[CAJA_IDS[ai]] = Number(cierreCounted[CAJA_IDS[ai]]) || 0
          }
          var countedInventory = {}
          var pi
          for (pi = 0; pi < products.length; pi++) {
            var pid = products[pi].id
            countedInventory[pid] =
              cierreInventory[pid] != null
                ? Number(cierreInventory[pid]) || 0
                : stockOf(products[pi])
          }
          closeBtn.disabled = true
          Lela.post(
            '/shifts/' + open.id + '/close',
            {
              countedCash: countedAccounts['acc-efectivo'],
              countedAccounts: countedAccounts,
              countedInventory: countedInventory,
              notes: '',
            },
            function (res) {
              closeBtn.disabled = false
              if (!res || !res.ok) {
                Lela.toast((res && res.error) || 'No se pudo cerrar', 'err')
                return
              }
              Lela.toast(
                'Cierre guardado. Diferencias: ' + (res.differences != null ? res.differences : 0),
                'ok'
              )
              cierreCounted = null
              cierreInventory = null
              cierreExpenses = null
              rerender(Lela.screens.cierre, main)
            }
          )
        }
      )
    }
    host.appendChild(closeBtn)
  }

  Lela.screens.cierre = function (main) {
    main.innerHTML = ''
    var open = snap().openShift

    var head = el('header', 'module-head module-head--ops')
    var copy = el('div', 'module-head__copy')
    copy.appendChild(el('p', 'module-head__kicker', 'Turno'))
    copy.appendChild(el('h1', 'module-head__title', 'Cierre'))
    copy.appendChild(
      el(
        'p',
        'module-head__lede',
        'Caja, saldos de inventario, gastos y cierre del turno.'
      )
    )
    head.appendChild(copy)
    main.appendChild(head)

    if (!open || !open.id) {
      renderNoShift(main)
      return
    }

    ensureCierreState()

    if (cierreSection === 'movimientos') cierreSection = 'gastos'
    var sections = [
      { id: 'caja', label: 'Caja' },
      { id: 'conteo', label: 'Saldos de inventario' },
      { id: 'gastos', label: 'Gastos' },
      { id: 'cerrar', label: 'Cerrar' },
    ]
    var tabs = el('nav', 'cierre-tabs')
    tabs.setAttribute('aria-label', 'Apartado de cierre')
    var si
    for (si = 0; si < sections.length; si++) {
      ;(function (sec) {
        var b = document.createElement('button')
        b.type = 'button'
        b.textContent = sec.label
        b.className = cierreSection === sec.id ? 'is-on' : ''
        b.onclick = function () {
          cierreSection = sec.id
          if (cierreSection === 'gastos') cierreExpenses = null
          Lela.screens.cierre(main)
        }
        tabs.appendChild(b)
      })(sections[si])
    }
    main.appendChild(tabs)

    if (cierreSection === 'caja' || cierreSection === 'conteo') {
      var resetBar = el('div', 'cierre-reset')
      var resetBtn = el(
        'button',
        'btn btn--ghost btn--block',
        'Reiniciar conteo'
      )
      resetBtn.type = 'button'
      resetBtn.onclick = function () {
        resetCierreConteo(main)
      }
      resetBar.appendChild(resetBtn)
      resetBar.appendChild(
        el(
          'p',
          'hint',
          'Borra lo apuntado en caja e inventario y vuelve a los valores del sistema.'
        )
      )
      main.appendChild(resetBar)
    }

    var host = el('div', 'cierre-host')
    main.appendChild(host)

    if (cierreSection === 'caja') renderCaja(main, host)
    else if (cierreSection === 'conteo') renderConteo(main, host)
    else if (cierreSection === 'gastos') renderGastosHost(main, host)
    else renderCerrar(main, host)
  }
})(window)
