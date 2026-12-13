import type { MetadataRoute } from 'next';

// Keep the catalog out of search engines until genuine published listings and
// commercial indexing have been explicitly verified. Never advertise seeds.
export default function sitemap(): MetadataRoute.Sitemap {
  return [];
}
