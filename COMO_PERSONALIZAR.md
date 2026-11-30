# Cómo personalizar AgendaPro Local (≈5 minutos por cliente)

## 1. Duplica el proyecto
Haz un *fork* o copia el repositorio con el nombre del cliente (ej. `barberia-juan`).

## 2. Edita `config-negocio.js`
Es el único archivo que cambia. Checklist:

| Campo | Qué poner |
|---|---|
| `id` | Identificador único, minúsculas y sin espacios (separa los datos guardados) |
| `nombre`, `giro`, `eslogan` | Identidad del negocio |
| `monograma` / `logoUrl` | 1–3 letras, o ruta a un logo (`icons/logo.png`) |
| `tema.modo/primario/acento` | `"claro"` u `"oscuro"` y colores HEX (`#rrggbb`) |
| `whatsapp` | Número receptor con país, solo dígitos. México: `52` + 10 dígitos |
| `direccion`, `mapsUrl`, `instagram` | Datos de contacto |
| `diasLaborales` | `0`=Dom … `6`=Sáb |
| `horario` | `inicio`, `fin`, `descanso` (o `null`); `horarioPorDia` para días con horario distinto |
| `diasFestivos` | Fechas cerradas `"AAAA-MM-DD"` |
| `duracionBloque` | Minutos entre horarios (15, 30, 60) |
| `anticipacionMinutos`, `diasMaximosAdelante` | Antelación mínima y ventana de reserva |
| `pin` | PIN inicial del panel (4–8 dígitos). El dueño puede cambiarlo desde el panel |
| `servicios` | `id`, `nombre`, `duracion` (min), `precio` (MXN), `descripcion` |
| `modoDemo` | **`false`** al entregar (quita datos de ejemplo y el aviso) |

> Los servicios se guardan como "foto" en cada cita: cambiar precios después no altera el historial.

## 3. Ajustes de PWA (opcional)
- `manifest.json`: cambia `name`, `short_name` y colores (`theme_color`, `background_color`).
- `icons/`: reemplaza `icon.svg` y los PNG (192, 512 y maskable 512) con el logo del cliente.
- `index.html`: el `<meta name="theme-color">` se ajusta solo según el modo del tema.
- `sw.js`: sube `CACHE_VERSION` (`agendapro-v2`…) en cada actualización publicada.

## 4. Publicar en GitHub Pages
1. Sube el proyecto a GitHub.
2. **Settings → Pages → Build and deployment**: *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
3. En 1–2 minutos queda en `https://USUARIO.github.io/REPO/`.
4. Comparte ese enlace en Instagram, Facebook y WhatsApp. Las rutas son relativas, así que funciona dentro de subcarpetas.

## 5. Entrega al dueño
1. Abre el enlace en su celular → **Panel** → PIN → *Cambiar PIN*.
2. Instalar: en Android botón **📲 Instalar como app** (o menú ⋮ → Instalar); en iPhone, Compartir → *Agregar a pantalla de inicio*.
3. Explícale el flujo: llega la solicitud por WhatsApp → **📥 Pegar de WhatsApp** la registra → cambia el estado a Confirmada → el sistema ofrece recordatorio con un clic.
4. Enséñale a **exportar respaldo** semanalmente.

## 6. Guion comercial breve
- **Problema:** citas por mensajes sueltos, empalmes y clientes que olvidan su hora.
- **Solución:** enlace de reserva en 4 pasos para la bio de Instagram, confirmación por WhatsApp, panel con agenda del día e ingresos estimados y recordatorios con un clic.
- **Sin mensualidades de plataforma:** hosting gratuito en GitHub Pages; instalación y personalización en menos de una hora.
- **Honestidad técnica:** los datos viven en el dispositivo (sin servidor); ofrece como mejora de pago un backend con disponibilidad compartida en tiempo real.

## Pruebas rápidas antes de entregar
```bash
node tests/agenda.test.js
```
Y prueba en el celular: reservar una cita de punta a punta, verificar el mensaje de WhatsApp, entrar al panel, cambiar estado y exportar respaldo.
