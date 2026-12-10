# RED-Sociales 10 — nota de arranque para el agente

Este directorio está vacío a propósito. Aquí se creará la aplicación. Todo lo necesario para
empezar está en esta nota.

## 1. Qué se va a construir

**RED-Sociales 10** es una aplicación Android de repaso para **décimo año de Educación General
Básica**, asignatura **Estudios Sociales**. Cubre dos módulos:

1. **Cartografía**: leyenda, ubicación, escala y lectura de mapas.
2. **Sectores económicos del Ecuador**: sector primario, secundario y terciario.

Es un recurso de **estudio autónomo en casa**. Debe funcionar **sin conexión** después de instalarse
y guardar el progreso en el dispositivo, sin cuentas ni servidor.

## 2. Alcance académico (no salirse de aquí)

- La aplicación se **desarrolla y se verifica técnicamente**. No hay evaluación con estudiantes.
- En el colegio se aplicará **una sola encuesta, antes** de implementar la app. Los estudiantes **no
  probarán** el prototipo.
- **No** hay pretest, postest, SUS ni medición de aprendizaje. No afirmar efectos pedagógicos.
- La entrega del APK es el **10 de enero de 2027** (fecha provisional).
- El colegio permite usar su nombre y socializar la app. No aporta datos.

## 3. Requisitos funcionales

| Requisito | Detalle |
|---|---|
| Pantalla de inicio | Dos módulos, avance general y acceso a cada uno. |
| Módulo | Secuencia de pasos: explicación breve → ejemplo → ejercicio. |
| Ejercicio | Opción múltiple, una respuesta correcta, retroalimentación con la explicación del criterio y opción de reintentar. |
| Progreso | Guardado local por módulo y por ejercicio. Visible en inicio y en cada módulo. |
| Reinicio | Borrar el progreso con confirmación. |
| Sin conexión | Todo el contenido y los recursos van dentro del APK. Nada de red en tiempo de ejecución. |
| Sin cuentas | No pedir nombre ni correo. Sin backend. El código de estudiante (FHR-01 a FHR-40) es un identificador local aprobado por el colegio; ver §14. |
| Accesibilidad | Contraste alto, objetivos táctiles ≥ 44 px, etiquetas `aria-label`, texto escalable. |
| Idioma | Español (es-EC). |

## 4. Stack de referencia

- **Ionic React + Vite + TypeScript** (Ionic 9, React 19). Alternativa válida: Ionic Angular si el
  equipo dominan Angular; no cambiar sin motivo.
- **Capacitor 9** para el APK Android.
- Progreso con `@capacitor/preferences` (más robusto que `localStorage` en WebView).
- Sin Firebase en la app: Firebase App Distribution solo se usa para **repartir** el APK de pruebas.
- Sin dependencias de red, analítica ni publicidad.

## 5. Modelo de datos sugerido

```ts
type Step =
  | { kind: 'read'; title: string; body: string[] }
  | { kind: 'exercise'; id: string; question: string; options: string[];
      answer: number; explanation: string };

type Module = {
  id: string;            // 'cartografia' | 'sectores'
  title: string;
  subtitle: string;
  steps: Step[];
};
```

Progreso: `{ [moduleId]: string[] }` con los `id` de ejercicios completados. Clave sugerida:
`redsociales10.progress.v1`.

## 6. Contenido inicial (borrador, validar con la docente)

> Estos textos son un punto de partida. La selección definitiva de destrezas debe cotejarse con la
> planificación de décimo año y con la docente de Estudios Sociales antes de publicar.

**Cartografía — lectura:** un mapa representa un territorio de forma reducida; la **leyenda** explica
símbolos y colores, y la **escala** indica cuánto se redujo la realidad (si 1 cm = 10 km, 2 cm = 20 km).

- *Ejercicio 1:* ¿Para qué sirve la leyenda? → indicar qué representa cada símbolo y color.
- *Ejercicio 2:* Si 1 cm = 10 km, ¿qué representa 3 cm? → 30 km.

**Sectores económicos — lectura:** primario obtiene recursos de la naturaleza (agricultura, ganadería,
pesca, minería); secundario transforma (fábricas, talleres, construcción); terciario ofrece servicios
(comercio, transporte, turismo, educación, salud).

- *Ejercicio 1:* ¿A qué sector pertenece la agricultura? → primario.
- *Ejercicio 2:* Una fábrica que convierte cacao en chocolate pertenece al sector… → secundario.

Cada ejercicio debe explicar **por qué** la respuesta es correcta, no solo marcarla.

## 7. Criterios de aceptación

Pruebas sobre el APK instalado en un teléfono Android real:

1. Instala y abre **sin conexión** (activar modo avión antes del primer arranque).
2. Pide un código de estudiante, acepta `FHR-01` a `FHR-40` y lo muestra en la pantalla de inicio.
3. Se ven los dos módulos y el avance en cero.
4. Se completa un ejercicio correcto y otro incorrecto; en ambos aparece la explicación.
5. El avance sube de 0 a 1 y se conserva tras **cerrar y volver a abrir** la app.
6. "Reiniciar progreso" pide confirmación y vuelve a cero.
7. "Cambiar de estudiante" pide confirmación y vuelve a la pantalla del código.
8. Ninguna pantalla depende de internet ni muestra errores de red.
9. Registrar para la tesis: versión del APK, modelo del dispositivo, versión de Android, fecha,
   caso de prueba, resultado y captura.

## 8. Compilación del APK

```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android      # o compilar por consola
cd android && ./gradlew assembleDebug
```

Salida: `android/app/build/outputs/apk/debug/app-debug.apk`.

Requisitos en el equipo: Node 20+, JDK 17 y Android SDK (command-line tools). No hace falta Android
Studio.

**Advertencia importante:** `X:` es una unidad de red (`\\192.168.100.81\datos4tb`). Windows bloquea
la ejecución de binarios nativos desde rutas UNC: `npm install` falla con `EPERM` al validar `esbuild`
y Vite 8 no puede cargar su binding. **Trabaja y compila en un disco local** y usa `X:` solo para
guardar el resultado o como respaldo.

## 9. Estructura sugerida

```
app/
  src/
    data/content.ts      # módulos y ejercicios
    storage.ts           # progreso local
    App.tsx              # inicio, módulo, ejercicio
    styles.css
  android/               # generado por Capacitor
  capacitor.config.ts
```

Identificadores sugeridos: appId `ec.edu.ug.redsociales10`, nombre `RED-Sociales 10`,
versión inicial `0.1.0`.

## 10. Decisiones abiertas

- Mapa(s) a incluir: fuente, licencia y si serán imágenes propias o esquemas simples.
- Paleta y tipografía definitivas (la tesis no las fija).
- Qué ejercicios valida la docente y en qué orden.
- Si la entrega será solo de prueba (`app-debug.apk`) o también firmada.
- Cuenta y proyecto de Firebase para distribuir el APK.

## 11. Dónde está la tesis

No tocar desde aquí. Vive en `P:\Tesis-Torres`.

- Estado y alcance: `P:\Tesis-Torres\docs\situacion-actual.md`
- Pendientes: `P:\Tesis-Torres\docs\roadmap.md`
- Método de trabajo: `P:\Tesis-Torres\docs\como-trabajamos.md`
- Versión vigente del Word:
  `20261210170445_TESIS-2026_FATIMA-TORRES_DIAGNOSTICO-PREVIO.docx`
- Instrumentos y autorización: `P:\Tesis-Torres\material\PAQUETE-ENCUESTA-DIAGNOSTICA.docx`
- El capítulo IV describe los dos módulos y las pruebas previstas: sirve como especificación.

## 12. Reglas para el agente

1. **No inventar datos** de investigación: ni participantes, ni resultados, ni cifras.
2. No usar `DATOS-ENCUESTA-RED-2026.xlsx`: contiene nombres ficticios (Faker). No es evidencia.
3. No afirmar mejoras de aprendizaje ni usabilidad medida con estudiantes.
4. Mantener la app **sin conexión** y **sin datos personales**. La única excepción es el código
   de estudiante, que se guarda localmente y no se transmite (§14).
5. El contenido pedagógico es un borrador: marcarlo como tal hasta que la docente lo valide.
6. Capturas para la tesis: tomarlas del APK real, no de maquetas.
7. No modificar documentos de `P:\Tesis-Torres` sin instrucción explícita.

## 13. Datos fijos

- Autora: Fátima Mikely Torres Martillo · C.C. 0917042517
- Tutor: Lic. Jorge Fabián Yánez Palacios, Mtr.
- Institución: Colegio Francisco Huerta Rendón, Guayaquil
- Universidad de Guayaquil · Facultad de Filosofía, Letras y Ciencias de la Educación
- Carrera en portada: `CARRERA SISTEMAS MULTIMEDIA - SEMESTRAL` (pendiente de cotejo institucional)
- Título del trabajo: «Recursos educativos digitales para mejorar el aprendizaje de Estudios Sociales»

## 14. Excepción aprobada: código de estudiante

El colegio exigió que cada estudiante ingrese con un código propio (`FHR-01` a `FHR-40`) para
poder identificarlo. La excepción se aprobó con estas condiciones:

- El código se guarda **solo en el dispositivo**, junto con el avance. No se envía a ningún
  servidor ni se comparte con terceros.
- No se guardan nombres, correos ni documentos. La relación entre cada código y un estudiante
  la custodia el colegio y no forma parte del APK.
- Hay **un solo estudiante activo por dispositivo**. "Cambiar de estudiante" borra la sesión
  anterior después de pedir confirmación.
- **No es autenticación**: los 40 códigos viajan dentro del APK y pueden leerse. No protege
  contenido ni impide que alguien use el código de otra persona.
- La app **no recolecta ni permite consultar resultados** desde fuera del teléfono. La
  identificación se verifica viendo la pantalla del estudiante.
- El código es un dato personal pseudonimizado de un menor. Si en el futuro se quisiera
  recolectar o centralizar resultados, haría falta base legal, autorización de los
  representantes legales y un cambio de alcance aprobado por la docente y el tutor.
