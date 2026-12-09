# Biblioteca de Estudio Web

Biblioteca de Estudio Web es una aplicación enfocada en la lectura, el estudio bíblico personal y el apoyo en reuniones congregacionales. Funciona directamente en el navegador, es gratuita, no requiere registro de cuentas ni instalación previa, y reúne en un solo lugar herramientas de estudio, recursos ministeriales y proyección en pantalla completa.

## Qué ofrece

- **Biblia:** Lectura por libro y capítulo, cambio de versiones bíblicas, búsqueda, subrayados por color, notas personales, organización por temas, lectura diaria del plan `#RPSP`, lectura en voz alta (TTS) y atajos de teclado.
- **Proyector en vivo:** Ventana dedicada (`/projector`) sincronizada en tiempo real con la vista principal para proyectar versículos, himnos y videos de YouTube, con fondos personalizables, modo blackout y soporte de pantalla completa.
- **Escuela Sabática:** Consulta de la lección diaria conectada a Adventech, con guardado local de respuestas de estudio.
- **Himnario:** Búsqueda de himnos por número, título o letra, con proyección directa por estrofas.
- **Diccionario Bíblico:** Consulta rápida de términos bíblicos integrada en la aplicación.
- **Fe de Jesús y Material de Apoyo:** Guías de estudio con notas locales y catálogo de recursos con soporte para agregar materiales personalizados.
- **Uriel (Asistente IA):** Panel de consultas de estudio bíblico conectado directamente a la API de Google Gemini mediante la clave API propia del usuario.
- **Configuración y respaldos:** Tema claro/oscuro, ajuste de tamaño de fuente, preferencias de lectura en voz alta, gestión de fondos y exportación/importación de respaldos en formato JSON.

## Estado actual

- Aplicación web SPA construida con React 19, TypeScript y Vite 8, organizada por funcionalidades (`core/` y `features/`).
- Interfaz adaptable a escritorio (barra lateral flotante) y dispositivos móviles (barra inferior flotante).
- Operación completa desde el navegador sin backend propio ni base de datos remota; lista para publicarse en alojamiento estático con fallback SPA.
- Secciones integradas de aportaciones voluntarias, política de privacidad y términos de uso dentro de la navegación principal.

## Limitaciones actuales

- **Almacenamiento solo local:** Las notas, subrayados, progreso, temas, materiales propios, preferencias y enlaces de video personalizados se guardan en el navegador. No hay cuentas ni sincronización en la nube entre dispositivos, y borrar los datos del sitio puede eliminar esa información.
- **Alcance de los respaldos:** Desde **Configuración** se puede exportar e importar un respaldo JSON, pero este excluye la clave API de Gemini, el historial de Uriel y algunos datos temporales de la interfaz.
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
