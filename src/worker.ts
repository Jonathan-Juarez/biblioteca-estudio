interface WorkerEnvironment {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' https://www.youtube.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://generativelanguage.googleapis.com https://bolls.life https://bible.helloao.org https://sabbath-school.adventech.io",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "media-src 'self' blob: https:",
].join('; ');

export default {
  async fetch(request: Request, environment: WorkerEnvironment): Promise<Response> {
    const response = await environment.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Permissions-Policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=(), window-management=(self), fullscreen=(self "https://www.youtube.com" "https://www.youtube-nocookie.com")');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
