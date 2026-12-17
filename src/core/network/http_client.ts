// Cliente HTTP centralizado para APIs externas y JSONs estáticos
const OFFLINE_ERROR = 'Sin conexión a internet. Conéctate para cargar este contenido.';

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function formatHttpError(status: number): string {
  if (status === 429) return 'El servicio recibió demasiadas consultas seguidas. Intenta de nuevo en unos segundos.';
  if (status === 404) return 'No se encontró el contenido solicitado.';
  if (status === 401 || status === 403) return 'No se pudo autorizar la solicitud.';
  if (status >= 500) return 'El servicio externo no está disponible en este momento. Intenta más tarde.';
  return 'No se pudo cargar el contenido. Intenta de nuevo.';
}

const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  if (signal?.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
  const timer = window.setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
  const onAbort = () => { window.clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); };
  signal?.addEventListener('abort', onAbort, { once: true });
});

async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new Error(OFFLINE_ERROR, { cause: err });
  }
}

export async function httpGetJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res = await safeFetch(url, { signal });
  if (res.status === 429) {
    await wait(900, signal);
    res = await safeFetch(url, { signal });
  }
  if (!res.ok) throw new HttpError(res.status, formatHttpError(res.status));
  return (await res.json()) as T;
}

export async function httpPostJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await safeFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new HttpError(res.status, formatHttpError(res.status));
  return (await res.json()) as T;
}
