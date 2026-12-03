import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import {
  downloadAdminCsv,
  fetchAdminAuditTrail,
  fetchAdminEnquiries,
  getAdminAuthStatus,
  loginAdmin,
  retryAdminEnquiryEmail,
  setupAdminPasscode,
  updateAdminEnquiry,
} from '../services/adminService.ts';
import type {
  AdminAuditEntry,
  AdminAuthStatus,
  AdminEnquiryRecord,
  AdminSummaryStats,
} from '../services/adminService.ts';
import { Button } from './Button.tsx';

interface AdvisoryDeskModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const WORKFLOW_OPTIONS = [
  { value: 'accepted', label: 'Accepted' },
  { value: 'notified', label: 'Notified' },
  { value: 'in_review', label: 'In Review' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'retry_scheduled', label: 'Retry Scheduled' },
  { value: 'requires_manual_followup', label: 'Manual Follow-Up' },
  { value: 'archived', label: 'Archived' },
] as const;

export function AdvisoryDeskModal({ isOpen, onClose }: AdvisoryDeskModalProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  // Held strictly in React state memory — never persisted to localStorage/sessionStorage
  const [token, setToken] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<AdminEnquiryRecord[]>([]);
  const [summary, setSummary] = useState<AdminSummaryStats | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [auditEntries, setAuditEntries] = useState<AdminAuditEntry[]>([]);
  const [editStatus, setEditStatus] = useState('accepted');
  const [editNotes, setEditNotes] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  const loadAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const status = await getAdminAuthStatus();
      setAuthStatus(status);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loadEnquiries = useCallback(
    async (activeToken: string, statusVal: string, searchVal: string) => {
      setListLoading(true);
      setListError('');
      try {
        const res = await fetchAdminEnquiries(activeToken, {
          status: statusVal,
          search: searchVal,
        });
        setEnquiries(res.items);
        setSummary(res.summary);
        if (res.items.length > 0 && !res.items.some((item) => item.reference === selectedRef)) {
          setSelectedRef(res.items[0].reference);
        } else if (res.items.length === 0) {
          setSelectedRef(null);
        }
      } catch (err) {
        setListError(err instanceof Error ? err.message : 'Unable to load enquiries.');
      } finally {
        setListLoading(false);
      }
    },
    [selectedRef]
  );

  useEffect(() => {
    if (!isOpen) return;
    loadAuthStatus();
  }, [isOpen, loadAuthStatus]);

  useEffect(() => {
    if (!isOpen || !token) return;
    loadEnquiries(token, statusFilter, searchQuery);
  }, [isOpen, token, statusFilter, searchQuery, loadEnquiries]);

  const selectedEnquiry =
    enquiries.find((item) => item.reference === selectedRef) ?? enquiries[0] ?? null;

  useEffect(() => {
    if (!selectedEnquiry || !token) {
      setAuditEntries([]);
      return;
    }
    setEditStatus(selectedEnquiry.processingStatus);
    setEditNotes(selectedEnquiry.advisoryNotes ?? '');
    fetchAdminAuditTrail(token, selectedEnquiry.reference)
      .then(setAuditEntries)
      .catch(() => setAuditEntries([]));
  }, [selectedEnquiry, token]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const res = authStatus?.requiresSetup
        ? await setupAdminPasscode(passcode)
        : await loginAdmin(passcode);

      if (!res.success || !res.token) {
        if ('requiresSetup' in res && res.requiresSetup) {
          await loadAuthStatus();
        }
        setAuthError(res.message || 'Authentication failed.');
        return;
      }

      setToken(res.token);
      setPasscode('');
      await loadAuthStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveWorkflow = async () => {
    if (!token || !selectedEnquiry) return;
    setActionBusy(true);
    setActionNotice('');
    try {
      const updated = await updateAdminEnquiry(token, selectedEnquiry.reference, {
        processingStatus: editStatus,
        advisoryNotes: editNotes,
      });
      setEnquiries((prev) =>
        prev.map((item) => (item.reference === updated.reference ? updated : item))
      );
      setActionNotice(`Saved updates for ${updated.reference}.`);
      const entries = await fetchAdminAuditTrail(token, updated.reference);
      setAuditEntries(entries);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRetryEmail = async () => {
    if (!token || !selectedEnquiry) return;
    setActionBusy(true);
    setActionNotice('');
    try {
      const res = await retryAdminEnquiryEmail(token, selectedEnquiry.reference);
      if (res.enquiry) {
        setEnquiries((prev) =>
          prev.map((item) => (item.reference === res.enquiry!.reference ? res.enquiry! : item))
        );
      }
      setActionNotice(
        res.sent
          ? `Notification sent for ${selectedEnquiry.reference}.`
          : res.message || 'Email retry did not succeed.'
      );
      const entries = await fetchAdminAuditTrail(token, selectedEnquiry.reference);
      setAuditEntries(entries);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Unable to send notification.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;
    try {
      const csvText = await downloadAdminCsv(token, {
        status: statusFilter,
        search: searchQuery,
      });
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `aquagen-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'CSV export failed.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="advisory-desk-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061021]/75 p-4 backdrop-blur-xs"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0B1424] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-[#0A1930] px-6 py-4 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
              Aquagen Operations
            </p>
            <h2 id="advisory-desk-title" className="font-display text-lg font-bold">
              Advisory Enquiry Desk
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {token ? (
              <button
                type="button"
                onClick={() => {
                  setToken(null);
                  setEnquiries([]);
                  setActionNotice('');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Advisory Desk"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!token ? (
          <div className="mx-auto my-10 w-full max-w-md px-6">
            <div className="rounded-2xl border border-slate-200 bg-[#F7F9FC] p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-[#1D4ED8]">
                <Lock className="h-5 w-5" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-[#0B1424]">
                  {authStatus?.requiresSetup
                    ? 'Initialize Advisory Passcode'
                    : 'Advisory Desk Sign-In'}
                </h3>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {authStatus?.requiresSetup
                  ? 'Set an initial passcode (minimum 8 characters) to claim the Advisory Desk on this instance, or configure ADMIN_PASSCODE in environment secrets.'
                  : 'Enter your Advisory Desk passcode to review enquiries, update triage status, and export records.'}
              </p>

              {authError ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              ) : null}

              <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="advisory-passcode-input"
                    className="block text-xs font-semibold text-[#0B1424]"
                  >
                    {authStatus?.requiresSetup ? 'Create Passcode' : 'Passcode'}
                  </label>
                  <input
                    id="advisory-passcode-input"
                    type="password"
                    required
                    minLength={authStatus?.requiresSetup ? 8 : 1}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder={
                      authStatus?.requiresSetup ? 'Minimum 8 characters' : 'Enter passcode'
                    }
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0B1424] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <Button type="submit" variant="primary" disabled={authLoading} className="w-full">
                  {authLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Verifying...</span>
                    </>
                  ) : authStatus?.requiresSetup ? (
                    'Set Passcode & Open Desk'
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Summary Metrics Strip */}
            {summary ? (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-px border-b border-slate-200 bg-slate-200 text-center">
                {[
                  { label: 'Total Enquiries', value: summary.total },
                  { label: 'Notified', value: summary.notified },
                  { label: 'In Review', value: summary.inReview },
                  { label: 'Qualified', value: summary.qualified },
                  { label: 'Retry Queue', value: summary.retryScheduled },
                  { label: 'Follow-Up', value: summary.requiresFollowup },
                ].map((stat) => (
                  <div key={stat.label} className="bg-[#F7F9FC] px-3 py-2.5">
                    <p className="text-[11px] text-slate-500 whitespace-nowrap">{stat.label}</p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#0B1424] tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search reference, company, or email..."
                  aria-label="Search enquiries"
                  className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  {WORKFLOW_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadEnquiries(token, statusFilter, searchQuery)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1930] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {listError ? (
              <div className="p-6 text-sm text-red-700">{listError}</div>
            ) : (
              <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 overflow-hidden">
                {/* List */}
                <div className="lg:col-span-5 overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100">
                  {listLoading ? (
                    <div className="flex items-center justify-center p-10 text-xs text-slate-500">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Loading enquiries...
                    </div>
                  ) : enquiries.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No matching enquiries recorded yet.
                    </div>
                  ) : (
                    enquiries.map((item) => {
                      const active = selectedEnquiry?.reference === item.reference;
                      return (
                        <button
                          key={item.reference}
                          type="button"
                          onClick={() => setSelectedRef(item.reference)}
                          className={`w-full px-5 py-4 text-left transition-colors cursor-pointer ${
                            active ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                              {item.reference}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              {item.processingStatus.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="mt-1 font-display text-sm font-bold text-[#0B1424]">
                            {item.company}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {item.fullName} · {item.enquiryType}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Detail */}
                <div className="lg:col-span-7 overflow-y-auto p-6">
                  {selectedEnquiry ? (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                        <div>
                          <p className="font-mono text-xs text-[#1D4ED8] tabular-nums">
                            {selectedEnquiry.reference}
                          </p>
                          <h3 className="mt-1 font-display text-xl font-bold text-[#0B1424]">
                            {selectedEnquiry.company}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {selectedEnquiry.fullName} ({selectedEnquiry.email})
                            {selectedEnquiry.role ? ` · ${selectedEnquiry.role}` : ''}
                          </p>
                        </div>

                        {authStatus?.emailConfigured &&
                        selectedEnquiry.emailDeliveryStatus !== 'sent' ? (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={handleRetryEmail}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1424] hover:border-[#1D4ED8] cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                            <span>Dispatch Email Now</span>
                          </button>
                        ) : null}
                      </div>

                      {selectedEnquiry.technicalContext ? (
                        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs">
                          <p className="font-semibold text-[#1D4ED8]">Configured Scope</p>
                          <p className="mt-1 text-slate-700">{selectedEnquiry.technicalContext}</p>
                        </div>
                      ) : null}

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                          Message
                        </p>
                        <p className="mt-1.5 whitespace-pre-wrap rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 text-sm leading-relaxed text-[#0B1424]">
                          {selectedEnquiry.message}
                        </p>
                      </div>

                      {/* Workflow Controls */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                        <div>
                          <label
                            htmlFor="admin-workflow-status"
                            className="block text-xs font-semibold text-[#0B1424]"
                          >
                            Workflow Status
                          </label>
                          <select
                            id="admin-workflow-status"
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
                          >
                            {WORKFLOW_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="text-xs text-slate-600">
                          <p className="font-semibold text-[#0B1424]">Email Transport Status</p>
                          <p className="mt-2 font-mono tabular-nums">
                            {selectedEnquiry.emailDeliveryStatus} ({selectedEnquiry.attemptCount}{' '}
                            attempts)
                          </p>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-advisory-notes"
                          className="block text-xs font-semibold text-[#0B1424]"
                        >
                          Internal Advisory Notes
                        </label>
                        <textarea
                          id="admin-advisory-notes"
                          rows={3}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Record partner alignment notes or operator follow-up actions..."
                          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Button
                          type="button"
                          variant="primary"
                          disabled={actionBusy}
                          onClick={handleSaveWorkflow}
                        >
                          {actionBusy ? 'Saving...' : 'Save Triage Update'}
                        </Button>

                        {actionNotice ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{actionNotice}</span>
                          </span>
                        ) : null}
                      </div>

                      {auditEntries.length > 0 ? (
                        <div className="border-t border-slate-200 pt-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                            Audit History
                          </p>
                          <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                            {auditEntries.map((entry) => (
                              <li key={entry.id} className="flex justify-between gap-3">
                                <span>
                                  <strong className="text-[#0B1424]">{entry.action}</strong>:{' '}
                                  {entry.detail}
                                </span>
                                <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                                  {new Date(entry.createdAt).toLocaleDateString()}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-500">
                      Select an enquiry record to inspect details.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
