// Cliente HTTP centralizado para APIs externas y JSONs estáticos
const OFFLINE_ERROR = 'Sin conexión a internet. Conéctate para cargar este contenido.';

async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new Error(OFFLINE_ERROR, { cause: err });
  }
}

export async function httpGetJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await safeFetch(url, { signal });
  if (!res.ok) throw new Error(`Error HTTP ${res.status} al consultar ${url}`);
  return (await res.json()) as T;
}

export async function httpPostJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await safeFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`Error HTTP ${res.status} al enviar datos a ${url}`);
  return (await res.json()) as T;
}
