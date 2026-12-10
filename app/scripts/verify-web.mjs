/**
 * Verificación técnica de la app web (no sustituye las pruebas del APK).
 *
 * Levanta un servidor estático sobre `dist/`, recorre la aplicación con
 * Chromium headless y comprueba los criterios que sí pueden probarse en el
 * navegador: entrada por código, avance, retroalimentación, reintento,
 * persistencia, reinicio, cambio de estudiante, accesibilidad básica y
 * ausencia de red en tiempo de ejecución.
 *
 * Uso:
 *   npm run verify:web
 *   CHROME_PATH=/ruta/a/chrome npm run verify:web
 *   node scripts/verify-web.mjs --capturas=/tmp/mis-capturas
 *
 * Las capturas de este script NO sirven como evidencia de la tesis: el
 * capítulo de pruebas exige capturas del APK instalado en un teléfono real.
 */

import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const here = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(here, '..')
const distRoot = path.join(projectRoot, 'dist')
const PORT = Number(process.env.VERIFY_PORT ?? 4180)
const BASE = `http://127.0.0.1:${PORT}/`

const capturasArg = process.argv.find((arg) => arg.startsWith('--capturas='))
const capturasDir = capturasArg ? capturasArg.split('=')[1] : null

const SESSION_STORAGE_KEY = 'CapacitorStorage.redsociales10.session.v2'

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' :: ' + detail : ''}`)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function mimeType(file) {
  const ext = path.extname(file).toLowerCase()
  return (
    {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.woff2': 'font/woff2',
    }[ext] ?? 'application/octet-stream'
  )
}

async function startServer() {
  try {
    await fs.access(path.join(distRoot, 'index.html'))
  } catch {
    console.error('No existe dist/index.html. Ejecuta primero: npm run build')
    process.exit(2)
  }

  const server = http.createServer(async (req, res) => {
    const url = decodeURIComponent((req.url ?? '/').split('?')[0])
    const relative = url === '/' ? 'index.html' : url.replace(/^\/+/, '')
    const file = path.resolve(distRoot, relative)

    // Evita salir de dist/ con rutas tipo ../../.
    if (!file.startsWith(distRoot + path.sep) && file !== path.join(distRoot, 'index.html')) {
      res.writeHead(403).end('403')
      return
    }

    try {
      const data = await fs.readFile(file)
      res.writeHead(200, { 'content-type': mimeType(file) })
      res.end(data)
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('404')
    }
  })

  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve))
  return server
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean)
  return candidates[0]
}

async function bodyText(page) {
  const text = await page.evaluate(() => document.body.innerText)
  return text.toLowerCase()
}
const has = (haystack, needle) => haystack.includes(needle.toLowerCase())

async function clickButton(page, needle) {
  const ok = await page.evaluate((target) => {
    const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
    const wanted = target.toLowerCase()
    const visible = [...document.querySelectorAll('button, ion-button')].filter((button) => {
      const rect = button.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    })
    const element =
      visible.find((button) => norm(button.textContent) === wanted) ??
      visible.find((button) => norm(button.textContent).includes(wanted))
    if (!element) return false
    element.click()
    return true
  }, needle)
  if (!ok) throw new Error(`No se encontró el botón: ${needle}`)
  await sleep(450)
}

async function clickAlertButton(page, text) {
  const handles = await page.$$('ion-alert button')
  for (const handle of handles) {
    const info = await handle.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return {
        label: el.textContent.replace(/\s+/g, ' ').trim().toLowerCase(),
        visible: rect.width > 0 && rect.height > 0,
      }
    })
    if (info.visible && info.label === text.toLowerCase()) {
      await handle.click()
      await sleep(700)
      return
    }
  }
  throw new Error(`No se encontró el botón de la alerta: ${text}`)
}

async function typeCode(page, text) {
  // Limpia el campo con el setter nativo para que React reciba el evento input,
  // y luego escribe como un usuario real.
  await page.$eval('#student-code', (element) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(element, '')
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.focus('#student-code')
  if (text) await page.type('#student-code', text)
  await sleep(150)
}

async function waitForHome(page) {
  await page.waitForFunction(
    () => document.querySelector('.page h1')?.textContent?.includes('Repaso de Estudios Sociales'),
    { timeout: 5000 },
  )
  await sleep(300)
}

async function main() {
  const executablePath = findBrowser()
  if (!executablePath) {
    console.error('No se encontró Chromium/Chrome. Define CHROME_PATH.')
    process.exit(2)
  }

  if (capturasDir) await fs.mkdir(capturasDir, { recursive: true })

  const server = await startServer()
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })

  const page = await browser.newPage()
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 1 })

  const consoleErrors = []
  const externalRequests = []
  const notFound = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`))
  page.on('request', (req) => {
    const url = req.url()
    if (!url.startsWith(BASE) && !url.startsWith('data:')) externalRequests.push(url)
  })
  page.on('response', (res) => {
    if (res.status() === 404) notFound.push(res.url())
  })

  const shot = async (name) => {
    if (capturasDir) await page.screenshot({ path: path.join(capturasDir, `${name}.png`) })
  }

  try {
    await page.goto(BASE, { waitUntil: 'networkidle0' })
    await page.waitForSelector('#student-code')

    // --- Entrada por código ---
    const entry = await bodyText(page)
    check('Entrada: pide el código', has(entry, 'Ingresa tu código'))
    check('Entrada: explica el rango', has(entry, 'FHR-01 al FHR-40'))
    check('Entrada: aviso de privacidad', has(entry, 'No se envían a internet'))
    check(
      'Entrada: foco en el campo',
      (await page.evaluate(() => document.activeElement?.id)) === 'student-code',
    )

    const entryA11y = await page.evaluate(() => {
      const input = document.querySelector('#student-code')
      const label = document.querySelector('label[for="student-code"]')
      return {
        hasLabel: Boolean(label),
        height: input.getBoundingClientRect().height,
        describedBy: input.getAttribute('aria-describedby'),
      }
    })
    check('A11y: campo con etiqueta asociada', entryA11y.hasLabel)
    check('A11y: campo de 44 px o más', entryA11y.height >= 44, `${entryA11y.height}px`)
    check('A11y: campo descrito por el texto de ayuda', Boolean(entryA11y.describedBy))
    await shot('00-entrada')

    // Código fuera de rango
    await typeCode(page, 'FHR-41')
    await clickButton(page, 'Entrar')
    let text = await bodyText(page)
    check('Entrada: rechaza FHR-41', has(text, 'El código debe estar entre FHR-01 y FHR-40.'))
    check(
      'Entrada: marca el campo como inválido',
      (await page.evaluate(() => document.querySelector('#student-code')?.getAttribute('aria-invalid'))) ===
        'true',
    )
    check(
      'Entrada: el error se anuncia',
      (await page.evaluate(() => document.querySelector('[role="alert"]')?.textContent ?? '')).length > 0,
    )
    await shot('00b-entrada-error')

    await typeCode(page, 'FHR-00')
    await clickButton(page, 'Entrar')
    text = await bodyText(page)
    check('Entrada: rechaza FHR-00', has(text, 'El código debe estar entre FHR-01 y FHR-40.'))

    await typeCode(page, 'ABC')
    await clickButton(page, 'Entrar')
    text = await bodyText(page)
    check('Entrada: rechaza texto inválido', has(text, 'El código debe estar entre FHR-01 y FHR-40.'))

    await typeCode(page, '')
    await clickButton(page, 'Entrar')
    text = await bodyText(page)
    check('Entrada: rechaza el campo vacío', has(text, 'Escribe tu código de estudiante.'))

    // Código válido en minúsculas: debe normalizarse.
    await typeCode(page, 'fhr-01')
    await clickButton(page, 'Entrar')
    await waitForHome(page)

    // --- Pantalla de inicio y avance en cero ---
    const home = await bodyText(page)
    check('Inicio: código visible', has(home, 'FHR-01'))
    check('Inicio: título visible', has(home, 'Repaso de Estudios Sociales'))
    check('Inicio: avance en cero', has(home, '0 de 4 ejercicios completados'))
    check('Inicio: módulo Cartografía', has(home, 'Cartografía'))
    check('Inicio: módulo Sectores económicos', has(home, 'Sectores económicos'))
    check('Inicio: aviso de contenido en borrador', has(home, 'Borrador.'))
    check('Inicio: nota sin conexión', has(home, 'Funciona sin conexión'))

    const visual = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button, ion-button')].filter((button) => {
        const rect = button.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0
      })
      const bar = document.querySelector('ion-progress-bar')
      const alert = document.querySelector('ion-alert')
      const toast = document.querySelector('ion-toast')
      const toolbar = document.querySelector('ion-toolbar')
      return {
        unlabeled: buttons.filter((button) => !button.getAttribute('aria-label') && !button.innerText.trim())
          .length,
        totalButtons: buttons.length,
        smallTargets: buttons.filter((button) => button.getBoundingClientRect().height < 44).length,
        barLabel: bar?.getAttribute('aria-label') ?? null,
        barHeight: bar?.getBoundingClientRect().height ?? 0,
        alertHidden: alert ? getComputedStyle(alert).display === 'none' : null,
        toastHidden: toast ? getComputedStyle(toast).display === 'none' : null,
        toolbarBg: toolbar
          ? getComputedStyle(toolbar.shadowRoot.querySelector('.toolbar-background'))
              .backgroundColor
          : null,
        toolbarHeight: toolbar?.getBoundingClientRect().height ?? 0,
      }
    })
    check(
      'A11y: botones con nombre accesible',
      visual.unlabeled === 0,
      `${visual.totalButtons} botones visibles`,
    )
    check('A11y: barra de progreso etiquetada', Boolean(visual.barLabel), visual.barLabel ?? '')
    check('A11y: objetivos táctiles >= 44 px en inicio', visual.smallTargets === 0)
    check('Visual: barra de progreso renderizada', visual.barHeight >= 8, `${visual.barHeight}px`)
    check('Visual: toolbar con color de marca', visual.toolbarBg === 'rgb(11, 77, 162)', String(visual.toolbarBg))
    check('Visual: toolbar de 56 px', Math.round(visual.toolbarHeight) === 56, `${visual.toolbarHeight}px`)
    check('Visual: alerta cerrada no se muestra', visual.alertHidden === true)
    check('Visual: toast cerrado no se muestra', visual.toastHidden === true)
    await shot('01-inicio')

    // --- Módulo y secuencia explicación → ejemplo → ejercicio ---
    await clickButton(page, 'Cartografía')
    const moduleText = await bodyText(page)
    check('Módulo: avance del módulo', has(moduleText, 'Avance del módulo'))
    check('Módulo: lista de 4 pasos', (moduleText.match(/paso \d de 4/g) ?? []).length === 4)
    check('Módulo: botón Comenzar', has(moduleText, 'Comenzar módulo'))
    check(
      'Módulo: foco en el título',
      (await page.evaluate(() => document.activeElement?.tagName)) === 'H1',
    )
    await shot('02-modulo')

    await clickButton(page, 'Comenzar módulo')
    let stepText = await bodyText(page)
    check('Lectura: contenido visible', has(stepText, 'El mapa y sus elementos'))
    check('Lectura: contador de pasos', has(stepText, 'Paso 1 de 4'))
    check('Lectura: explica la leyenda', has(stepText, 'La leyenda indica qué representa'))

    await clickButton(page, 'Continuar')
    stepText = await bodyText(page)
    check('Ejemplo: contenido visible', has(stepText, 'Calcular distancias con la escala'))
    check('Ejemplo: etiquetado como ejemplo', has(stepText, 'Ejemplo'))

    await clickButton(page, 'Continuar')
    stepText = await bodyText(page)
    check('Ejercicio 1: pregunta visible', has(stepText, '¿Para qué sirve la leyenda de un mapa?'))
    check('Ejercicio 1: cuatro opciones', (await page.$$('.option')).length === 4)
    check('Ejercicio 1: sin retroalimentación antes de responder', !has(stepText, 'respuesta correcta!'))

    // --- Respuesta incorrecta: explicación y reintento ---
    await clickButton(page, 'Para calcular la distancia real')
    stepText = await bodyText(page)
    check('Incorrecta: no completa el ejercicio', !has(stepText, '¡respuesta correcta!'))
    check(
      'Incorrecta: muestra la explicación del criterio',
      has(stepText, 'Todavía no es la respuesta correcta.') &&
        has(stepText, 'La leyenda es el diccionario del mapa'),
    )
    check('Incorrecta: marca la opción elegida', has(stepText, 'tu respuesta'))
    check('Incorrecta: señala la opción correcta', has(stepText, 'correcta'))
    check('Incorrecta: ofrece reintentar', has(stepText, 'Reintentar'))
    const sessionAfterWrong = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY)
    check(
      'Incorrecta: no modifica el progreso',
      String(sessionAfterWrong).includes('FHR-01') && !String(sessionAfterWrong).includes('cartografia-1'),
      String(sessionAfterWrong),
    )
    await shot('03-incorrecta')

    await clickButton(page, 'Reintentar')
    stepText = await bodyText(page)
    check('Reintentar: limpia la selección', !has(stepText, 'todavía no es la respuesta correcta.'))

    // --- Respuesta correcta: explicación y guardado ---
    await clickButton(page, 'Para indicar qué representa cada símbolo y color')
    stepText = await bodyText(page)
    check('Correcta: confirma el resultado', has(stepText, '¡respuesta correcta!'))
    check('Correcta: explica el criterio', has(stepText, 'La leyenda es el diccionario del mapa'))
    const sessionAfterCorrect = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY)
    check(
      'Correcta: guarda el ejercicio con el código',
      String(sessionAfterCorrect).includes('FHR-01') &&
        String(sessionAfterCorrect).includes('cartografia-1'),
      String(sessionAfterCorrect),
    )
    await shot('04-correcta')

    // --- Segundo ejercicio: el estado debe reiniciarse ---
    await clickButton(page, 'Continuar')
    stepText = await bodyText(page)
    check('Ejercicio 2: pregunta visible', has(stepText, '¿qué distancia real representan 3 cm?'))
    await clickButton(page, '30 km')
    stepText = await bodyText(page)
    check('Ejercicio 2: acepta la respuesta correcta', has(stepText, '¡respuesta correcta!'))
    await clickButton(page, 'Continuar')
    const moduleAfter = await bodyText(page)
    check('Módulo completo: 2 de 2', has(moduleAfter, '2 de 2 ejercicios completados'))
    check('Módulo completo: ofrece repasar', has(moduleAfter, 'Repasar desde el inicio'))
    check('Módulo completo: marca los ejercicios', (moduleAfter.match(/completado/g) ?? []).length >= 2)

    // --- Avance general y persistencia tras recargar ---
    await clickButton(page, 'Atrás')
    let after = await bodyText(page)
    check('Inicio: avance sube a 2 de 4', has(after, '2 de 4 ejercicios completados'))
    check('Inicio: módulo marcado como completado', has(after, 'Completado'))

    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.page h1')
    after = await bodyText(page)
    check('Persistencia: conserva 2 de 4 tras recargar', has(after, '2 de 4 ejercicios completados'))
    check('Persistencia: conserva el código tras recargar', has(after, 'FHR-01'))

    // --- Sin conexión en tiempo de ejecución ---
    await page.setOfflineMode(true)
    await clickButton(page, 'Cartografía')
    await clickButton(page, 'Repasar desde el inicio')
    const offlineText = await bodyText(page)
    check('Sin conexión: navegación y contenido funcionan', has(offlineText, 'El mapa y sus elementos'))
    await page.setOfflineMode(false)
    await clickButton(page, 'Atrás')
    await clickButton(page, 'Atrás')

    // --- Reinicio con confirmación ---
    await clickButton(page, 'Reiniciar progreso')
    const alertText = await bodyText(page)
    check('Reinicio: pide confirmación', has(alertText, '¿reiniciar el progreso?'))
    check('Reinicio: advierte que es irreversible', has(alertText, 'no se puede deshacer'))
    check('Reinicio: menciona el código', has(alertText, 'FHR-01'))

    await clickAlertButton(page, 'Cancelar')
    after = await bodyText(page)
    check('Reinicio cancelado: conserva el avance', has(after, '2 de 4 ejercicios completados'))

    await clickButton(page, 'Reiniciar progreso')
    await clickAlertButton(page, 'Reiniciar')
    after = await bodyText(page)
    check('Reinicio confirmado: vuelve a cero', has(after, '0 de 4 ejercicios completados'))
    const sessionAfterReset = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY)
    check(
      'Reinicio confirmado: conserva el código y borra el avance',
      String(sessionAfterReset).includes('FHR-01') && !String(sessionAfterReset).includes('cartografia-1'),
      String(sessionAfterReset),
    )

    // --- Cambio de estudiante ---
    await clickButton(page, 'Cambiar de estudiante')
    const changeText = await bodyText(page)
    check('Cambio: pide confirmación', has(changeText, '¿Cambiar de estudiante?'))
    check('Cambio: advierte que borra el avance', has(changeText, 'se borrará su avance'))

    await clickAlertButton(page, 'Cancelar')
    after = await bodyText(page)
    check('Cambio cancelado: mantiene la sesión', has(after, 'FHR-01'))

    await clickButton(page, 'Cambiar de estudiante')
    await clickAlertButton(page, 'Cambiar')
    await page.waitForSelector('#student-code')
    check('Cambio confirmado: vuelve a pedir código', true)
    const sessionAfterChange = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY)
    check('Cambio confirmado: borra la sesión anterior', !sessionAfterChange, String(sessionAfterChange))

    await typeCode(page, 'FHR-40')
    await clickButton(page, 'Entrar')
    await waitForHome(page)
    after = await bodyText(page)
    check('Nuevo estudiante: muestra FHR-40', has(after, 'FHR-40'))
    check('Nuevo estudiante: avance en cero', has(after, '0 de 4 ejercicios completados'))

    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector('.page h1')
    after = await bodyText(page)
    check('Nuevo estudiante: persiste tras recargar', has(after, 'FHR-40'))

    check('Sin errores de consola', consoleErrors.length === 0, consoleErrors.join(' | '))
    check('Sin peticiones de red externas', externalRequests.length === 0, externalRequests.join(' | '))
    check('Sin respuestas 404', notFound.length === 0, notFound.join(' | '))

    // --- Texto escalado y pantalla ancha ---
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await sleep(300)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    check('Texto al 200 %: sin desborde horizontal', overflow <= 1, `desborde=${overflow}px`)
    await shot('05-texto-200')

    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
    await page.setViewport({ width: 320, height: 640, deviceScaleFactor: 1 })
    await sleep(300)
    const narrowOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    check('Pantalla de 320 px: sin desborde horizontal', narrowOverflow <= 1, `desborde=${narrowOverflow}px`)
    await shot('06-320px')
  } finally {
    await browser.close()
    server.close()
  }

  const failed = results.filter((result) => !result.ok)
  console.log(`\n${results.length - failed.length}/${results.length} comprobaciones correctas`)
  if (failed.length > 0) {
    console.log('Fallidas:')
    for (const failure of failed) console.log(` - ${failure.name} ${failure.detail}`)
    process.exitCode = 1
  } else {
    console.log('Recordatorio: esta prueba no sustituye la verificación del APK en un teléfono real.')
  }
}

await main()
