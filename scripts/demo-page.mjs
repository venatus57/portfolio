// Ouvre une démo seule dans un navigateur sans fenêtre, pour la vérifier et la
// prendre en photo. Le serveur local doit tourner (npm run dev, port 5180).
//
//   import { openDemo } from '../../scripts/demo-page.mjs'
//   const { page, root, close } = await openDemo('vetements')
//   await root.screenshot({ path: '.scratch/vetements/accueil.png' })
//   await close()
import { chromium } from 'playwright'

export const BASE = process.env.PORTFOLIO_URL ?? 'http://localhost:5180'

const GL_ARGS = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader']

export async function openPage(path, { viewport, reducedMotion, deviceScaleFactor = 1 } = {}) {
  const browser = await chromium.launch({ args: GL_ARGS })
  const context = await browser.newContext({
    viewport: viewport ?? { width: 1280, height: 900 },
    deviceScaleFactor,
    reducedMotion,
    locale: 'fr-FR',
  })
  const page = await context.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('requestfailed', (r) => errors.push(`Requête échouée : ${r.url()}`))
  await page.goto(BASE + path)
  return {
    browser,
    page,
    errors,
    async close() {
      console.log(errors.length ? 'ERREURS CONSOLE :\n' + errors.join('\n') : 'Aucune erreur console.')
      await browser.close()
    },
  }
}

export async function openDemo(id, { compact = false, ...options } = {}) {
  const session = await openPage(`/dev.html?demo=${id}${compact ? '&compact=1' : ''}`, options)
  await session.page.waitForSelector('[data-demo-ready]', { timeout: 30_000, state: 'attached' })
  return { ...session, root: session.page.locator('[data-demo-root]') }
}
