interface WorkerEnvironment {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

interface RouteMeta {
  title: string;
  description: string;
}

const DEFAULT_META: RouteMeta = {
  title: 'Biblioteca de Estudio',
  description: 'Estudia la Biblia, consulta la Escuela Sabática, explora el Himnario Adventista, La Fe de Jesús y material de apoyo en Biblioteca de Estudio.',
};

const ROUTE_META: Record<string, RouteMeta> = {
  '/app': {
    title: 'Santa Biblia | Biblioteca de Estudio',
    description: 'Lee y compara versiones de la Biblia, resalta versículos, toma notas y proyecta citas en Biblioteca de Estudio.',
  },
  '/app/lesson': {
    title: 'Escuela Sabática | Biblioteca de Estudio',
    description: 'Consulta la lección diaria de Escuela Sabática, comentarios de Elena G. de White y guarda tus notas de estudio en Biblioteca de Estudio.',
  },
  '/app/himnario': {
    title: 'Himnario Adventista | Biblioteca de Estudio',
    description: 'Explora los 613 himnos del Himnario Adventista con letra, búsqueda y modo proyección en Biblioteca de Estudio.',
  },
  '/app/ideales-ja': {
    title: 'Lemas | Biblioteca de Estudio',
    description: 'Consulta y proyecta votos, leyes, blanco, lema y Legión de Honor de Aventureros, Conquistadores, JA, Bandera de México y MAF en Biblioteca de Estudio.',
  },
  '/app/fe-jesus': {
    title: 'La Fe de Jesús | Biblioteca de Estudio',
    description: 'Estudia el curso bíblico La Fe de Jesús con preguntas, referencias bíblicas y notas personales en Biblioteca de Estudio.',
  },
  '/app/material': {
    title: 'Material de Apoyo | Biblioteca de Estudio',
    description: 'Organiza y consulta sermones, estudios y material de apoyo bíblico en Biblioteca de Estudio.',
  },
  '/app/dictionary': {
    title: 'Diccionario Bíblico | Biblioteca de Estudio',
    description: 'Consulta definiciones y términos bíblicos en el diccionario de Biblioteca de Estudio.',
  },
  '/app/donar': {
    title: 'Aportaciones Voluntarias | Biblioteca de Estudio',
    description: 'Apoya de forma voluntaria el desarrollo gratuito de Biblioteca de Estudio.',
  },
  '/app/settings': {
    title: 'Configuración | Biblioteca de Estudio',
    description: 'Personaliza el tema, respaldo local, clave de Uriel IA, privacidad y términos de uso de Biblioteca de Estudio.',
  },
};

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' https://www.youtube.com https://www.gstatic.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://generativelanguage.googleapis.com https://bolls.life https://bible.helloao.org https://sabbath-school.adventech.io https://cloudflareinsights.com https://wftbeuaxbbssyewcalll.supabase.co",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "media-src 'self' blob: https:",
].join('; ');

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function applyRouteSeo(html: string, url: URL): string {
  const path = url.pathname.replace(/\/+$/, '') || '/app';
  const meta = ROUTE_META[path] ?? DEFAULT_META;
  const canonical = `${url.origin}${path === '/' ? '/app' : path}`;
  const logo = `${url.origin}/logo.png`;
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(meta.title)}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeAttr(meta.description)}" />`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeAttr(meta.title)}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeAttr(meta.description)}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/, `<meta property="og:image" content="${escapeAttr(logo)}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${escapeAttr(logo)}" />`);
}

export default {
  async fetch(request: Request, environment: WorkerEnvironment): Promise<Response> {
    const response = await environment.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Permissions-Policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=(), window-management=(self), fullscreen=(self "https://www.youtube.com" "https://www.youtube-nocookie.com")');
    const isHtml = (headers.get('content-type') ?? '').includes('text/html');
    if (isHtml && request.method === 'GET') {
      const html = applyRouteSeo(await response.text(), new URL(request.url));
      headers.delete('content-length');
      return new Response(html, { status: response.status, statusText: response.statusText, headers });
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
