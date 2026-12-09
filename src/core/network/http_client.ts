// Cliente HTTP centralizado para APIs externas y JSONs estáticos
export async function httpGetJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Error HTTP ${res.status} al consultar ${url}`);
  return (await res.json()) as T;
}

export async function httpPostJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`Error HTTP ${res.status} al enviar datos a ${url}`);
  return (await res.json()) as T;
}
