import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Phone,
  SearchCheck,
} from 'lucide-react';
import { CONTACT_DETAILS } from '../config/siteConfig.ts';
import type { EnquiryRegion, EnquiryType } from '../config/siteConfig.ts';
import { checkEnquiryStatus } from '../services/contactService.ts';
import type { EnquiryStatusLookupResult } from '../services/contactService.ts';
import { Button } from './Button.tsx';
import { ContactForm } from './ContactForm.tsx';
import type { ConfiguredScopeNote } from './ContactForm.tsx';
import { SectionHeading } from './SectionHeading.tsx';

interface ContactSectionProps {
  preselectedEnquiryType: EnquiryType | '';
  preselectedRegion?: EnquiryRegion | '';
  configuredScope?: ConfiguredScopeNote | null;
}

function formatStatusLabel(rawStatus: string): string {
  switch (rawStatus) {
    case 'accepted':
      return 'Recorded / Accepted';
    case 'notified':
      return 'Advisory Team Notified';
    case 'in_review':
      return 'Under Advisory Review';
    case 'qualified':
      return 'Commercial Alignment Qualified';
    case 'retry_scheduled':
      return 'Notification Retry Scheduled';
    case 'requires_manual_followup':
      return 'Queued for Direct Review';
    case 'archived':
      return 'Archived';
    default:
      return rawStatus;
  }
}

export function ContactSection({
  preselectedEnquiryType,
  preselectedRegion = '',
  configuredScope = null,
}: ContactSectionProps) {
  const [activeTab, setActiveTab] = useState<'new' | 'status'>('new');
  const [lookupReference, setLookupReference] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<EnquiryStatusLookupResult | null>(null);

  const handleStatusCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lookupLoading) return;

    setLookupLoading(true);
    setLookupResult(null);
    const res = await checkEnquiryStatus({
      reference: lookupReference,
      email: lookupEmail,
    });
    setLookupLoading(false);
    setLookupResult(res);
  };

  return (
    <section
      id="contact"
      className="scroll-mt-24 border-t border-slate-200/80 bg-[#F7F9FC] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left Column: Direct Advisory Contact Info */}
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Contact & Strategic Briefing"
              title="Let's Discuss Your Next Infrastructure Opportunity."
              subtitle="Whether you're developing a breakthrough infrastructure technology or planning your next data center deployment, Aquagen welcomes relevant commercial enquiries."
            />

            <dl className="mt-10 space-y-6 border-t border-slate-200 pt-8">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1D4ED8]">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Email
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={`mailto:${CONTACT_DETAILS.email}`}
                      className="text-sm sm:text-base font-semibold text-[#0B1424] hover:text-[#1D4ED8] transition-colors underline decoration-slate-300 underline-offset-4"
                    >
                      {CONTACT_DETAILS.email}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1D4ED8]">
                  <Linkedin className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                    LinkedIn
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={CONTACT_DETAILS.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm sm:text-base font-semibold text-[#0B1424] hover:text-[#1D4ED8] transition-colors underline decoration-slate-300 underline-offset-4"
                    >
                      Aquagen Company Page
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Telephone
                  </dt>
                  <dd className="mt-1 text-sm text-slate-500">
                    {CONTACT_DETAILS.telephonePlaceholder}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Office Address
                  </dt>
                  <dd className="mt-1 text-sm text-slate-500">
                    {CONTACT_DETAILS.officeAddressPlaceholder}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Right Column: Enquiry Card + Reference Tracker */}
          <div className="lg:col-span-7">
            <div className="glass-surface-light rounded-2xl p-6 sm:p-8 lg:p-10">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
                <div
                  role="tablist"
                  aria-label="Enquiry actions"
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'new'}
                    onClick={() => setActiveTab('new')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      activeTab === 'new'
                        ? 'bg-white text-[#0B1424] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1424]'
                    }`}
                  >
                    New Enquiry
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'status'}
                    onClick={() => setActiveTab('status')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      activeTab === 'status'
                        ? 'bg-white text-[#0B1424] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1424]'
                    }`}
                  >
                    Check Reference Status
                  </button>
                </div>

                <span className="text-xs text-slate-500">
                  {activeTab === 'new' ? 'Encrypted HTTPS Submission' : 'Verified Reference Lookup'}
                </span>
              </div>

              {activeTab === 'new' ? (
                <ContactForm
                  preselectedEnquiryType={preselectedEnquiryType}
                  preselectedRegion={preselectedRegion}
                  configuredScope={configuredScope}
                />
              ) : (
                <form onSubmit={handleStatusCheck} noValidate className="space-y-5">
                  <p className="text-sm leading-relaxed text-slate-600">
                    Enter your submission Reference ID and matching Business Email to verify real-time
                    persistence and advisory review status.
                  </p>

                  {lookupResult ? (
                    lookupResult.success && lookupResult.enquiry ? (
                      <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 text-sm text-[#0B1424]"
                      >
                        <div className="flex items-center gap-2.5 font-semibold text-emerald-900">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                          <span>Enquiry Verified</span>
                        </div>
                        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <dt className="text-slate-500">Reference ID</dt>
                            <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                              {lookupResult.enquiry.reference}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Workflow Status</dt>
                            <dd className="mt-0.5 font-semibold text-[#1D4ED8]">
                              {formatStatusLabel(lookupResult.enquiry.processingStatus)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Enquiry Track</dt>
                            <dd className="mt-0.5 font-medium">{lookupResult.enquiry.enquiryType}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Email Dispatch</dt>
                            <dd className="mt-0.5 font-medium capitalize">
                              {lookupResult.enquiry.emailDeliveryStatus}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Submitted (UTC)</dt>
                            <dd className="mt-0.5 font-mono tabular-nums">
                              {new Date(lookupResult.enquiry.submittedAt).toLocaleString('en-US', {
                                timeZone: 'UTC',
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Last Updated (UTC)</dt>
                            <dd className="mt-0.5 font-mono tabular-nums">
                              {new Date(lookupResult.enquiry.updatedAt).toLocaleString('en-US', {
                                timeZone: 'UTC',
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    ) : (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-950"
                      >
                        <div className="flex items-start gap-2.5">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                          <p>{lookupResult.message || 'Unable to verify enquiry status.'}</p>
                        </div>
                      </div>
                    )
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="status-reference-input"
                        className="block text-sm font-semibold text-[#0B1424]"
                      >
                        Reference ID
                      </label>
                      <input
                        id="status-reference-input"
                        type="text"
                        value={lookupReference}
                        onChange={(e) => setLookupReference(e.target.value)}
                        placeholder="AQG-20261203-AB12CD"
                        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-sm text-[#0B1424] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="status-email-input"
                        className="block text-sm font-semibold text-[#0B1424]"
                      >
                        Business Email
                      </label>
                      <input
                        id="status-email-input"
                        type="email"
                        value={lookupEmail}
                        onChange={(e) => setLookupEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0B1424] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                    </div>
                  </div>

                  <Button type="submit" variant="primary" disabled={lookupLoading}>
                    {lookupLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Checking Status...</span>
                      </>
                    ) : (
                      <>
                        <SearchCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Verify Enquiry Status</span>
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
