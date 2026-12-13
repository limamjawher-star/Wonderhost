import type { DbAppRole, DbPropertyStatus } from '@/types/database';

export const ALL_PROPERTY_STATUSES: DbPropertyStatus[] = [
  'draft',
  'pending_review',
  'changes_requested',
  'approved',
  'published',
  'rejected',
  'suspended',
  'archived',
];

export const HOST_ALLOWED_PROPERTY_TRANSITIONS: Record<DbPropertyStatus, DbPropertyStatus[]> = {
  draft: ['pending_review', 'archived'],
  pending_review: [],
  changes_requested: ['pending_review', 'draft', 'archived'],
  approved: ['published', 'draft', 'archived'],
  published: ['draft', 'archived'],
  rejected: ['draft', 'archived'],
  suspended: [],
  archived: ['draft'],
};

export const ADMIN_ALLOWED_PROPERTY_TRANSITIONS: Record<DbPropertyStatus, DbPropertyStatus[]> = {
  draft: ['pending_review', 'archived'],
  pending_review: ['approved', 'published', 'changes_requested', 'rejected', 'suspended'],
  changes_requested: ['pending_review', 'approved', 'published', 'rejected', 'archived'],
  approved: ['published', 'changes_requested', 'suspended', 'archived'],
  published: ['suspended', 'changes_requested', 'archived', 'draft'],
  rejected: ['pending_review', 'draft', 'archived'],
  suspended: ['published', 'changes_requested', 'draft', 'archived'],
  archived: ['draft', 'pending_review'],
};

export function canTransitionPropertyStatus(params: {
  from: DbPropertyStatus;
  to: DbPropertyStatus;
  actorRoles: DbAppRole[];
  isListingOwner: boolean;
}): { allowed: boolean; reason?: string } {
  const isAdmin = params.actorRoles.includes('admin');
  const isHost = params.actorRoles.includes('host') && params.isListingOwner;

  if (!isAdmin && !isHost) {
    return { allowed: false, reason: 'You do not have permission to change this listing status.' };
  }

  if (params.from === params.to) {
    return { allowed: true };
  }

  if (isAdmin) {
    const allowed = ADMIN_ALLOWED_PROPERTY_TRANSITIONS[params.from]?.includes(params.to) ?? false;
    return allowed
      ? { allowed: true }
      : { allowed: false, reason: `Admin transition from ${params.from} to ${params.to} is not permitted.` };
  }

  // Hosts can never self-approve or moderate other statuses
  if (params.to === 'approved' || params.to === 'rejected' || params.to === 'suspended') {
    return { allowed: false, reason: 'Hosts cannot self-approve, reject, or suspend listings.' };
  }

  const allowed = HOST_ALLOWED_PROPERTY_TRANSITIONS[params.from]?.includes(params.to) ?? false;
  return allowed
    ? { allowed: true }
    : { allowed: false, reason: `Host transition from ${params.from} to ${params.to} is not permitted.` };
}

export interface MaterialPropertyFields {
  title: string;
  categorySlug: string;
  cityName: string;
  countryName: string;
  maxGuests: number;
}

/**
 * Matches the database trigger rule: material edits to approved or published listings
 * require administrative re-review before returning to public discovery.
 */
export function requiresReReviewOnMaterialEdit(
  currentStatus: DbPropertyStatus,
  previous: MaterialPropertyFields,
  next: MaterialPropertyFields
): boolean {
  if (currentStatus !== 'approved' && currentStatus !== 'published') {
    return false;
  }
  return (
    previous.title !== next.title ||
    previous.categorySlug !== next.categorySlug ||
    previous.cityName !== next.cityName ||
    previous.countryName !== next.countryName ||
    previous.maxGuests !== next.maxGuests
  );
}
