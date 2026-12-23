# Jardín Botánico — App de Recorrido Autoguiado

PWA offline construida con React + Vite. Funciona sin conexión a internet una vez cacheada.

## Stack

- **React 18** + **React Router 6** — navegación entre estaciones
- **Vite** — bundler y dev server
- **vite-plugin-pwa** — genera el service worker y el manifest automáticamente
- **CSS Modules** — estilos locales por componente
- **JSON estático** — contenido de estaciones (reemplazable por CMS)

## Estructura del proyecto

```
src/
├── components/
│   ├── AudioPlayer.jsx       # Reproductor de audio con progreso
│   └── AudioPlayer.module.css
├── pages/
│   ├── Home.jsx              # Pantalla de inicio: listado de estaciones
│   ├── Home.module.css
│   ├── Station.jsx           # Página de estación individual (acceso por QR)
│   ├── Station.module.css
│   └── NotFound.jsx
├── hooks/
│   └── useStation.js         # Lógica de acceso a datos (JSON → CMS-ready)
├── data/
│   └── stations.json         # Contenido de todas las estaciones
├── assets/
│   ├── audio/                # Archivos .mp3 de narración por estación
│   └── images/               # Fotos de plantas por estación
├── App.jsx                   # Routing principal
├── main.jsx                  # Entry point
└── index.css                 # Variables globales y reset
```

## Comandos

```bash
npm install       # Instalar dependencias
npm run dev       # Dev server en localhost:5173
npm run validate:content  # Valida src/data/stations.json (también corre en build y en CI)
npm run build     # Build de producción (genera /dist)
npm run preview   # Preview del build local
```

## Agregar una estación nueva

1. Editá `src/data/stations.json` y agregá un objeto con la misma estructura que los existentes
2. Subí el audio a `public/audio/{slug}-es.mp4` (y `public/audio/{slug}-en.mp4` cuando exista la versión en inglés)
3. Subí las imágenes a `public/images/` (`{slug}-1.jpg`, `{slug}-2.jpg`…) y referencialas en el JSON como `/images/{slug}-1.jpg`
4. El QR de esa estación debe apuntar a `/estacion/{slug}`
5. Corré `npm run validate:content`: chequea el JSON contra `src/data/stations.schema.json` (campos obligatorios, español obligatorio e inglés opcional, slug URL-safe, `id`/`slug`/`order` sin repetir, mismas claves de `facts` en los dos idiomas cuando están los dos, audios e imágenes presentes en `public/`). Si falla, `npm run build` también falla

## Deploy en Cloudflare Pages

1. Subí el proyecto a GitHub
2. En Cloudflare Pages: conectá el repo, build command `npm run build`, output directory `dist`
3. Listo — la URL de prueba es `tu-proyecto.pages.dev`

Deploy manual (sin pasar por GitHub), con la configuración de `wrangler.toml`:

```bash
npm run build && npx wrangler pages deploy
```

## Modo offline

### Modelo de descarga: todo en la primera visita

En el jardín no hay señal, así que **todo el recorrido se descarga en la primera visita**,
sin botón "Descargar recorrido": build (HTML/JS/CSS), íconos, y **todos** los audios e
imágenes de `public/`, **en ambos idiomas**. El service worker (`src/sw.js`) lo precachea
y `OfflineBanner` muestra el progreso real; recién avisa "listo" cuando verifica que cada
archivo está en Cache Storage.

Se eligió precache total en lugar de un botón con consentimiento explícito porque un
visitante que no toca el botón en la entrada se queda sin contenido adentro del jardín, y
ahí ya no hay forma de arreglarlo. El costo es una descarga más grande, que se controla
con presupuestos que hacen **fallar el build**:

| Límite | Valor | Dónde |
|---|---|---|
| Por archivo | 5 MB | `MAX_PRECACHE_FILE_SIZE_MB` en `vite.config.js` |
| Total del recorrido | 50 MB | `MAX_PRECACHE_TOTAL_MB` en `vite.config.js` (`src/offline/precacheBudget.js`) |

### Tamaño total

`npm run build` imprime el total real: `precache  N entries (X KiB)`.

- **Hoy (contenido de ejemplo, 2 estaciones):** 10 archivos, **0,6 MB** (JS ~0,2 MB, 4 audios ~0,4 MB, sin fotos).
- **Estimación con contenido real**, por estación: 2 audios (es + en) de ~2,5 min en AAC
  mono 64 kbps ≈ 2,4 MB, + 2 fotos de ~250 KB ≈ 0,5 MB → **~3 MB por estación**.
  - 15 estaciones ≈ 45 MB (entra en el presupuesto)
  - 20 estaciones ≈ 58 MB (no entra: bajar el audio a 48 kbps → ~46 MB)
- **Tiempo de descarga** de 45 MB: ~40 s con 10 Mbps, ~3 min con 2 Mbps. Confirmar el ancho de
  banda del Wi-Fi de la entrada.

Si el contenido real no entra, en este orden: re-exportar audio (mono, menor bitrate),
redimensionar fotos (~1200 px, WebP), y recién después evaluar descargar solo el idioma
elegido (reduce el audio a la mitad) antes de subir el presupuesto.

### Para el visitante

- Abrir la app **una vez con Wi-Fi** en la entrada y esperar a que el aviso diga que está lista.
- Usar **el mismo navegador** para el QR de la entrada y los de las estaciones (la caché es por navegador).
- Si un teléfono **nunca** abrió la app y escanea un QR sin señal, el navegador muestra su propio error (no hay forma de evitarlo desde la app): el cartel de cada QR debería decir *"¿No carga? Abrilo primero en el Wi-Fi de la entrada"*. Si la app estaba instalada pero el navegador borró la caché, la app muestra ese mismo mensaje.
- Probar offline localmente: `npm run build && npm run preview`.
