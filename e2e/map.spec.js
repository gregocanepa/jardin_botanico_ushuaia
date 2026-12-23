import { test, expect } from '@playwright/test'
import { byOrder } from './helpers.js'

const first = byOrder[0]
const pin = (page, station) => page.getByRole('button', { name: `Estación ${station.order}: ${station.name.es}` })
const mapContent = (page) => page.getByTestId('map-content')

async function openHomeReadyForGestures(page) {
  await page.goto('/')
  await expect(page.getByText('Descargando contenido para uso sin internet')).toBeHidden({ timeout: 30_000 })
}

test('the map image loads and shows a pin per station', async ({ page }) => {
  await page.goto('/')
  const image = page.getByRole('group', { name: 'Mapa del jardín' }).getByRole('img')
  await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
  for (const station of byOrder) await expect(pin(page, station)).toBeVisible()
})

test('pin → preview card → station page', async ({ page }) => {
  await page.goto('/')
  await pin(page, first).click()
  await expect(page.getByRole('complementary')).toContainText(first.shortDescription?.es ?? first.name.es)
  await page.getByRole('button', { name: /Ir a la estación/ }).click()
  await expect(page).toHaveURL(`/estacion/${first.slug}`)
})

test('zoom in, drag to pan, reset', async ({ page }) => {
  await openHomeReadyForGestures(page)
  await page.getByRole('button', { name: 'Acercar el mapa' }).click()
  await expect(mapContent(page)).toHaveAttribute('style', /scale\(1\.5\)/)
  const before = await mapContent(page).getAttribute('style')

  const box = await page.getByRole('group', { name: 'Mapa del jardín' }).boundingBox()
  await page.mouse.move(box.x + 60, box.y + 60)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, box.y + 100, { steps: 5 })
  await page.mouse.up()
  expect(await mapContent(page).getAttribute('style')).not.toBe(before)
  await expect(page.getByRole('complementary')).toHaveCount(0)

  await page.getByRole('button', { name: 'Ver el mapa completo' }).click()
  await expect(mapContent(page)).toHaveAttribute('style', /translate\(0px, 0px\) scale\(1\)/)
})

test('on a phone, tapping the centre of a pin that overlaps its neighbour selects that pin', async ({ page }) => {
  const placed = byOrder.filter((s) => s.map)
  const pairs = placed.flatMap((a, i) => placed.slice(i + 1).map((b) => [a, b]))
  const gap = ([a, b]) => Math.hypot(a.map.x - b.map.x, a.map.y - b.map.y)
  const closest = pairs.reduce((best, pair) => (gap(pair) < gap(best) ? pair : best))

  await openHomeReadyForGestures(page)
  for (const station of closest) {
    const box = await pin(page, station).boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await expect(pin(page, station)).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Cerrar' }).click()
  }
})
