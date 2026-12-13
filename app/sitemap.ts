import type { MetadataRoute } from 'next';
import { SEED_PROPERTIES } from '@/data/properties';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.APP_URL || 'http://localhost:3000';
  const staticRoutes = ['', '/search', '/select', '/host', '/status', '/about', '/help'].map(
    (path) => ({
      url: `${baseUrl}${path}`,
      lastModified: new Date(),
    })
  );

  const stayRoutes = SEED_PROPERTIES.filter((p) => p.status === 'published').map((p) => ({
    url: `${baseUrl}/stays/${p.slug}`,
    lastModified: new Date(p.createdAt),
  }));

  return [...staticRoutes, ...stayRoutes];
}
