import { ArrowLeftRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { SITE_ASSETS } from '../config/siteConfig.ts';
import { INNOVATOR_CHALLENGES, OPERATOR_CHALLENGES } from '../data/siteContent.ts';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE } from '../motion/variants.ts';
import { GlassSpotlightCard } from './GlassSpotlightCard.tsx';
import { MediaFrame } from './MediaFrame.tsx';
import { SectionHeading } from './SectionHeading.tsx';

export function CommercialDivideSection() {
  const prefersReducedMotion = useReducedMotion();
  const { isPageVisible } = useMotionCapabilities();
  const shouldAnimateFlow = !prefersReducedMotion && isPageVisible;

  return (
    <section
      id="divide"
      className="relative scroll-mt-24 overflow-hidden bg-[#061021] py-20 sm:py-28 text-white"
    >
      {/* Subtle atmospheric light diffusion */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(29, 78, 216, 0.22), transparent 45%), radial-gradient(circle at 80% 80%, rgba(14, 165, 233, 0.14), transparent 45%)',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            tone="dark"
            eyebrow="The Commercial Divide"
            title="Two Sides of the Infrastructure Bottleneck."
            subtitle="Urgent site-level constraints on one side, and deep-tech engineering solutions on the other — separated by enterprise procurement friction."
          />
          <p className="max-w-sm text-xs leading-relaxed text-slate-400">
            Constraint profiles vary across facilities, utility corridors, and regional markets.
          </p>
        </div>

        {/* Animated SVG Energy & Origination Bridge */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: ARCHITECTURAL_EASE }}
          className="mt-12 hidden lg:flex items-center justify-center gap-4"
        >
          <svg className="h-3 flex-1" viewBox="0 0 300 12" fill="none" aria-hidden="true">
            <path d="M0 6H300" stroke="rgba(56, 189, 248, 0.22)" strokeWidth="1.5" />
            <path
              d="M0 6H300"
              stroke="#38BDF8"
              strokeWidth="1.5"
              className={shouldAnimateFlow ? 'flow-line-animated' : ''}
            />
          </svg>

          <div className="glass-surface-dark inline-flex items-center gap-2.5 rounded-full px-5 py-2 text-xs font-semibold tracking-wide text-slate-100">
            <ArrowLeftRight className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Aquagen Commercial Origination Bridge</span>
          </div>

          <svg className="h-3 flex-1" viewBox="0 0 300 12" fill="none" aria-hidden="true">
            <path d="M0 6H300" stroke="rgba(56, 189, 248, 0.22)" strokeWidth="1.5" />
            <path
              d="M300 6H0"
              stroke="#38BDF8"
              strokeWidth="1.5"
              className={shouldAnimateFlow ? 'flow-line-animated' : ''}
            />
          </svg>
        </motion.div>

        <div className="mt-8 lg:mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {/* Card 1: The Operator Challenge */}
          <GlassSpotlightCard tone="frosted-dark" delayIndex={0} className="flex flex-col">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
              <MediaFrame
                src={SITE_ASSETS.serverRack}
                alt="High-density server racks facing cooling and power constraints"
                className="h-full w-full"
                imgClassName="object-[50%_38%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A1930] via-[#0A1930]/35 to-[#0B3B8C]/10"
              />
              <div className="absolute bottom-4 left-6 right-6 flex items-baseline justify-between">
                <span className="font-mono text-xs text-sky-300 tabular-nums">01</span>
                <span className="text-xs text-slate-200">Data Center Operators & Builders</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                The Operator Challenge
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Facility teams navigating physical capacity ceilings and long supply timelines may
                encounter:
              </p>
              <ul className="mt-6 space-y-3.5 text-sm sm:text-[15px] leading-relaxed text-slate-200">
                {OPERATOR_CHALLENGES.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </GlassSpotlightCard>

          {/* Card 2: The Innovator Challenge */}
          <GlassSpotlightCard tone="frosted-dark" delayIndex={1} className="flex flex-col">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
              <MediaFrame
                src={SITE_ASSETS.networkEquipment}
                alt="High-speed network and infrastructure hardware"
                className="h-full w-full"
                imgClassName="object-[50%_42%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A1930] via-[#0A1930]/35 to-[#0B3B8C]/10"
              />
              <div className="absolute bottom-4 left-6 right-6 flex items-baseline justify-between">
                <span className="font-mono text-xs text-sky-300 tabular-nums">02</span>
                <span className="text-xs text-slate-200">Technology Innovators & Suppliers</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                The Innovator Challenge
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Breakthrough engineering organizations expanding into enterprise infrastructure often
                face:
              </p>
              <ul className="mt-6 space-y-3.5 text-sm sm:text-[15px] leading-relaxed text-slate-200">
                {INNOVATOR_CHALLENGES.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </GlassSpotlightCard>
        </div>
      </div>
    </section>
  );
}
