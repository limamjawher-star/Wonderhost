import { configuredSiteOrigin } from './site-origin';

export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
}

export function isTrustedMutationOrigin(request: Request, canonical = configuredSiteOrigin()): boolean {
  const origin = request.headers.get('origin');
  return Boolean(origin && origin === (canonical ?? new URL(request.url)).origin);
}
