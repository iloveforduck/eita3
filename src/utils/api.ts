const configuredApiBase = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${configuredApiBase}${path.startsWith('/') ? path : `/${path}`}`;
}

export function webSocketUrl(): string {
  const url = new URL('/ws', configuredApiBase || window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}
