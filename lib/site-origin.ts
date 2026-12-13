/** Only a configured HTTP(S) origin can be used for public metadata. */
export function configuredSiteOrigin(raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL): URL | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return undefined;
    return new URL(url.origin);
  } catch {
    return undefined;
  }
}
