# AgendaPro Local

Aplicación web de **reservas de citas con confirmación por WhatsApp**, lista para venderse llave en mano a negocios locales (barberías, estéticas, uñas, consultorios, spas, autolavados, servicios técnicos).

HTML + CSS + JavaScript vanilla, sin dependencias ni build. Funciona en **GitHub Pages**, es **mobile-first** y se instala como **PWA**.

## Qué incluye

**Cliente (4 pasos):** servicios múltiples con total y duración → calendario con días/horarios bloqueados u ocupados → datos con validación → resumen y envío por WhatsApp (`wa.me`) con mensaje formateado, copiar comprobante, descargar `.txt` y añadir al calendario (`.ics`).

**Panel del Negocio** (pestaña "Panel", con PIN): citas de hoy/semana/próximas/historial, filtro por estado y cambio de estado con un clic, citas manuales, bloqueo de horarios o días, recordatorio por WhatsApp, métricas (citas e ingresos estimados), exportar/importar respaldo JSON, cambio de PIN e instalación como app.

**Modo demo:** `modoDemo: true` precarga citas de ejemplo (barbería). Pon `false` al entregar.

## Estructura

```
index.html            Página única
config-negocio.js     ÚNICO archivo a editar por cliente
css/styles.css
js/util.js            fechas, formato, DOM seguro
js/store.js           localStorage + validación + datos demo
js/agenda.js          motor de disponibilidad
js/mensajes.js        WhatsApp, comprobante, .ics, código de registro
js/booking.js         flujo del cliente
js/admin.js           panel del negocio
js/app.js             arranque, tema, rutas, PWA
manifest.json, sw.js, icons/
tests/agenda.test.js  pruebas de lógica: node tests/agenda.test.js
```

## Probar en local

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000>. (El Service Worker solo corre en `http(s)`, no con `file://`; la app funciona igual sin él.)

## Cómo funciona el almacenamiento (leer antes de vender)

Es una app **100 % estática: no hay servidor ni base de datos**. La agenda vive en el `localStorage` de **cada dispositivo**:

- La cita que hace un cliente se guarda **en el teléfono del cliente** (y bloquea ese horario ahí). **No aparece sola en el panel del dueño.**
- El canal que llega al dueño es **WhatsApp**. Para no capturar a mano, el mensaje incluye un *código de registro*; en el Panel → **📥 Pegar de WhatsApp** se pega el mensaje y la cita queda registrada y bloqueando horario.
- Por eso la disponibilidad que ve un cliente solo refleja lo que el dueño tenga en *su* dispositivo si ese cliente usa el mismo navegador. Para disponibilidad compartida en tiempo real hace falta un backend (p. ej. Firebase/Supabase/Google Sheets); la arquitectura modular (`store.js`) está pensada para sustituirlo.
- El **PIN** es solo un control de interfaz para evitar clics accidentales; cualquiera con acceso al código o a las herramientas del navegador puede verlo. No guardes datos sensibles.
- Haz **respaldos JSON** periódicos (los datos se pierden si se borra el navegador).

## Seguridad

Todo texto del usuario se inserta como nodo de texto (nunca `innerHTML`), los respaldos importados se validan campo por campo, y hay una Content-Security-Policy restrictiva.

## Personalizar y publicar

Ver [COMO_PERSONALIZAR.md](COMO_PERSONALIZAR.md).
