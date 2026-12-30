# Panadería Lela

Sistema de gestión local para panadería: facturación, inventario, producción, caja, turnos, compras y administración.

## Demo en la nube (GitHub Pages)

UI estática con Actions → Pages:

**https://rangulo160503.github.io/Lela/**

> La demo en Pages es el frontend. Datos reales (API + SQLite) requieren el modo portable local en LAN.

## Arranque en la PC de la panadería

**Primera vez / reinstalar:** en [github.com/Rangulo160503/Lela](https://github.com/Rangulo160503/Lela) usar **Code → Download ZIP**, extraer y tocar **`Inicio.bat`** (único botón de la carpeta). Ese botón actualiza el icono **Panadería Lela** del Escritorio y corre el ciclo. No borra `%LOCALAPPDATA%\PanaderiaLela\data`. El ZIP de GitHub trae el código publicado; `Inicio.bat` instala Git/Node/npm la primera vez.

**Personal de panadería (cero técnico):** encienden la PC o tocan el icono **Panadería Lela**. Ese icono es el inicio y el fin: abre el ciclo; cerrar la ventana apaga la caja.

| Qué ven ellos | Qué hace por detrás |
|---------|----------|
| `Inicio.bat` (solo al instalar o reinstalar el ZIP) | Cierra procesos colgados, recrea el icono del Escritorio y arranca el ciclo |
| Icono **Panadería Lela** (Escritorio e Inicio de Windows) | Arranca el ciclo en una ventana visible y abre la caja. Si GitHub falla, igual abre el sistema local |
| Cerrar la ventana | Fin del ciclo |
| Encender la PC | El ciclo de arranque, solo |

La vía de instalación es **Download ZIP** de GitHub, no un ZIP armado a mano.

Usuarios: `admin` / `1234` · `empleado` / `0000` · Ver `LEEME.txt`.

> El link `*.trycloudflare.com` **cambia** al reiniciar el túnel. Dominio fijo = Named Tunnel (después).

### Escritorio (marca propia)

Misma UI/API en ventana nativa **Panadería Lela** (icono espiga; barra de tareas / Administrador de tareas no muestran “Electron”). El icono del Escritorio corre el ciclo y abre esa ventana. Cerrar la ventana termina el ciclo.

```powershell
npm.cmd run desktop:brand
npm.cmd run desktop:shortcut
npm.cmd run desktop
```

El personal solo usa el acceso **Panadería Lela** del Escritorio.
## Desarrollo

```powershell
npm.cmd install
npm.cmd run dev
```

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run start
npm.cmd run desktop
npm.cmd run pack:portable
```

## Datos

- SQLite durable (no se borra con git pull / ZIP): `%LOCALAPPDATA%\PanaderiaLela\data\panaderia-lela.sqlite`
- Catálogo en git: `data/bundled/panaderia-lela.sqlite` — el icono **Panadería Lela** lo restaura si la PC tiene menos productos y **fusiona promos faltantes** (p. ej. Promo bonetes) sin pisar ventas
- Productos clave (manitas, bonetes) se reactivan si vinieran inactivos
- Si existe `data/` junto al programa con una BD más completa, se migra sola a AppData
- Respaldos: `...\data\backups\` · seguridad ante update: `%LOCALAPPDATA%\PanaderiaLela\safety\`
- Override: variable `LELA_DATA_DIR`

## Datos para análisis (mismo repo, público)

La panadería solo usa el icono **Panadería Lela** (o enciende la PC). Aquí el análisis se trae con `scripts/traer-datos.ps1`. Foto en `data/satelite/`. Tarea 21:00 queda programada sola.

La caja sigue en `%LOCALAPPDATA%\PanaderiaLela\data`. El snapshot no restaura esa BD.

Si la caja ya está abierta, el icono solo sube la foto y no reinicia. Si está cerrada, primero baja la actualización (repo público, sin login) y después sube. **No** aparece ventana de GitHub. La clave de escritura vive solo en esa PC: `Documentos\token.txt`, copiada a `%LOCALAPPDATA%\PanaderiaLela\github-push.txt`. Nunca se sube al repo. Si falta la clave, la caja igual sigue y el envío se omite.

## Arquitectura

API → Abstracciones → Flujo → Reglas / DA / Servicios · Frontend principal: **`lite/`** · React opcional: `/react`

## Identidad visual

Paleta artesanal (crema, café, terracota). Tipografías autoalojadas: **Fraunces** (titulares) + **Manrope** (UI). Marca: espiga en silueta plana (un color). Fotos en `public/images/` y `lite/images/`.

### UI 2026-11-17 (rediseño integral + ops)

- Tokens/primitivas en `src/index.css` + `src/styles/base.css` (`module-head`, `ds-toolbar`, `ds-table`, `ds-drawer`, botones, modales opacos)
- **Baseline UI: iPad** (lite ES5). POS lite: modal flotante + **Paga con**; facturar por **cuadritos de familia** → productos; productos **por peso** (gramos, ₡/kg); Merma/Producción reusan shell `pos-overlay`; promos en venta (sin menú Combos); Catálogo con “Al vender, rebajar de” + familia; Cierre con **Total** Contado/Sistema
- POS React: overlay a pantalla completa; dual-pane catálogo \| carrito/cobro (desktop); pasos en móvil
- Empleado: Facturación · Inventario · **Cierre** (mismo flujo)
- Admin: + **Dashboard** · **Configuración**
- **Cierre** (`/admin`): dropdown **Caja · Conteo · Movimientos · Cerrar** (Cerrar = factura/resumen)
- **Dashboard** (`/admin/dashboard`): escoger turno → resumen (actividad, caja, movimientos, **conteo** del turno)
- **Configuración**: Catálogo, Combos, maestros, aprobaciones, usuarios, impresora, respaldos
- Sin área Trabajo; sin tab **Inicio**: post-login → `/facturacion` o `/admin`
- Catálogo / Inventario: crear, **editar** y **eliminar** (suave, `active=0`) productos; POST `/admin/products` (cualquier sesión autenticada)
- **Fotos** en productos, materia prima y combos: preview clickeable (vacío = subir; con foto = capa Cambiar/Quitar) → `POST /api/uploads`
- **Configuración → Fotos**: banco reutilizable; en el formulario, link «Elegir de fotos guardadas»
- Inventario: filas con miniatura; tocá para editar nombre, precio, stock y foto
- Combos, materia prima y proveedores: editar / eliminar desde el drawer de Configuración
- **Recetas**: lista en tarjetas (foto + producto, sin “v1”); ficha ancha con costo/u sticky, harina + rendimiento juntos, ingredientes y foto/notas plegables. Se guarda por 1 kg de harina.
- Avisos: toasts crema/terracota (`SoftToast`) y confirmaciones suaves (`SoftConfirm`) — sin `window.confirm` ni banner rojo de sistema.
- Materia prima: **saco (kg) + precio del saco** → ₡/kg automático (`pack_size_kg`, `pack_price`, `avg_cost`). En recetas se puede ajustar el ₡/kg y vuelve a la materia.
- Layout adaptable: safe-areas; controles unificados (`--control-h` 3rem); radios bajos tipo retail
- Móvil: tab bar inferior (Facturar·Inventario·Cierre·Resumen·Config); header compacto; drawers full-screen; foto a ancho completo
- Capturas: `docs/screenshots/lela-*-redesign.png`

- **UI principal = React** (`npm run build:web` → `dist/`). Abrí `http://IP:3000/` — Facturación (Nueva venta), Inventario, Cierre, Dashboard, Config. Es la versión del criterio del cliente.
- **UI por defecto (`/`):** `lite/` — Facturar · Saldos de inventario · **Gastos** (foto de factura o manual) · Cierre. Abrir turno exige **monto de apertura**; admin puede editarlo con el turno abierto. iPad 4 / iOS 9. Auth por `?token=` en Safari viejo.
- **Vitrina clientes (`/menu`):** página pública (sin login) con productos activos — foto, nombre, precio — y datos de la panadería. API: `GET /api/public/menu`. Edición en vivo: Config → **Menú público** (`GET/POST /api/bakery-public`). Dominio propio: después.
- **React opcional:** `http://IP:3000/react`
- **iPad / iOS 9:** solo `http://IP-LAN:3000/` (archivo `ipad-url.txt`). El túnel `trycloudflare` **no abre** en iOS 9 (certificado). Celulares modernos sí pueden usar el túnel.

Fórmulas de venta/inventario intactas; sin dependencias nuevas.
