import { useMemo, useState } from 'react';
import { ArrowRight, Check, Cpu, Droplets, SlidersHorizontal, Zap } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { EnquiryRegion, EnquiryType } from '../config/siteConfig.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE } from '../motion/variants.ts';
import { Button } from './Button.tsx';
import { SectionHeading } from './SectionHeading.tsx';

export interface ConfiguredScopePayload {
  enquiryType: EnquiryType;
  region: EnquiryRegion;
  technicalContext: string;
  suggestedMessage: string;
}

interface ScopeWorkbenchSectionProps {
  onApplyScope: (payload: ConfiguredScopePayload) => void;
}

type RoleMode = 'operator' | 'innovator';
type WaterProfile = 'zero-water' | 'restricted' | 'standard';
type PowerProfile = 'behind-meter' | 'queue-constrained' | 'grid-secured';
type InnovatorDomain = 'Thermal Management' | 'Behind-the-Meter Power' | 'Predictive Facility AI';
type ReadinessStage = 'Pilot / Validation' | 'Commercial Deployment Ready';
type CommercialPriority =
  | 'Direct Buyer Introductions'
  | 'PUE / WUE Financial Translation'
  | 'Multi-Region Expansion';

const CORRIDOR_OPTIONS: EnquiryRegion[] = ['North America', 'Middle East / GCC', 'APAC'];

export function ScopeWorkbenchSection({ onApplyScope }: ScopeWorkbenchSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const [roleMode, setRoleMode] = useState<RoleMode>('operator');
  const [rackDensityKw, setRackDensityKw] = useState<number>(95);
  const [waterProfile, setWaterProfile] = useState<WaterProfile>('zero-water');
  const [powerProfile, setPowerProfile] = useState<PowerProfile>('behind-meter');
  const [region, setRegion] = useState<EnquiryRegion>('Middle East / GCC');

  const [innovatorDomain, setInnovatorDomain] = useState<InnovatorDomain>('Thermal Management');
  const [readinessStage, setReadinessStage] = useState<ReadinessStage>('Commercial Deployment Ready');
  const [commercialPriority, setCommercialPriority] = useState<CommercialPriority>(
    'Direct Buyer Introductions'
  );

  const brief = useMemo(() => {
    if (roleMode === 'operator') {
      const coolingRegime =
        rackDensityKw >= 90
          ? 'Two-Phase / Direct Liquid & Waterless Immersion'
          : rackDensityKw >= 55
            ? 'Direct-to-Chip Closed-Loop Liquid Cooling'
            : 'High-Efficiency Hybrid Rear-Door & Air Assist';

      const waterStrategy =
        waterProfile === 'zero-water'
          ? 'Zero-WUE dry cooler / closed-loop heat rejection'
          : waterProfile === 'restricted'
            ? 'Hybrid closed-loop water conservation architecture'
            : 'Standard adiabatic / closed-loop thermal optimization';

      const powerStrategy =
        powerProfile === 'behind-meter'
          ? 'Modular behind-the-meter microgrid + bridging generation'
          : powerProfile === 'queue-constrained'
            ? 'Phased capacity orchestration & peak-shaving storage'
            : 'Substation-coupled high-density distribution & Telemetry AI';

      const activePillars = {
        thermal: true,
        power: powerProfile !== 'grid-secured',
        ai: rackDensityKw >= 65 || powerProfile === 'queue-constrained',
      };

      const technicalContext = [
        `Role: Data Center Operator / Builder`,
        `Corridor: ${region}`,
        `Target Rack Density: ${rackDensityKw} kW/rack`,
        `Thermal Focus: ${coolingRegime} (${waterStrategy})`,
        `Power Posture: ${powerStrategy}`,
      ].join(' | ');

      const suggestedMessage = `We are evaluating ${rackDensityKw} kW/rack infrastructure capacity in ${region} requiring ${coolingRegime.toLowerCase()} and ${powerStrategy.toLowerCase()}. Please share aligned vendor briefings and deployment readiness pathways.`;

      return {
        heading: coolingRegime,
        summary: `Configured advisory briefing framing for ${rackDensityKw} kW/rack deployments across ${region}.`,
        items: [
          { label: 'Thermal Architecture', value: coolingRegime },
          { label: 'Water Posture', value: waterStrategy },
          { label: 'Power Strategy', value: powerStrategy },
        ],
        activePillars,
        enquiryType: 'Data Center Operator / Builder' as EnquiryType,
        technicalContext,
        suggestedMessage,
      };
    }

    const activePillars = {
      thermal: innovatorDomain === 'Thermal Management',
      power: innovatorDomain === 'Behind-the-Meter Power',
      ai: innovatorDomain === 'Predictive Facility AI',
    };

    const readinessTrack =
      readinessStage === 'Commercial Deployment Ready'
        ? 'Direct MEP & Colocation Buyer Origination'
        : 'Site Pilot Qualification & Engineering Translation';

    const technicalContext = [
      `Role: Technology Innovator / Solution Provider`,
      `Domain: ${innovatorDomain}`,
      `Readiness: ${readinessStage}`,
      `Priority: ${commercialPriority}`,
      `Target Corridor: ${region}`,
    ].join(' | ');

    const suggestedMessage = `We provide ${innovatorDomain.toLowerCase()} systems (${readinessStage.toLowerCase()}) and are prioritizing ${commercialPriority.toLowerCase()} across ${region}. We would like to explore an aligned commercial origination mandate with Aquagen.`;

    return {
      heading: `${innovatorDomain} Origination Track`,
      summary: `Performance-aligned commercial pathway structured for ${region} facility buyers.`,
      items: [
        { label: 'Advisory Track', value: readinessTrack },
        { label: 'Financial Framing', value: 'Site-level PUE, WUE & CapEx/OpEx payback translation' },
        { label: 'Commercial Model', value: 'Zero upfront retainers · Corridor exclusivity alignment' },
      ],
      activePillars,
      enquiryType: 'Technology Innovator / Solution Provider' as EnquiryType,
      technicalContext,
      suggestedMessage,
    };
  }, [
    roleMode,
    rackDensityKw,
    waterProfile,
    powerProfile,
    region,
    innovatorDomain,
    readinessStage,
    commercialPriority,
  ]);

  const handleApply = () => {
    onApplyScope({
      enquiryType: brief.enquiryType,
      region,
      technicalContext: brief.technicalContext,
      suggestedMessage: brief.suggestedMessage,
    });
  };

  return (
    <section
      id="scope"
      className="scroll-mt-24 border-t border-slate-200/80 bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Deployment & Partnership Framing"
            title="Configure Your Infrastructure Briefing Scope."
            subtitle="Explore how Aquagen aligns thermal, power, and predictive facility technologies to specific deployment constraints — then transfer your parameters directly into an enquiry."
          />

          <div
            role="tablist"
            aria-label="Select engagement role"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F7F9FC] p-1 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleMode === 'operator'}
              onClick={() => setRoleMode('operator')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                roleMode === 'operator'
                  ? 'bg-[#0A1930] text-white'
                  : 'text-slate-600 hover:text-[#0B1424]'
              }`}
            >
              Operator / Builder
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleMode === 'innovator'}
              onClick={() => setRoleMode('innovator')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                roleMode === 'innovator'
                  ? 'bg-[#0A1930] text-white'
                  : 'text-slate-600 hover:text-[#0B1424]'
              }`}
            >
              Technology Innovator
            </button>
          </div>
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: ARCHITECTURAL_EASE }}
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          {/* Left 7 Cols: Interactive Controls */}
          <div className="lg:col-span-7 glass-surface-light rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            {roleMode === 'operator' ? (
              <div className="space-y-6">
                {/* Rack Density Slider */}
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <label
                      htmlFor="rack-density-range"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1424]"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Target Rack Power Density</span>
                    </label>
                    <span className="font-mono text-base font-bold text-[#1D4ED8] tabular-nums">
                      {rackDensityKw} kW / rack
                    </span>
                  </div>
                  <input
                    id="rack-density-range"
                    type="range"
                    min={30}
                    max={140}
                    step={5}
                    value={rackDensityKw}
                    onChange={(e) => setRackDensityKw(Number(e.target.value))}
                    className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#1D4ED8]"
                  />
                  <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                    <span>30 kW (Air / Hybrid)</span>
                    <span>80 kW (Direct Liquid)</span>
                    <span>140 kW (High-Density AI)</span>
                  </div>
                </div>

                {/* Water Constraint */}
                <div>
                  <p className="text-sm font-semibold text-[#0B1424]">Municipal Water Constraint</p>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'zero-water', label: 'Zero-Water / Arid' },
                        { id: 'restricted', label: 'Capped Allocation' },
                        { id: 'standard', label: 'Standard Cooling' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWaterProfile(opt.id)}
                        aria-pressed={waterProfile === opt.id}
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          waterProfile === opt.id
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Power Interconnect */}
                <div>
                  <p className="text-sm font-semibold text-[#0B1424]">Grid & Power Availability</p>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'behind-meter', label: 'Behind-the-Meter Needed' },
                        { id: 'queue-constrained', label: '12–24+ Mo Utility Queue' },
                        { id: 'grid-secured', label: 'Utility Power Secured' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPowerProfile(opt.id)}
                        aria-pressed={powerProfile === opt.id}
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          powerProfile === opt.id
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Innovator Domain */}
                <div>
                  <p className="text-sm font-semibold text-[#0B1424]">Core Infrastructure Technology</p>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        'Thermal Management',
                        'Behind-the-Meter Power',
                        'Predictive Facility AI',
                      ] as const
                    ).map((domain) => (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => setInnovatorDomain(domain)}
                        aria-pressed={innovatorDomain === domain}
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          innovatorDomain === domain
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {domain}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Readiness Stage */}
                <div>
                  <p className="text-sm font-semibold text-[#0B1424]">Engineering Maturity</p>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['Pilot / Validation', 'Commercial Deployment Ready'] as const).map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setReadinessStage(stage)}
                        aria-pressed={readinessStage === stage}
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          readinessStage === stage
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {stage}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Commercial Objective */}
                <div>
                  <p className="text-sm font-semibold text-[#0B1424]">Primary Origination Focus</p>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        'Direct Buyer Introductions',
                        'PUE / WUE Financial Translation',
                        'Multi-Region Expansion',
                      ] as const
                    ).map((priority) => (
                      <button
                        key={priority}
                        type="button"
                        onClick={() => setCommercialPriority(priority)}
                        aria-pressed={commercialPriority === priority}
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          commercialPriority === priority
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {priority}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Target Regional Corridor */}
            <div className="border-t border-slate-200/80 pt-5">
              <p className="text-sm font-semibold text-[#0B1424]">Priority Regional Corridor</p>
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CORRIDOR_OPTIONS.map((corridor) => (
                  <button
                    key={corridor}
                    type="button"
                    onClick={() => setRegion(corridor)}
                    aria-pressed={region === corridor}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      region === corridor
                        ? 'border-[#0A1930] bg-[#0A1930] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {corridor}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Architectural Blueprint & Action */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#061021] p-6 sm:p-8 text-white flex flex-col justify-between shadow-lg shadow-[#0A1930]/12">
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-sky-300">
                  Illustrative Briefing Framing
                </p>
                <span className="font-mono text-[11px] text-slate-400">{region}</span>
              </div>

              <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-white">
                {brief.heading}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{brief.summary}</p>

              {/* Visual Pillar Alignment Matrix */}
              <div className="mt-6 grid grid-cols-3 gap-2.5">
                {[
                  { key: 'thermal', label: 'Thermal', icon: Droplets, active: brief.activePillars.thermal },
                  { key: 'power', label: 'Power', icon: Zap, active: brief.activePillars.power },
                  { key: 'ai', label: 'Facility AI', icon: Cpu, active: brief.activePillars.ai },
                ].map((layer) => {
                  const Icon = layer.icon;
                  return (
                    <div
                      key={layer.key}
                      className={`rounded-xl border p-3 transition-colors ${
                        layer.active
                          ? 'border-sky-400/50 bg-[#0F2747] text-white'
                          : 'border-white/10 bg-white/[0.03] text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="h-4 w-4 text-sky-300" aria-hidden="true" />
                        {layer.active ? (
                          <Check className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs font-semibold whitespace-nowrap">{layer.label}</p>
                    </div>
                  );
                })}
              </div>

              {/* Structured Framing Rows */}
              <dl className="mt-6 divide-y divide-white/10 border-y border-white/10">
                {brief.items.map((row) => (
                  <div key={row.label} className="py-3.5">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      {row.label}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-100">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-6 space-y-3">
              <Button variant="primary" onClick={handleApply} className="w-full">
                <span>Load Scope Into Enquiry Form</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="text-[11px] leading-relaxed text-slate-400">
                Illustrative scoping parameters only; final technology architecture remains subject
                to facility engineering review.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
