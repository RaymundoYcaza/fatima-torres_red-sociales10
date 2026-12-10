# RED-Sociales 10 — aplicación

Aplicación Android de repaso de **Estudios Sociales** para décimo año de Educación General Básica.
Dos módulos: **Cartografía** y **Sectores económicos del Ecuador**. Funciona sin conexión, sin
cuentas y guarda el avance en el propio dispositivo.

Ionic React + Vite + TypeScript, empaquetada para Android con Capacitor.

## Estado actual

- Base funcional y verificada en navegador: 56 comprobaciones automáticas correctas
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
  data/content.ts      # módulos, pasos, ejercicios y utilidades de progreso
  storage.ts           # persistencia con @capacitor/preferences
  App.tsx              # navegación por estados, progreso, reinicio, botón Atrás
  screens/
    HomeScreen.tsx     # dos módulos y avance general
    ModuleScreen.tsx   # pasos del módulo y botón Continuar
    StepScreen.tsx     # lectura, ejemplo y ejercicio con retroalimentación
  components/          # encabezado, barra de progreso, aviso de borrador
  styles.css           # paleta de alto contraste y estilos accesibles
scripts/
  verify-web.mjs       # verificación automática sobre dist/
```

## Progreso

- Clave: `redsociales10.progress.v1`.
- Formato: `{ [moduleId]: string[] }` con los `id` de ejercicios completados.
- En web, `@capacitor/preferences` usa `localStorage` con el prefijo `CapacitorStorage.`.
- `sanitizeProgress()` descarta módulos y ejercicios desconocidos al leer, para que un cambio de
  contenido no rompa la app.

## Accesibilidad

- Contraste alto (pares texto/fondo ≥ 7:1), sin depender de color para indicar acierto o error:
  cada opción lleva además texto y símbolo.
- Objetivos táctiles de al menos 44 px (52–56 px en las acciones principales).
- Etiquetas `aria-label` en botones y barra de progreso; el foco pasa al título en cada pantalla.
- Texto escalable: probado con la raíz al 200 % y pantalla de 320 px sin desborde horizontal.
- Respeta `prefers-reduced-motion` y `prefers-contrast: more`.

## Decisiones registradas

- `setupIonicReact()` es obligatorio en `main.tsx`. Sin esa llamada Ionic no resuelve el modo
  (`md`/`ios`), no aplica el CSS de sus componentes y las alertas quedan visibles e incrustadas.
- `base: './'` en Vite para que la WebView cargue los recursos desde el APK.
- Navegación por estados en lugar de router: la app tiene tres pantallas y así el botón físico
  Atrás de Android se controla explícitamente.
- Sin fuentes web ni recursos remotos: todo el contenido viaja dentro del APK.

## Pendiente

1. Instalar JDK 17 + Android SDK y generar el APK.
2. Ejecutar los 7 criterios de aceptación del `AGENTS.md` en un teléfono real y registrar la
   evidencia (versión, modelo, Android, fecha, caso, resultado y captura del APK).
3. Validar el contenido con la docente.
4. Definir mapas (se propone esquema SVG propio), icono/splash y firma de la entrega.
5. Revisar el tamaño del bundle (1,4 MB de JS): aceptable para uso sin conexión, optimizable
   con carga diferida por módulo.

## Nota sobre dependencias

`npm audit` reporta una vulnerabilidad alta en `tar`, dependencia transitiva de `@capacitor/cli`
(herramienta de compilación, no se incluye en el APK). No afecta al producto entregado; se puede
actualizar cuando Capacitor publique una versión compatible.
