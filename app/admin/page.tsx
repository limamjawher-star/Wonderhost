'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Flag,
  Globe,
  Home,
  Info,
  LayoutDashboard,
  MessageSquareWarning,
  PauseCircle,
  Settings,
  Star,
  Users,
  XCircle,
} from 'lucide-react';
import { CURRENCY_LIST, DEMO_RATES_NOTE, POPULAR_DESTINATIONS } from '@/config/platform';
import type { CurrencyCode, Plan, UserRole } from '@/data/types';
import { useApp } from '@/i18n/context';
import { PILOT_REVIEW_CHECKS, pilotReviewReason, type PilotReviewCheck } from '@/lib/property-review';
import { StayImage } from '@/components/StayImage';

type AdminTab =
  | 'overview'
  | 'approvals'
  | 'properties'
  | 'reservations'
  | 'reviews'
  | 'plans'
  | 'currencies'
  | 'users'
  | 'audit';

export default function AdminDashboardPage() {
  const {
    appMode,
    t,
    properties,
    hosts,
    users,
    reservations,
    reviews,
    contactInquiries,
    auditLog,
    platformSettings,
    user,
    formatPrice,
    updatePropertyOverride,
    transitionReservation,
    resolveReportedReview,
    updateUserStatusOrRole,
    updateHostProfile,
    updatePlatformSettings,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('approvals');
  const [reviewChecks,setReviewChecks] = useState<Record<string,PilotReviewCheck[]>>({});
  const [approvalBusy,setApprovalBusy] = useState<string|null>(null);
  const [searchProp, setSearchProp] = useState('');
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [changesId, setChangesId] = useState<string | null>(null);
  const [changesNote, setChangesNote] = useState('');
  const [plansDraft, setPlansDraft] = useState<Plan[] | null>(null);
  const [bannerDraft, setBannerDraft] = useState<string | null>(null);

  const actorName = user?.name ?? 'Platform Moderator';

  const moderationQueue = useMemo(
    () =>
      properties.filter(
        (p) => p.status === 'pending_review' || p.status === 'changes_requested'
      ),
    [properties]
  );

  const reportedReviews = useMemo(
    () => reviews.filter((r) => r.reported),
    [reviews]
  );

  const filteredProps = useMemo(() => {
    const q = searchProp.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
    );
  }, [properties, searchProp]);

  const activePlansDraft = plansDraft ?? platformSettings.plans;
  const activeBannerDraft = bannerDraft ?? platformSettings.maintenanceBanner;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'approvals', label: `Listing approvals (${moderationQueue.length})`, icon: CheckCircle2 },
    { id: 'properties', label: `Properties (${properties.length})`, icon: Home },
    { id: 'reservations', label: `Reservations (${reservations.length})`, icon: ClipboardList },
    {
      id: 'reviews',
      label: `Reviews & inquiries (${reportedReviews.length + contactInquiries.length})`,
      icon: Flag,
    },
    { id: 'plans', label: 'Plans & commissions', icon: CreditCard },
    { id: 'currencies', label: 'Currencies & settings', icon: Globe },
    { id: 'users', label: `Users & hosts (${users.length}/${hosts.length})`, icon: Users },
    { id: 'audit', label: `Audit log (${auditLog.length})`, icon: Settings },
  ];

  const handleApprove = async (id: string, title: string) => {
    if(approvalBusy)return;
    const reason=appMode==='connected'?pilotReviewReason(reviewChecks[id]??[]):'Published to public marketplace catalog';
    if(!reason){pushToast('Complete all pilot review checks before approval.','error');return;}
    setApprovalBusy(id);
    try {
    const ok=await updatePropertyOverride(
      id,
      { status: 'published', rejectionReason: undefined, moderationNote: undefined },
      {
        actor: actorName,
        action: 'Listing approved',
        details: reason,
      },
      true
    );
    if(ok){setReviewChecks(prev=>{const next={...prev};delete next[id];return next;});if(appMode==='demo')pushToast(`${title} approved and published`, 'success');}
    }finally{setApprovalBusy(null);}
  };

  const handleRequestChanges = (id: string, title: string) => {
    const note =
      changesNote.trim() || 'Please clarify property details and refresh exterior photos.';
    updatePropertyOverride(
      id,
      { status: 'changes_requested', moderationNote: note },
      {
        actor: actorName,
        action: 'Changes requested',
        details: note,
      },
      true
    );
    setChangesId(null);
    setChangesNote('');
    if(appMode==='demo')pushToast(`Requested changes for ${title}`, 'info');
  };

  const handleReject = (id: string, title: string) => {
    const reason = rejectReason.trim() || 'Does not meet marketplace listing guidelines.';
    updatePropertyOverride(
      id,
      { status: 'rejected', rejectionReason: reason },
      {
        actor: actorName,
        action: 'Listing rejected',
        details: reason,
      },
      true
    );
    setRejectId(null);
    setRejectReason('');
    if(appMode==='demo')pushToast(`${title} rejected`, 'info');
  };

  const handleSuspend = (id: string, title: string) => {
    updatePropertyOverride(
      id,
      { status: 'suspended' },
      {
        actor: actorName,
        action: 'Listing suspended',
        details: 'Suspended by platform moderator',
      },
      true
    );
    if(appMode==='demo')pushToast(`${title} suspended`, 'info');
  };

  const handleToggleCurrency = (code: CurrencyCode) => {
    const current = platformSettings.enabledCurrencies;
    const exists = current.includes(code);
    if (exists && current.length <= 1) {
      pushToast('At least one currency must remain enabled.', 'error');
      return;
    }
    const next = exists ? current.filter((c) => c !== code) : [...current, code];
    updatePlatformSettings({ enabledCurrencies: next }, actorName);
  };

  const isConnectedAdmin =
    Boolean(user && user.status !== 'suspended' && (user.roles?.includes('admin') || user.role === 'admin'));

  if (!isConnectedAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 min-h-[70vh]">
        <div className="rounded-2xl border border-wh-border bg-wh-white p-8 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
            Authorization Required
          </div>
          <h1 className="font-serif-display text-3xl font-bold text-wh-navy">
            Administrator access restricted
          </h1>
          <p className="text-sm text-wh-muted leading-relaxed">
            Administrative listing approvals and moderation require an authorized{' '}
            <code className="text-xs">admin</code> role.
          </p>
          <Link
            href={user ? '/account' : '/auth/signin'}
            className="inline-flex px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
          >
            {user ? 'Return to account' : t('navSignIn')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wh-workspace max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 min-h-[75vh]">
      <div className="rounded-xl bg-wh-cream border border-wh-border px-4 py-3 flex items-start gap-2.5 text-xs text-wh-navy mb-6">
        <Info className="w-4 h-4 text-wh-coral shrink-0 mt-0.5" />
        <span>
          {appMode === 'connected'
            ? 'Connected moderation mode active. Approvals and rejections invoke server-verified admin RPCs and log to audit_logs.'
            : t('adminDemoBanner')}
        </span>
      </div>

      <div className="wh-workspace-heading">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Moderation &amp; Platform Configuration
        </div>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-wh-navy">
          {t('adminTitle')}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Admin sections"
            className="wh-workspace-nav flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-wh-navy text-wh-white'
                      : 'text-wh-navy hover:bg-wh-cream'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">Total listings</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {properties.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">Pending review</div>
                <div className="text-3xl font-bold text-wh-coral tabular-nums mt-1">
                  {moderationQueue.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">Registered users / hosts</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {users.length} / {hosts.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">Reservations</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {reservations.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">Reported reviews</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {reportedReviews.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">Contact inquiries · Audit</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {contactInquiries.length} · {auditLog.length}
                </div>
              </div>
            </div>
          )}

          {tab === 'approvals' && (
            <div className="space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                Listing approval queue ({moderationQueue.length})
              </h2>
              {moderationQueue.length === 0 ? (
                <div className="rounded-2xl border border-wh-border p-8 text-center text-sm text-wh-muted">
                  No listings currently awaiting review. Submit a property from Host Onboarding to test the approval workflow.
                </div>
              ) : (
                <div className="space-y-4">
                  {moderationQueue.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-wh-border p-5 space-y-4 bg-wh-white"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex gap-4 items-start">
                          {p.images[0] && (
                            <img
                              src={p.images[0]}
                              alt={p.title}
                              className="w-24 h-20 rounded-xl object-cover border border-wh-border shrink-0 hidden sm:block"
                            />
                          )}
                          <div className="space-y-1">
                            <div className="text-xs font-semibold uppercase text-wh-coral">
                              {p.status.replace('_', ' ')} · {p.category}
                            </div>
                            <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                              {p.title}
                            </h3>
                            <p className="text-xs text-wh-muted">
                              {p.city}, {p.region}, {p.country} · {p.bedrooms} bedrooms ·{' '}
                              {formatPrice(p.baseNightlyMinor, p.currencyCode)} / night
                            </p>
                            <p className="text-sm text-wh-navy pt-1">{p.description}</p>
                            {p.moderationNote && (
                              <p className="text-xs text-wh-coral">
                                Note sent to host: {p.moderationNote}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleApprove(p.id, p.title)}
                            disabled={Boolean(approvalBusy)||(appMode==='connected'&&!pilotReviewReason(reviewChecks[p.id]??[]))}
                            className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-wh-success text-wh-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('approveAction')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setChangesId(p.id);
                              setRejectId(null);
                              setChangesNote('');
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-wh-navy text-wh-navy text-xs font-semibold cursor-pointer"
                          >
                            <MessageSquareWarning className="w-3.5 h-3.5" />
                            <span>{t('requestChangesAction')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectId(p.id);
                              setChangesId(null);
                              setRejectReason('');
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-wh-error text-wh-error text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t('rejectAction')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSuspend(p.id, p.title)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-wh-border text-wh-navy text-xs font-semibold cursor-pointer"
                          >
                            <PauseCircle className="w-3.5 h-3.5" />
                            <span>{t('suspendAction')}</span>
                          </button>
                        </div>
                      </div>

                      {appMode==='connected' && <fieldset className="rounded-xl border border-wh-border bg-wh-cream/40 p-4 space-y-3">
                        <legend className="px-2 font-semibold text-sm text-wh-navy">Internal pilot review checklist</legend>
                        <p className="text-xs text-wh-muted">Record only checks actually performed. For synthetic tests, use the test fixture as evidence. Do not upload identity documents or personal information. Publication approval is not an ownership or safety guarantee.</p>
                        {p.images.length>0 && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{p.images.map((src,i)=><StayImage key={i} src={src} alt={p.title+' photo '+(i+1)} category={p.category}/>)}</div>}
                        {PILOT_REVIEW_CHECKS.map(check=><label key={check.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={(reviewChecks[p.id]??[]).includes(check.id)} onChange={e=>{const checked=e.target.checked;setReviewChecks(prev=>({...prev,[p.id]:checked?Array.from(new Set([...(prev[p.id]??[]),check.id])):(prev[p.id]??[]).filter(id=>id!==check.id)}));}} className="mt-1 accent-wh-navy"/><span>{check.label}</span></label>)}
                      </fieldset>}
                      {changesId === p.id && (
                        <div className="pt-3 border-t border-wh-border flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={changesNote}
                            onChange={(e) => setChangesNote(e.target.value)}
                            placeholder="Note for host (what needs to be updated)..."
                            className="flex-1 px-3.5 py-2 rounded-xl border border-wh-border text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRequestChanges(p.id, p.title)}
                            className="px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                          >
                            Send note to host
                          </button>
                        </div>
                      )}

                      {rejectId === p.id && (
                        <div className="pt-3 border-t border-wh-border flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Reason for rejection (recorded in audit log)..."
                            className="flex-1 px-3.5 py-2 rounded-xl border border-wh-border text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleReject(p.id, p.title)}
                            className="px-4 py-2 rounded-full bg-wh-error text-wh-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'properties' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  All properties
                </h2>
                <input
                  type="search"
                  value={searchProp}
                  onChange={(e) => setSearchProp(e.target.value)}
                  placeholder="Filter by title, city, or status..."
                  className="px-4 py-2 rounded-full border border-wh-border text-xs w-64"
                />
              </div>

              <div className="border border-wh-border rounded-2xl overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
                    <tr>
                      <th className="py-3 px-4 text-start">Listing</th>
                      <th className="py-3 px-4 text-start">Status</th>
                      <th className="py-3 px-4 text-center">Select</th>
                      <th className="py-3 px-4 text-end">Nightly</th>
                      <th className="py-3 px-4 text-end">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-wh-border">
                    {filteredProps.slice(0, 40).map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <Link
                            href={`/stays/${p.slug}`}
                            className="font-semibold text-wh-navy hover:text-wh-coral"
                          >
                            {p.title}
                          </Link>
                          <div className="text-xs text-wh-muted">
                            {p.city}, {p.country}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold uppercase text-wh-navy whitespace-nowrap">
                          {p.status.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              updatePropertyOverride(
                                p.id,
                                { selected: !p.selected },
                                {
                                  actor: actorName,
                                  action: p.selected
                                    ? 'Removed from WonderHost Select'
                                    : 'Added to WonderHost Select',
                                  details: p.title,
                                },
                                true
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
                              p.selected
                                ? 'bg-wh-navy text-wh-white border-wh-navy'
                                : 'border-wh-border text-wh-muted'
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            <span>{p.selected ? 'Select' : 'Standard'}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-end tabular-nums">
                          {formatPrice(p.baseNightlyMinor, p.currencyCode)}
                        </td>
                        <td className="py-3 px-4 text-end space-x-2 whitespace-nowrap">
                          {p.status !== 'published' && (
                            <button
                              type="button"
                              onClick={() => appMode==='connected'?setTab('approvals'):void handleApprove(p.id,p.title)}
                              className="px-3 py-1 rounded-full bg-wh-success text-wh-white text-xs font-semibold cursor-pointer"
                            >
                              {appMode==='connected'?'Review in queue':t('approveAction')}
                            </button>
                          )}
                          {p.status !== 'suspended' && (
                            <button
                              type="button"
                              onClick={() => handleSuspend(p.id, p.title)}
                              className="px-3 py-1 rounded-full border border-wh-border text-wh-navy text-xs font-semibold cursor-pointer"
                            >
                              {t('suspendAction')}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'reservations' && (
            <div className="border border-wh-border rounded-2xl overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
                  <tr>
                    <th className="py-3 px-4 text-start">Property</th>
                    <th className="py-3 px-4 text-start">Guest</th>
                    <th className="py-3 px-4 text-start">Dates</th>
                    <th className="py-3 px-4 text-start">Status</th>
                    <th className="py-3 px-4 text-end">Quote</th>
                    <th className="py-3 px-4 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wh-border tabular-nums">
                  {reservations.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-medium text-wh-navy">{r.propertyTitle}</td>
                      <td className="py-3 px-4 text-wh-muted">{r.guestName}</td>
                      <td className="py-3 px-4 text-xs text-wh-muted">
                        {r.checkIn} → {r.checkOut}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold uppercase">{r.status}</td>
                      <td className="py-3 px-4 text-end font-semibold">
                        {formatPrice(r.totalMinor, r.currencyCode)}
                      </td>
                      <td className="py-3 px-4 text-end">
                        {(r.status === 'pending' ||
                          r.status === 'accepted' ||
                          r.status === 'confirmed') && (
                          <button
                            type="button"
                            onClick={() =>
                              transitionReservation(r.id, 'cancelled', actorName)
                            }
                            className="px-3 py-1 rounded-full border border-wh-error text-wh-error text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Reported reviews queue ({reportedReviews.length})
                </h2>
                {reportedReviews.length === 0 ? (
                  <p className="text-sm text-wh-muted">No reported reviews awaiting moderation.</p>
                ) : (
                  reportedReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="border border-wh-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-wh-warning">
                          {rev.reportReason || 'Flagged review'}
                        </div>
                        <div className="text-sm font-semibold text-wh-navy">
                          {rev.authorName} ({rev.authorLocation}) · Property {rev.propertyId}
                        </div>
                        <p className="text-sm text-wh-muted">{rev.comment}</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => resolveReportedReview(rev.id, 'dismiss', actorName)}
                          className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold cursor-pointer"
                        >
                          Dismiss flag
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveReportedReview(rev.id, 'remove', actorName)}
                          className="px-4 py-2 rounded-full bg-wh-error text-wh-white text-xs font-semibold cursor-pointer"
                        >
                          Remove review
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-4 pt-4 border-t border-wh-border">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Contact inquiries ({contactInquiries.length})
                </h2>
                {contactInquiries.length === 0 ? (
                  <p className="text-sm text-wh-muted">
                    No contact form submissions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {contactInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="border border-wh-border rounded-2xl p-4 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-wh-navy">
                            {inq.name} ({inq.email})
                          </span>
                          <span className="text-wh-muted tabular-nums">
                            {inq.createdAt.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-wh-navy pt-1">{inq.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'plans' && (
            <div className="space-y-4">
              {appMode==='connected' && <p className="text-xs text-wh-muted">Plan configuration is read-only until subscription management is activated.</p>}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-wh-muted">
                  Configure provisional host plans and commission percentages. {t('pricingProvisionalNote')}
                </p>
                <button
                  type="button"
                  disabled={appMode==='connected'}
                  onClick={() => {
                    updatePlatformSettings({ plans: activePlansDraft }, actorName);
                    setPlansDraft(null);
                  }}
                  className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                >
                  Save plan configuration
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activePlansDraft.map((plan, idx) => (
                  <div key={plan.id} className="rounded-2xl border border-wh-border p-6 space-y-4">
                    <div className="font-serif-display text-2xl font-bold text-wh-navy">
                      {plan.name}
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="block space-y-1">
                        <span className="font-semibold text-wh-navy">Commission (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={40}
                          value={plan.commissionPercent}
                              disabled={appMode==='connected'}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setPlansDraft(
                              activePlansDraft.map((item, i) =>
                                i === idx ? { ...item, commissionPercent: val } : item
                              )
                            );
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-wh-border tabular-nums"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-semibold text-wh-navy">Max properties</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={plan.maxProperties}
                              disabled={appMode==='connected'}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setPlansDraft(
                              activePlansDraft.map((item, i) =>
                                i === idx ? { ...item, maxProperties: val } : item
                              )
                            );
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-wh-border tabular-nums"
                        />
                      </label>
                    </div>
                    <div className="text-xs text-wh-muted tabular-nums">
                      Monthly: {formatPrice(plan.monthlyPriceMinorUsd, 'USD')} · Annual:{' '}
                      {formatPrice(plan.annualPriceMinorUsd, 'USD')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'currencies' && (
            <div className="space-y-6">
              {appMode==='connected' && <p className="text-xs text-wh-muted">New listings always require review. Other marketplace settings are stored in Supabase.</p>}
              <div className="border border-wh-border rounded-2xl p-5 space-y-4">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Marketplace rules &amp; banner
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center justify-between p-3.5 rounded-xl border border-wh-border cursor-pointer">
                    <span className="font-semibold text-wh-navy">
                      Require admin approval for new listings
                    </span>
                    <input
                      type="checkbox"
                      checked={platformSettings.requireListingApproval}
                              disabled={appMode==='connected'}
                      onChange={(e) =>
                        updatePlatformSettings(
                          { requireListingApproval: e.target.checked },
                          actorName
                        )
                      }
                      className="w-4 h-4 accent-wh-navy"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3.5 rounded-xl border border-wh-border cursor-pointer">
                    <span className="font-semibold text-wh-navy">
                      Allow instant booking requests
                      {appMode==='connected'&&<span className="block text-xs font-normal text-wh-muted">Disabled during the controlled pilot.</span>}
                    </span>
                    <input
                      type="checkbox"
                      checked={appMode==='connected'?false:platformSettings.allowInstantBooking}
                      disabled={appMode==='connected'}
                      aria-label="Allow instant booking requests"
                      onChange={(e) =>
                        updatePlatformSettings(
                          { allowInstantBooking: e.target.checked },
                          actorName
                        )
                      }
                      className="w-4 h-4 accent-wh-navy"
                    />
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={activeBannerDraft}
                    onChange={(e) => setBannerDraft(e.target.value)}
                    placeholder="Optional top-of-site notice banner (leave empty to hide)..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-wh-border text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updatePlatformSettings(
                        { maintenanceBanner: activeBannerDraft.trim() },
                        actorName
                      );
                      setBannerDraft(null);
                    }}
                    className="px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                  >
                    Save banner
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-wh-muted">{DEMO_RATES_NOTE}</p>
                <div className="border border-wh-border rounded-2xl overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
                      <tr>
                        <th className="py-3 px-4 text-start">Code</th>
                        <th className="py-3 px-4 text-start">Currency</th>
                        <th className="py-3 px-4 text-end">Reference rate vs USD</th>
                        <th className="py-3 px-4 text-end">Enabled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-wh-border tabular-nums">
                      {CURRENCY_LIST.map((c) => {
                        const enabled = platformSettings.enabledCurrencies.includes(c.code);
                        return (
                          <tr key={c.code}>
                            <td className="py-3 px-4 font-semibold text-wh-navy">{c.code}</td>
                            <td className="py-3 px-4 text-wh-muted">
                              {c.name} ({c.symbol})
                            </td>
                            <td className="py-3 px-4 text-end">{c.demoRateFromUsd}</td>
                            <td className="py-3 px-4 text-end">
                              <button
                                type="button"
                                disabled={appMode==='connected' && c.code==='USD'}
                        onClick={() => handleToggleCurrency(c.code)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                  enabled
                                    ? 'bg-wh-success/15 text-wh-success'
                                    : 'bg-wh-cream text-wh-muted border border-wh-border'
                                }`}
                              >
                                {enabled ? 'Active' : 'Disabled'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border border-wh-border rounded-2xl p-5 space-y-2">
                <h3 className="font-semibold text-sm text-wh-navy">Featured destinations</h3>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_DESTINATIONS.map((d) => (
                    <span
                      key={d.city}
                      className="px-3 py-1.5 rounded-full bg-wh-cream border border-wh-border text-xs text-wh-navy"
                    >
                      {d.city}, {d.country}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-8">
              <div className="space-y-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Registered accounts ({users.length})
                </h2>
                <div className="border border-wh-border rounded-2xl overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
                      <tr>
                        <th className="py-3 px-4 text-start">Name</th>
                        <th className="py-3 px-4 text-start">Email</th>
                        <th className="py-3 px-4 text-start">Role</th>
                        <th className="py-3 px-4 text-start">Status</th>
                        <th className="py-3 px-4 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-wh-border">
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td className="py-3 px-4 font-semibold text-wh-navy">{u.name}</td>
                          <td className="py-3 px-4 text-xs text-wh-muted">{u.email}</td>
                          <td className="py-3 px-4">
                            <select
                              value={u.role}
                              disabled={appMode==='connected' && (u.role==='admin' || u.id===user?.id)}
                              onChange={(e) => {
                                const nextRole = e.target.value as UserRole;
                                updateUserStatusOrRole(
                                  u.id,
                                  {
                                    role: nextRole,
                                    roles:
                                      nextRole === 'admin'
                                        ? ['traveler', 'host', 'admin']
                                        : nextRole === 'host'
                                        ? ['traveler', 'host']
                                        : ['traveler'],
                                  },
                                  actorName
                                );
                              }}
                              className="px-2.5 py-1 rounded-full border border-wh-border text-xs bg-wh-white"
                            >
                              <option value="traveler">traveler</option>
                              <option value="host">host</option>
                              {(appMode!=='connected' || u.role==='admin') && <option value="admin">admin</option>}
                            </select>
                          </td>
                          <td className="py-3 px-4 text-xs uppercase font-semibold">
                            {u.status ?? 'active'}
                          </td>
                          <td className="py-3 px-4 text-end">
                            <button
                              type="button"
                              disabled={appMode==='connected' && (u.role==='admin' || u.id===user?.id)}
                              onClick={() =>
                                updateUserStatusOrRole(
                                  u.id,
                                  {
                                    status: u.status === 'suspended' ? 'active' : 'suspended',
                                  },
                                  actorName
                                )
                              }
                              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                u.status === 'suspended'
                                  ? 'bg-wh-success text-wh-white'
                                  : 'border border-wh-error text-wh-error'
                              }`}
                            >
                              {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Host storefronts ({hosts.length})
                </h2>
                <div className="border border-wh-border rounded-2xl overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
                      <tr>
                        <th className="py-3 px-4 text-start">Host</th>
                        <th className="py-3 px-4 text-start">Location</th>
                        <th className="py-3 px-4 text-start">Plan</th>
                        <th className="py-3 px-4 text-center">Verified</th>
                        <th className="py-3 px-4 text-end">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-wh-border">
                      {hosts.map((h) => (
                        <tr key={h.id}>
                          <td className="py-3 px-4">
                            <Link
                              href={`/hosts/${h.slug}`}
                              className="font-semibold text-wh-navy hover:text-wh-coral"
                            >
                              {h.name}
                            </Link>
                          </td>
                          <td className="py-3 px-4 text-wh-muted">
                            {h.city}, {h.country}
                          </td>
                          <td className="py-3 px-4 text-xs uppercase font-semibold">{h.planId}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateHostProfile(
                                  h.id,
                                  { verifiedDemo: !h.verifiedDemo },
                                  actorName
                                )
                              }
                              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                h.verifiedDemo
                                  ? 'bg-wh-navy text-wh-white'
                                  : 'border border-wh-border text-wh-muted'
                              }`}
                            >
                              {h.verifiedDemo ? 'Verified' : 'Standard'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-end">
                            <button
                              type="button"
                              onClick={() =>
                                updateHostProfile(
                                  h.id,
                                  {
                                    status: h.status === 'suspended' ? 'active' : 'suspended',
                                  },
                                  actorName
                                )
                              }
                              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                h.status === 'suspended'
                                  ? 'bg-wh-success text-wh-white'
                                  : 'border border-wh-error text-wh-error'
                              }`}
                            >
                              {h.status === 'suspended' ? 'Restore' : 'Suspend'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-3">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                Moderation &amp; activity audit log
              </h2>
              <div className="border border-wh-border rounded-2xl divide-y divide-wh-border">
                {auditLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-wh-navy">{entry.action}</span>
                      <span className="text-wh-muted"> · {entry.targetLabel} · </span>
                      <span className="text-wh-navy">{entry.details}</span>
                    </div>
                    <div className="text-wh-muted tabular-nums shrink-0">
                      {entry.actor} · {entry.timestamp.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
