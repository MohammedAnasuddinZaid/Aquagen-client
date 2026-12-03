import { Suspense, lazy, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ABOUT_PILLARS } from '../data/siteContent.ts';
import type { PillarItem } from '../data/siteContent.ts';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE, dividerGrowVariant } from '../motion/variants.ts';
import type { TwinLayerFocus } from './InfrastructureTwinCanvas.tsx';
import { PillarCard } from './PillarCard.tsx';
import { SectionHeading } from './SectionHeading.tsx';

const InfrastructureTwinCanvas = lazy(() =>
  import('./InfrastructureTwinCanvas.tsx').then((m) => ({ default: m.InfrastructureTwinCanvas }))
);

const LAYER_TABS: { id: TwinLayerFocus; label: string }[] = [
  { id: 'all', label: 'All Layers' },
  { id: 'thermal', label: 'Thermal Loop' },
  { id: 'power', label: 'Power Bus' },
  { id: 'ai', label: 'Facility AI' },
];

export function AboutSection() {
  const prefersReducedMotion = useReducedMotion();
  const { isDesktop } = useMotionCapabilities();
  const [activeLayer, setActiveLayer] = useState<TwinLayerFocus>('all');

  const handlePillarActivate = (pillarId: PillarItem['id']) => {
    setActiveLayer(pillarId);
  };

  return (
    <section
      id="about"
      className="scroll-mt-24 border-t border-slate-200/80 bg-[#F7F9FC] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="About Aquagen"
              title="Bridging Engineering Breakthroughs With Commercial Deployment."
            />
            <motion.div
              variants={dividerGrowVariant}
              initial={prefersReducedMotion ? false : 'hidden'}
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="mt-6 h-px w-full origin-left bg-slate-200"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.48, delay: 0.1, ease: ARCHITECTURAL_EASE }}
            >
              <p className="pt-5 font-display text-sm font-semibold tracking-tight text-[#0A1930]">
                Accelerating Sustainable Data Center Deployment.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Specialized global commercial origination and infrastructure advisory partner.
              </p>
            </motion.div>
          </div>

          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, x: isDesktop ? 16 : 0, y: isDesktop ? 0 : 14 }
            }
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.56, delay: 0.08, ease: ARCHITECTURAL_EASE }}
            className="lg:col-span-7 space-y-5 text-base sm:text-[1.0625rem] leading-[1.72] text-slate-700"
          >
            <p>
              High-density AI compute (80–130+ kW/rack) has outpaced legacy data center cooling and
              power architecture. Across global hubs, colocation operators are losing high-density
              leases due to stranded substation power, municipal water restrictions, and 50–100+
              week legacy OEM backlogs — while agile deep-tech companies building superior solutions
              struggle to break through conservative enterprise procurement walls.
            </p>
            <p className="font-medium text-[#0B1424]">
              Aquagen bridges this commercial divide, accelerating global deployment for breakthrough
              engineering teams while giving operators direct access to vetted, deployment-ready
              solutions.
            </p>
          </motion.div>
        </div>

        {/* Three-Pillar Interactive Visual Summary */}
        <div className="mt-14 sm:mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          {ABOUT_PILLARS.map((pillar, index) => (
            <PillarCard
              key={pillar.id}
              pillar={pillar}
              delayIndex={index}
              isActive={activeLayer === pillar.id}
              onActivate={handlePillarActivate}
            />
          ))}
        </div>

        {/* Lazy-Loaded 3D Spatial Infrastructure Schematic */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.55, ease: ARCHITECTURAL_EASE }}
          className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-[#061021] text-white shadow-lg shadow-[#0A1930]/10"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-sky-300">
                Illustrative Spatial Architecture
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Conceptual view of rack aisles, thermal loops, power distribution, and facility AI
                (hover or select a layer)
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Infrastructure architecture layers"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0A1930] p-1"
            >
              {LAYER_TABS.map((tab) => {
                const selected = activeLayer === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveLayer(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                      selected
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-[240px] sm:h-[290px] w-full bg-gradient-to-b from-[#061021] to-[#091830]">
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                  Loading architectural visualization...
                </div>
              }
            >
              <InfrastructureTwinCanvas activeLayer={activeLayer} />
            </Suspense>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
