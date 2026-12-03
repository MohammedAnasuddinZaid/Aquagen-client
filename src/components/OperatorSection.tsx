import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { SITE_ASSETS } from '../config/siteConfig.ts';
import type { EnquiryType } from '../config/siteConfig.ts';
import { OPERATOR_BENEFITS } from '../data/siteContent.ts';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE, clipRevealVariant } from '../motion/variants.ts';
import { Button } from './Button.tsx';
import { MediaFrame } from './MediaFrame.tsx';
import { SectionHeading } from './SectionHeading.tsx';

interface OperatorSectionProps {
  onRequestBriefing: (type: EnquiryType) => void;
}

export function OperatorSection({ onRequestBriefing }: OperatorSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { isDesktop } = useMotionCapabilities();
  const visualRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: visualRef,
    offset: ['start end', 'end start'],
  });

  const imageScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.06, 1.0, 1.06]);
  const enableDesktopParallax = isDesktop && !prefersReducedMotion;

  return (
    <section
      id="operators"
      className="scroll-mt-24 border-t border-slate-200/80 bg-[#F7F9FC] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Editorial Benefits */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <SectionHeading
                eyebrow="For Data Center Operators & Builders"
                title="Unlock Capacity. Discover Deployment-Ready Innovation."
                subtitle="Access a curated pipeline of specialist technologies aligned with the thermal, energy, water, and operational constraints of your infrastructure projects."
              />

              <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
                {OPERATOR_BENEFITS.map((benefit, index) => (
                  <motion.article
                    key={benefit.index}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: isDesktop ? 0.45 : 0.34,
                      delay: prefersReducedMotion ? 0 : index * 0.06,
                      ease: ARCHITECTURAL_EASE,
                    }}
                    className="py-6 sm:py-7"
                  >
                    <div className="flex items-start gap-4 sm:gap-6">
                      <span className="mt-0.5 font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">
                        {benefit.index}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold tracking-tight text-[#0B1424]">
                          {benefit.title}
                        </h3>
                        <p className="mt-2 text-[15px] leading-[1.65] text-slate-600">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <Button
                variant="primary"
                onClick={() => onRequestBriefing('Data Center Operator / Builder')}
                className="w-full sm:w-auto"
              >
                <span>Request a Strategic Briefing</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="text-xs leading-relaxed text-slate-500 max-w-xs">
                All introduced technologies remain subject to technical validation and site-specific
                engineering assessment.
              </p>
            </div>
          </div>

          {/* Right Column: Supporting Infrastructure Visual with Clip-Path Reveal & Desktop Parallax */}
          <motion.div
            ref={visualRef}
            variants={clipRevealVariant}
            initial={prefersReducedMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="lg:col-span-5"
          >
            <div className="group relative h-full min-h-[390px] lg:min-h-full overflow-hidden rounded-2xl border border-slate-200 bg-[#061021] shadow-lg shadow-[#0A1930]/10">
              <motion.div
                style={enableDesktopParallax ? { scale: imageScale } : undefined}
                className="h-full w-full"
              >
                <MediaFrame
                  src={SITE_ASSETS.networkEquipment}
                  alt="Modern data center network and infrastructure interconnect hardware"
                  className="h-full w-full"
                  imgClassName="object-[50%_40%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                />
              </motion.div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#061021]/90 via-[#061021]/40 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <div className="glass-surface-dark rounded-xl p-5 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                    Site-Constraint Alignment
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                    Brownfield retrofit compatibility{' '}
                    <span aria-hidden="true" className="mx-1 text-sky-400">
                      ·
                    </span>{' '}
                    Zero-water heat rejection{' '}
                    <span aria-hidden="true" className="mx-1 text-sky-400">
                      ·
                    </span>{' '}
                    Bankable CapEx / OpEx evaluation
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
