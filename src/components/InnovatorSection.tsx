import { useState } from 'react';
import { ArrowRight, FileCheck2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { EnquiryType } from '../config/siteConfig.ts';
import { INNOVATOR_BENEFITS } from '../data/siteContent.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE } from '../motion/variants.ts';
import { Button } from './Button.tsx';
import { FeatureCard } from './FeatureCard.tsx';
import { SectionHeading } from './SectionHeading.tsx';

interface InnovatorSectionProps {
  onDiscussPartnership: (type: EnquiryType) => void;
}

const PREQUAL_LENSES = [
  {
    id: 'efficiency',
    label: 'Site Efficiency',
    heading: 'PUE & WUE Translation',
    detail:
      'Translating cooling and heat-rejection telemetry into site-level Power Usage Effectiveness and Water Usage Effectiveness metrics relevant to facility engineering teams.',
  },
  {
    id: 'economics',
    label: 'CapEx / OpEx',
    heading: 'Bankable Payback Framing',
    detail:
      'Structuring equipment capital cost, installation scope, and utility savings into clear commercial payback assumptions prior to initial buyer briefings.',
  },
  {
    id: 'readiness',
    label: 'Deployment Fit',
    heading: 'Brownfield & Greenfield Readiness',
    detail:
      'Aligning footprint, rack power density, and commissioning timelines with real substation and mechanical room constraints before technical calls take place.',
  },
] as const;

export function InnovatorSection({ onDiscussPartnership }: InnovatorSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeLensId, setActiveLensId] = useState<(typeof PREQUAL_LENSES)[number]['id']>('efficiency');
  const activeLens = PREQUAL_LENSES.find((lens) => lens.id === activeLensId) ?? PREQUAL_LENSES[0];

  return (
    <section id="innovators" className="scroll-mt-24 bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <SectionHeading
            eyebrow="For Technology Innovators"
            title="Engineered to Break Through. Positioned to Scale."
            subtitle="You build the technology. Aquagen helps build the commercial pathways to deployment."
          />

          <div className="shrink-0">
            <Button
              variant="primary"
              onClick={() => onDiscussPartnership('Technology Innovator / Solution Provider')}
            >
              <span>Discuss a Partnership</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="mt-12 sm:mt-14 grid grid-cols-1 md:grid-cols-2 gap-6">
          {INNOVATOR_BENEFITS.map((benefit, index) => (
            <FeatureCard key={benefit.index} item={benefit} delayIndex={index} />
          ))}
        </div>

        {/* Secondary Feature: Interactive Glass Technical & Financial Pre-Qualification */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.52, ease: ARCHITECTURAL_EASE }}
          className="mt-8 glass-surface-light rounded-2xl p-7 sm:p-9"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 flex items-start gap-4">
              <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1D4ED8]">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B1424]">
                  Technical & Financial Pre-Qualification
                </h3>
                <p className="mt-2 text-[15px] leading-[1.65] text-slate-600">
                  Before initial technical discussions take place, Aquagen helps translate
                  engineering specifications into site-level PUE, WUE, CapEx, OpEx, and payback
                  considerations that infrastructure buyers and MEP stakeholders require.
                </p>
                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  Zero upfront retainers represents Aquagen&rsquo;s stated commercial model for
                  aligned partners; commercial outcomes remain subject to project scope and market
                  conditions.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-slate-200/80 bg-white/85 p-5 sm:p-6">
              <div
                role="tablist"
                aria-label="Pre-qualification dimensions"
                className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1"
              >
                {PREQUAL_LENSES.map((lens) => {
                  const selected = lens.id === activeLensId;
                  return (
                    <button
                      key={lens.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveLensId(lens.id)}
                      className={`relative flex-1 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                        selected ? 'text-[#0B1424]' : 'text-slate-600 hover:text-[#0B1424]'
                      }`}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="prequal-tab-active"
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-white shadow-xs"
                        />
                      ) : null}
                      <span className="relative z-10">{lens.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLens.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: ARCHITECTURAL_EASE }}
                  className="mt-5"
                >
                  <p className="font-display text-base font-bold text-[#0B1424]">
                    {activeLens.heading}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{activeLens.detail}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
