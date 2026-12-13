import { isSupabaseConfigured } from '@/lib/env';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { DbPropertyStatus } from '@/types/database';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const PROPERTY_PHOTO_MAX_BYTES = 5 * 1024 * 1024; // 5 MiB
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2 MiB

export type StorageBucketId = 'property-photos-public' | 'property-photos-private' | 'avatars';

export interface UploadValidationResult {
  ok: true;
  safeFilename: string;
  extension: string;
}

export interface UploadValidationError {
  ok: false;
  code: 'UNSUPPORTED_MIME_TYPE' | 'FILE_TOO_LARGE' | 'INVALID_FILENAME' | 'EMPTY_FILE';
  error: string;
}

export function sanitizeImageFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? 'image.jpg';
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^\.+/, '');
  return cleaned.length > 0 ? cleaned.slice(0, 96) : 'image.jpg';
}

export function validateUploadFile(
  file: { name: string; type: string; size: number },
  kind: 'property' | 'avatar'
): UploadValidationResult | UploadValidationError {
  if (file.size <= 0) {
    return { ok: false, code: 'EMPTY_FILE', error: 'File is empty.' };
  }

  const maxBytes = kind === 'avatar' ? AVATAR_MAX_BYTES : PROPERTY_PHOTO_MAX_BYTES;
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      error: `Image exceeds ${mb} MB limit.`,
    };
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return {
      ok: false,
      code: 'UNSUPPORTED_MIME_TYPE',
      error: 'Only JPEG, PNG, and WebP images are supported.',
    };
  }

  const safeFilename = sanitizeImageFilename(file.name);
  const ext = safeFilename.split('.').pop() ?? '';
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as (typeof ALLOWED_IMAGE_EXTENSIONS)[number])) {
    const fallbackExt = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    return {
      ok: true,
      safeFilename: `${safeFilename}.${fallbackExt}`,
      extension: fallbackExt,
    };
  }

  return {
    ok: true,
    safeFilename,
    extension: ext,
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolvePropertyPhotoBucket(status: DbPropertyStatus): StorageBucketId {
  return status === 'published' ? 'property-photos-public' : 'property-photos-private';
}

export function buildAvatarObjectPath(userId: string, safeFilename: string, uniqueId: string): string {
  if (!UUID_REGEX.test(userId)) {
    throw new Error('Invalid userId for avatar storage path');
  }
  return `${userId}/${uniqueId}-${sanitizeImageFilename(safeFilename)}`;
}

export function buildPropertyPhotoObjectPath(
  hostUserId: string,
  propertyId: string,
  safeFilename: string,
  uniqueId: string
): string {
  if (!UUID_REGEX.test(hostUserId) || !UUID_REGEX.test(propertyId)) {
    throw new Error('Invalid UUID for property photo storage path');
  }
  return `${hostUserId}/${propertyId}/${uniqueId}-${sanitizeImageFilename(safeFilename)}`;
}

export function isAuthorizedObjectOwnerPath(
  bucket: StorageBucketId,
  objectPath: string,
  authenticatedUserId: string
): boolean {
  if (!objectPath || objectPath.includes('..') || objectPath.startsWith('/')) {
    return false;
  }
  const segments = objectPath.split('/');
  if (bucket === 'avatars') {
    return segments.length === 2 && segments[0] === authenticatedUserId;
  }
  return (
    segments.length === 3 &&
    segments[0] === authenticatedUserId &&
    UUID_REGEX.test(segments[1])
  );
}

export interface StorageUploadOutcome {
  ok: true;
  bucket: StorageBucketId;
  path: string;
  publicUrl: string | null;
}

export interface StorageFailure {
  ok: false;
  code: string;
  error: string;
}

export async function uploadPropertyPhotoToStorage(params: {
  file: File;
  hostUserId: string;
  propertyId: string;
  propertyStatus: DbPropertyStatus;
  onProgress?: (percent: number) => void;
}): Promise<StorageUploadOutcome | StorageFailure> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Real photograph uploads are inactive until Supabase credentials are configured.',
    };
  }

  const validation = validateUploadFile(params.file, 'property');
  if (!validation.ok) {
    return { ok: false, code: validation.code, error: validation.error };
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'CLIENT_UNAVAILABLE',
      error: 'Supabase storage client unavailable.',
    };
  }

  params.onProgress?.(15);
  const bucket = resolvePropertyPhotoBucket(params.propertyStatus);
  const objectPath = buildPropertyPhotoObjectPath(
    params.hostUserId,
    params.propertyId,
    validation.safeFilename,
    crypto.randomUUID()
  );

  const { error } = await supabase.storage.from(bucket).upload(objectPath, params.file, {
    contentType: params.file.type,
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    return {
      ok: false,
      code: 'UPLOAD_FAILED',
      error: error.message,
    };
  }

  params.onProgress?.(100);
  const publicUrl =
    bucket === 'property-photos-public'
      ? supabase.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl
      : null;

  return {
    ok: true,
    bucket,
    path: objectPath,
    publicUrl,
  };
}

export async function deleteOwnedStorageObject(params: {
  bucket: StorageBucketId;
  objectPath: string;
  authenticatedUserId: string;
}): Promise<{ ok: true } | StorageFailure> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Storage deletion requires a configured Supabase project.',
    };
  }

  if (!isAuthorizedObjectOwnerPath(params.bucket, params.objectPath, params.authenticatedUserId)) {
    return {
      ok: false,
      code: 'FORBIDDEN_PATH',
      error: 'Object path does not match authenticated owner scope.',
    };
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, code: 'CLIENT_UNAVAILABLE', error: 'Supabase storage client unavailable.' };
  }

  const { error } = await supabase.storage.from(params.bucket).remove([params.objectPath]);
  if (error) {
    return { ok: false, code: 'DELETE_FAILED', error: error.message };
  }

  return { ok: true };
}
