# RED-Sociales 10 — aplicación

Aplicación Android de repaso de **Estudios Sociales** para décimo año de Educación General Básica.
Dos módulos: **Cartografía** y **Sectores económicos del Ecuador**. Funciona sin conexión, sin
cuentas y guarda el avance en el propio dispositivo. Cada estudiante entra con un código local
(`FHR-01` a `FHR-40`) que se muestra en pantalla.

Ionic React + Vite + TypeScript, empaquetada para Android con Capacitor.

## Estado actual

- Base funcional y verificada en navegador: 79 comprobaciones automáticas correctas
  (`npm run verify:web`).
- **APK pendiente**: esta máquina todavía no tiene JDK 17 ni Android SDK.
- Contenido pedagógico **en borrador**, marcado como tal en la interfaz, hasta que la docente de
  Estudios Sociales lo valide.

## Requisitos

- **Node 24** (ver `.tool-versions`). Capacitor 9 exige `node >= 24`; con Node 22 falla.
- npm 11.
- Para el APK: JDK 17 y Android SDK (command-line tools). No hace falta Android Studio.

## Comandos

```bash
npm install          # dependencias
npm run dev          # servidor de desarrollo en http://localhost:5173
npm run build        # typecheck + compilación a dist/
npm run verify:web   # compila y ejecuta la verificación automática en Chromium
npm run typecheck    # solo TypeScript

# Android (cuando el toolchain esté instalado)
npx cap add android
npm run cap:sync
cd android && ./gradlew assembleDebug
```

Salida del APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

`verify:web` necesita Chromium o Chrome. Si no está en una ruta habitual:
`CHROME_PATH=/ruta/a/chrome npm run verify:web`.

## Estructura

```
src/
  data/content.ts      # módulos, pasos, ejercicios, códigos y utilidades
  storage.ts           # sesión y progreso con @capacitor/preferences
  App.tsx              # navegación por estados, sesión, reinicio, botón Atrás
  screens/
    EntryScreen.tsx    # entrada por código FHR-01 a FHR-40
    HomeScreen.tsx     # código activo, dos módulos y avance general
    ModuleScreen.tsx   # pasos del módulo y botón Continuar
    StepScreen.tsx     # lectura, ejemplo y ejercicio con retroalimentación
  components/          # encabezado, barra de progreso, aviso de borrador
  styles.css           # paleta de alto contraste y estilos accesibles
scripts/
  verify-web.mjs       # verificación automática sobre dist/
```

## Código de estudiante

- Lista fija `FHR-01` a `FHR-40`, definida en `content.ts`. Acepta minúsculas y espacios y
  normaliza antes de validar.
- Es un **identificador local**, no una credencial: viaja dentro del APK y cualquiera puede
  leerlo. No protege contenido.
- La app no guarda nombres ni envía el código a ningún sitio. La relación código–estudiante la
  custodia el colegio, fuera del APK.
- Un solo estudiante activo por dispositivo. "Cambiar de estudiante" borra el avance del código
  anterior tras pedir confirmación.
- La identificación se verifica en la pantalla de inicio, que muestra el código. No hay reporte
  ni consulta remota.

## Progreso

- Clave: `redsociales10.session.v2`.
- Formato: `{ studentCode: string, progress: { [moduleId]: string[] } }`.
- En web, `@capacitor/preferences` usa `localStorage` con el prefijo `CapacitorStorage.`.
- `sanitizeSession()` y `sanitizeProgress()` descartan códigos, módulos y ejercicios
  desconocidos al leer, para que un cambio de contenido no rompa la app.
- La versión anterior (`redsociales10.progress.v1`, sin código) se ignora.

## Accesibilidad

- Contraste alto (pares texto/fondo ≥ 7:1), sin depender de color para indicar acierto o error:
  cada opción lleva además texto y símbolo.
- Objetivos táctiles de al menos 44 px (52–56 px en las acciones principales).
- Etiquetas `aria-label` en botones y barra de progreso; el foco pasa al título en cada pantalla.
- El campo del código tiene etiqueta asociada, texto de ayuda, `aria-invalid` y error anunciado
  con `role="alert"`.
- Texto escalable: probado con la raíz al 200 % y pantalla de 320 px sin desborde horizontal.
- Respeta `prefers-reduced-motion` y `prefers-contrast: more`.

## Decisiones registradas

- `setupIonicReact()` es obligatorio en `main.tsx`. Sin esa llamada Ionic no resuelve el modo
  (`md`/`ios`), no aplica el CSS de sus componentes y las alertas quedan visibles e incrustadas.
- `base: './'` en Vite para que la WebView cargue los recursos desde el APK.
- Navegación por estados en lugar de router: la app tiene tres pantallas y así el botón físico
  Atrás de Android se controla explícitamente.
- Sin fuentes web ni recursos remotos: todo el contenido viaja dentro del APK.
- El código de estudiante se guarda en el mismo registro que el avance, con un solo estudiante
  activo por dispositivo, para no acumular datos de varios menores.

## Pendiente

1. Instalar JDK 17 + Android SDK y generar el APK.
2. Ejecutar los criterios de aceptación (§7 del `AGENTS.md`) en un teléfono real y registrar la
   evidencia (versión, modelo, Android, fecha, caso, resultado y captura del APK).
3. Validar el contenido y la lista de códigos con la docente.
4. Definir mapas (se propone esquema SVG propio), icono/splash y firma de la entrega.
5. Revisar el tamaño del bundle (1,4 MB de JS): aceptable para uso sin conexión, optimizable
   con carga diferida por módulo.

## Nota sobre dependencias

`npm audit` reporta una vulnerabilidad alta en `tar`, dependencia transitiva de `@capacitor/cli`
(herramienta de compilación, no se incluye en el APK). No afecta al producto entregado; se puede
actualizar cuando Capacitor publique una versión compatible.
