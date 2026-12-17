import { appStorage } from '../../../../core/storage/app_storage';
import type { SiteContent } from '../../domain/entities/SiteContent';

const LEGAL_ACCEPTED_KEY = 'be_legal_accepted';

const SITE_CONTENT: SiteContent = {
  privacySections: [
    {
      title: 'Alcance y disponibilidad actual',
      paragraphs: [
        'Esta política describe la versión web actual de Biblioteca de Estudio. La aplicación funciona sin registro de cuentas y no incluye sincronización en la nube, membresías ni procesamiento de pagos.',
        'La página puede mostrar datos de transferencia para recibir aportaciones voluntarias. La transferencia se realiza desde la aplicación bancaria o financiera que elija quien aporta.',
      ],
    },
    {
      title: 'Información almacenada en tu dispositivo',
      paragraphs: [
        'Las notas de estudio, subrayados, progreso, temas, materiales propios, preferencias y enlaces de video personalizados se guardan en el almacenamiento local del navegador. La aplicación no los envía a un servidor propio en la versión actual.',
        'El historial de Uriel, los fondos personalizados y el estado del proyector también permanecen en el dispositivo. Puedes exportar e importar un respaldo JSON desde Configuración; el respaldo excluye la clave API de Gemini.',
        'Borrar los datos del sitio en el navegador puede eliminar esta información. Conserva una copia del respaldo si deseas guardarla fuera del dispositivo.',
      ],
    },
    {
      title: 'Servicios externos utilizados',
      paragraphs: [
        'Las versiones bíblicas disponibles, incluidas las que contienen texto en hebreo o griego, se consultan mediante servicios externos como Bolls.life y HelloAO; el contenido de Escuela Sabática se obtiene de Adventech. Estos textos y lecciones no se alojan en servidores propios de Biblioteca de Estudio. Al abrir un video, el navegador se conecta a YouTube.',
        'Si utilizas Uriel, la pregunta y el historial reciente de esa conversación se envían directamente desde el navegador a la API de Gemini de Google. Tu clave API se guarda localmente y se usa para autenticar esa solicitud; el desarrollador de Biblioteca de Estudio no la recibe mediante un servidor propio.',
        'Estos proveedores reciben las solicitudes necesarias para prestar sus servicios y se rigen por sus propias políticas de privacidad.',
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
      title: 'Derechos y contacto',
      paragraphs: [
        'En esta versión no hay una cuenta ni un repositorio propio en la nube desde el cual solicitar la eliminación de datos. Para la información guardada localmente, puedes usar los controles del navegador y tus respaldos. Las solicitudes sobre datos enviados directamente a proveedores externos deben dirigirse a esos proveedores.',
        'El canal de contacto del responsable se publicará en la información del proyecto.',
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
        'Las versiones bíblicas disponibles, incluidas las que contienen texto en hebreo o griego, y las lecciones se consultan desde servicios externos públicos; no se alojan en servidores propios de Biblioteca de Estudio.',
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
