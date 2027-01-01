import { appStorage } from '../../../../core/storage/app_storage';
import type { SiteContent } from '../../domain/entities/SiteContent';

const LEGAL_ACCEPTED_KEY = 'be_legal_accepted';

const SITE_CONTENT: SiteContent = {
  privacySections: [
    {
      title: 'Alcance y disponibilidad actual',
      paragraphs: [
        'Esta política describe la versión web actual de Biblioteca de Estudio. La aplicación es gratuita y puede usarse sin registro; de forma opcional puedes iniciar sesión con Google para guardar y restaurar tu respaldo JSON privado en la nube (solo texto, sin imágenes ni clave de Gemini).',
        'La página puede mostrar enlaces de PayPal y datos de transferencia SPEI para recibir aportaciones voluntarias fuera de la aplicación.',
      ],
    },
    {
      title: 'Información almacenada en tu dispositivo y respaldo',
      paragraphs: [
        'Las notas de estudio, subrayados, progreso, temas, materiales propios, preferencias de Lemas (orden, división y videos) y enlaces personalizados se guardan en el almacenamiento local del navegador.',
        'El historial de Uriel, los fondos personalizados, la clave API de Gemini, el estado del proyector, las preferencias locales del Himnario y las descargas sin conexión (versiones bíblicas, lecciones y diccionario) permanecen únicamente en el dispositivo y se excluyen de cualquier respaldo.',
        'Si activas el respaldo en la nube con Google, solo tu cuenta autenticada tiene acceso a tu archivo privado en Supabase Storage, y puedes eliminar tu cuenta y respaldo en cualquier momento desde Configuración.',
      ],
    },
    {
      title: 'Acceso local a carpetas del Himnario (opcional)',
      paragraphs: [
        'Si eliges vincular carpetas de audios o diapositivas del Himnario desde tu computadora (en navegadores compatibles con File System Access API), la aplicación solicita permiso únicamente de lectura para reproducir tus archivos MP3 o mostrar tus imágenes locales directamente en tu dispositivo.',
        'Solo se guarda una referencia local de cada carpeta en IndexedDB para evitar volver a buscarla. Ningún audio ni imagen se copia, analiza en servidor ni se sube a Supabase ni a terceros. Puedes desvincular cada carpeta desde el menú Local del Himnario.',
      ],
    },
    {
      title: 'Servicios externos utilizados',
      paragraphs: [
        'Las versiones bíblicas disponibles, incluidas las que contienen texto en hebreo o griego, se consultan mediante servicios externos como Bolls.life y HelloAO; el contenido de Escuela Sabática se obtiene de Adventech. Estos textos y lecciones no se alojan en servidores propios de Biblioteca de Estudio. El Himnario, el Diccionario Bíblico, Material de Apoyo y los Lemas JA se cargan como recursos de referencia; al reproducir un video del Himnario o de Lemas JA, el navegador se conecta a YouTube.',
        'Si utilizas Uriel, la pregunta y el historial reciente de esa conversación se envían directamente desde el navegador a la API de Gemini de Google. Tu clave API se guarda localmente y se usa para autenticar esa solicitud; el desarrollador de Biblioteca de Estudio no la recibe mediante un servidor propio.',
        'La colección de lecciones de La Fe de Jesús consultada como referencia también está enlazada aquí; la aplicación no la consulta en tiempo real.',
        'Estos proveedores reciben las solicitudes necesarias para prestar sus servicios y se rigen por sus propias políticas de privacidad.',
      ],
      links: [
        { label: 'Biblia: Bolls.life', href: 'https://bolls.life/' },
        { label: 'Biblia: HelloAO', href: 'https://bible.helloao.org/' },
        { label: 'Escuela Sabática: Adventech', href: 'https://sabbath-school.adventech.io/api/v2/es' },
        { label: 'Videos: YouTube', href: 'https://www.youtube.com/' },
        { label: 'Uriel: API de Gemini', href: 'https://ai.google.dev/gemini-api/docs' },
        { label: 'Estudio: La Fe de Jesús', href: 'https://lafedejesus.pages.dev/' },
      ],
    },
    {
      title: 'Aportaciones voluntarias',
      paragraphs: [
        'Las aportaciones son voluntarias y no condicionan el acceso a la aplicación. Los datos de transferencia que aparecen en la página son visibles públicamente y se proporcionan para facilitar la contribución.',
        'La operación se realiza directamente en la institución financiera elegida por quien aporta. Biblioteca de Estudio no recibe ni almacena los datos bancarios del donante.',
      ],
    },
    {
      title: 'Derechos y eliminación de cuenta',
      paragraphs: [
        'Si iniciaste sesión con Google, puedes eliminar permanentemente tu cuenta y tu respaldo guardado en la nube desde Configuración → Eliminar cuenta. Para los datos guardados localmente, puedes usar los controles del navegador y tus respaldos JSON.',
      ],
    },
  ],
  termsSections: [
    {
      title: 'Naturaleza del servicio',
      paragraphs: [
        'Biblioteca de Estudio es una aplicación web independiente para lectura y estudio bíblico. La versión actual funciona sin cuenta y conserva en el navegador las notas y preferencias locales.',
        'El servicio depende de la disponibilidad del navegador y de algunos proveedores externos; por ello, el acceso a contenido remoto puede cambiar o interrumpirse.',
      ],
    },
    {
      title: 'Uso permitido y contenidos',
      paragraphs: [
        'Puedes usar las herramientas para estudio personal y congregacional. Los textos, lecciones, videos, marcas y demás contenidos de terceros pertenecen a sus respectivos titulares y se rigen por sus términos y licencias.',
        'Si vinculas carpetas locales de audios o diapositivas del Himnario desde tu dispositivo, declaras contar con derecho de uso sobre esos archivos. La aplicación no aloja ni redistribuye dichos archivos multimedia: únicamente los lee en tu navegador de forma local.',
        'Las versiones bíblicas disponibles, incluidas las que contienen texto en hebreo o griego, y las lecciones se consultan desde servicios externos públicos; el Himnario, el Diccionario Bíblico, los Lemas y La Fe de Jesús se ofrecen únicamente como apoyo para estudio personal y congregacional.',
        'No debes utilizar la aplicación para infringir derechos de terceros, redistribuir contenido sin autorización ni interferir con los servicios externos.',
      ],
    },
    {
      title: 'Aportaciones voluntarias',
      paragraphs: [
        'Todas las funciones disponibles son gratuitas. Las aportaciones son donaciones voluntarias y no condicionan el acceso a la aplicación; se realizan por transferencia desde la institución financiera elegida por quien aporta.',
        'La aplicación no procesa ni almacena los datos bancarios del donante; la operación está sujeta a las condiciones de la institución financiera utilizada.',
      ],
    },
    {
      title: 'Disponibilidad, cambios y contacto',
      paragraphs: [
        'La aplicación se ofrece en desarrollo y puede cambiar. Se recomienda conservar respaldos de la información local importante.',
        'El canal de contacto del responsable se publicará en la información del proyecto.',
      ],
    },
  ],
};

export const siteContentSource = {
  async getSiteContent(): Promise<SiteContent> {
    return SITE_CONTENT;
  },
  isLegalAccepted(): boolean { return appStorage.getJson<boolean>(LEGAL_ACCEPTED_KEY, false); },
  acceptLegal(): void { appStorage.setJson(LEGAL_ACCEPTED_KEY, true); },
};
