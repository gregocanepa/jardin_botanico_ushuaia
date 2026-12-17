export const OFFLINE_PAGE_STATUS = 503

export function offlinePageHtml() {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sin conexión · Offline</title>
<style>
  :root { --bg: #F5EDE0; --text: #2C1A0E; --primary: #854F0B; --muted: #8A7060; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: var(--bg);
         color: var(--text); line-height: 1.6; min-height: 100dvh; display: flex; align-items: center; }
  main { max-width: 480px; margin: 0 auto; padding: 2rem 1.5rem; }
  h1 { font-size: 1.5rem; margin-bottom: .75rem; }
  p { margin-bottom: 1rem; }
  .en { color: var(--muted); border-top: 1px solid #E8DECE; padding-top: 1.25rem; margin-top: 1.5rem; }
  .en h1 { font-size: 1.2rem; }
  a { display: inline-block; background: var(--primary); color: #fff; text-decoration: none;
      padding: .75rem 1.5rem; border-radius: 12px; font-weight: 600; }
</style>
</head>
<body>
<main>
  <section lang="es">
    <h1>Sin conexión</h1>
    <p>El recorrido todavía no está guardado en este teléfono y acá no hay señal.</p>
    <p>Volvé a la <strong>entrada del jardín</strong>, conectate al <strong>Wi-Fi</strong> y abrí este código QR de nuevo.
       Esperá a que el aviso diga que el recorrido está listo: después funciona sin internet.</p>
    <a href="">Reintentar</a>
  </section>
  <section lang="en" class="en">
    <h1>No connection</h1>
    <p>The tour isn't saved on this phone yet and there is no signal here.
       Go back to the <strong>garden entrance</strong>, connect to the <strong>Wi-Fi</strong> and scan this QR code again.
       Wait until the notice says the tour is ready: then it works without internet.</p>
  </section>
</main>
</body>
</html>`
}
