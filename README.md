# Biblioteca de Estudio Web

Biblioteca de Estudio Web es una aplicación enfocada en la lectura, el estudio bíblico personal y el apoyo en reuniones congregacionales. Funciona directamente en el navegador, es gratuita, no requiere registro de cuentas ni instalación previa, y reúne en un solo lugar herramientas de estudio, recursos ministeriales y proyección en pantalla completa.

## Qué ofrece

- **Biblia:** Lectura por libro y capítulo, cambio de versiones bíblicas, búsqueda, subrayados por color, notas personales, organización por temas, lectura diaria del plan `#RPSP`, lectura en voz alta (TTS) y atajos de teclado.
- **Proyector en vivo:** Ventana dedicada (`/projector`) sincronizada en tiempo real con la vista principal para proyectar versículos, himnos y videos de YouTube, con fondos personalizables, modo blackout y soporte de pantalla completa.
- **Escuela Sabática:** Consulta de la lección diaria conectada a Adventech, con guardado local de respuestas de estudio.
- **Himnario:** Búsqueda en tiempo real de los 613 himnos por número, título o letra, proyección **Local** (con vinculación opcional de carpetas de MP3 *Cantado/Instrumental* y diapositivas `.jpg` originales mediante File System Access API, avance automático opcional y cero subida de archivos) y proyección por **YouTube**.
- **Diccionario Bíblico:** Consulta rápida de términos bíblicos integrada en la aplicación.
- **Fe de Jesús y Material de Apoyo:** Guías de estudio con notas locales y catálogo de recursos con soporte para agregar materiales personalizados.
- **Uriel (Asistente IA):** Panel de consultas de estudio bíblico conectado directamente a la API de Google Gemini mediante la clave API propia del usuario.
- **Configuración y respaldos:** Tema claro/oscuro, ajuste de tamaño de fuente, preferencias de lectura en voz alta, gestión de fondos, descargas sin conexión (versiones bíblicas, lección y diccionario), exportación/importación JSON y respaldo privado opcional en la nube (Google OAuth + Supabase Storage).

## Estado actual

- Aplicación web SPA construida con React 19, TypeScript y Vite 8, organizada por funcionalidades (`core/` y `features/`).
- Interfaz adaptable a escritorio (barra lateral flotante) y dispositivos móviles (barra inferior flotante).
- Operación completa desde el navegador sin backend propio ni base de datos remota; lista para publicarse en alojamiento estático con fallback SPA.
- Secciones integradas de aportaciones voluntarias, política de privacidad y términos de uso dentro de la navegación principal.

## Limitaciones actuales

- **Almacenamiento local y respaldo opcional en la nube:** Las notas, subrayados, progreso, temas, materiales propios, preferencias y enlaces de video personalizados se guardan localmente en el navegador. De forma opcional puedes iniciar sesión con Google para respaldar solo tus datos JSON de texto en Supabase Storage (límite 5 MB, aislado por cuenta con RLS). Los archivos locales del Himnario, descargas sin conexión, clave API de Gemini, fondos y el historial de Uriel nunca se suben al servidor.
- **Carpetas locales del Himnario:** La vinculación directa de carpetas (`showDirectoryPicker`) está disponible en navegadores Chromium de escritorio. Solo se guarda la referencia de lectura en IndexedDB; no se copian ni se envían audios o imágenes al servidor.
- **Alcance de los respaldos:** Desde **Configuración** se puede exportar e importar un respaldo JSON, pero este excluye la clave API de Gemini, el historial de Uriel, preferencias de dispositivo y descargas sin conexión.
- **Dependencia de proveedores externos:** El acceso a versiones y búsquedas bíblicas remotas (Bolls.life), la lección de Escuela Sabática (Adventech), los videos (YouTube) y el asistente IA (Google Gemini) requiere conexión a internet y depende de la disponibilidad de cada servicio.
- **Clave API para Uriel:** El uso del asistente IA requiere que el usuario configure su propia clave API de Google Gemini en **Configuración**.
- **Sincronización del proyector:** La comunicación en tiempo real entre la vista principal y `/projector` opera entre pestañas o ventanas del mismo navegador y dispositivo.

## Aportaciones voluntarias

Todas las funciones disponibles son gratuitas y el acceso no está condicionado a pagos ni suscripciones. Quienes deseen apoyar el proyecto pueden realizar aportaciones voluntarias mediante transferencia bancaria o financiera desde la institución de su elección; la aplicación no procesa transferencias ni solicita o almacena datos bancarios.

## Requisitos y ejecución local

- **Node.js** y **npm** instalados en el equipo.
- **Navegador web** moderno.

```powershell
npm install
npm run dev
```

Verificación y compilación para producción (salida en `dist/`):

```powershell
npm run lint
npm run build
```
