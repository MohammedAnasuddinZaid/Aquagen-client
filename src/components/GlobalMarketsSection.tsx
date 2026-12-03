import { useState } from 'react';
import { Globe2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SITE_ASSETS } from '../config/siteConfig.ts';
import { GLOBAL_MARKETS } from '../data/siteContent.ts';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE, clipRevealVariant } from '../motion/variants.ts';
import { GlassSpotlightCard } from './GlassSpotlightCard.tsx';
import { MediaFrame } from './MediaFrame.tsx';
import { SectionHeading } from './SectionHeading.tsx';

type MarketId = (typeof GLOBAL_MARKETS)[number]['id'];

const ILLUSTRATIVE_NODES: Record<
  MarketId,
  { cx: number; cy: number; labelX: number; labelY: number }
> = {
  'north-america': { cx: 215, cy: 112, labelX: 215, labelY: 92 },
  'middle-east': { cx: 548, cy: 132, labelX: 548, labelY: 112 },
  apac: { cx: 742, cy: 170, labelX: 742, labelY: 150 },
};

export function GlobalMarketsSection() {
  const prefersReducedMotion = useReducedMotion();
  const { isPageVisible } = useMotionCapabilities();
  const shouldAnimateFlow = !prefersReducedMotion && isPageVisible;

  const [selectedMarketId, setSelectedMarketId] = useState<MarketId>('north-america');
  const activeMarket =
    GLOBAL_MARKETS.find((m) => m.id === selectedMarketId) ?? GLOBAL_MARKETS[0];

  return (
    <section
      id="markets"
      className="relative scroll-mt-24 overflow-hidden border-t border-slate-200/80 bg-white py-20 sm:py-28"
    >
      {/* Subtle Engineering Coordinate Contour Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.28]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 15%, rgba(29, 78, 216, 0.06), transparent 40%), linear-gradient(to right, rgba(15, 23, 42, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.03) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 96px 96px, 96px 96px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Global Markets"
            title="Commercial Reach Across Critical Data Center Markets."
            subtitle="Focused commercial origination across three core regional corridors experiencing acute power, thermal, and water deployment pressures."
          />

          {/* Interactive Regional Corridor Selector with Animated Pill Indicator */}
          <div
            role="tablist"
            aria-label="Select regional corridor"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F7F9FC] p-1 self-start lg:self-auto"
          >
            {GLOBAL_MARKETS.map((market) => {
              const isSelected = market.id === selectedMarketId;
              return (
                <button
                  key={market.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedMarketId(market.id)}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                    isSelected ? 'text-white' : 'text-slate-600 hover:text-[#0B1424]'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="market-tab-active"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#0A1930] shadow-xs"
                    />
                  ) : null}
                  <span className="relative z-10">{market.regionLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Architectural Exterior Anchor Visual + Illustrative Global Corridor SVG Map */}
        <motion.div
          variants={clipRevealVariant}
          initial={prefersReducedMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Left 7 cols: Campus Exterior Panorama with Frosted Overlay */}
          <div className="lg:col-span-7 group relative overflow-hidden rounded-2xl border border-slate-200 bg-[#061021] min-h-[280px] sm:min-h-[340px]">
            <MediaFrame
              src={SITE_ASSETS.dataCenterExterior}
              alt="Global enterprise data center facility campus"
              className="h-full w-full"
              imgClassName="object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061021]/90 via-[#061021]/30 to-transparent"
            />

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMarket.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: ARCHITECTURAL_EASE }}
                  className="glass-surface-dark max-w-lg rounded-xl p-4 sm:p-5 text-white"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                      <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{activeMarket.regionLabel}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                      {activeMarket.coordinates}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display text-base sm:text-lg font-bold tracking-tight">
                    {activeMarket.subRegions}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Right 5 cols: Stylized Illustrative Regional Corridor Map */}
          <div className="lg:col-span-5 relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-[#061021] p-5 sm:p-6 text-white">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-sky-300">
                Illustrative Corridor Map
              </p>
              <span className="text-[11px] text-slate-400">Select region to focus</span>
            </div>

            <svg
              viewBox="0 0 920 280"
              fill="none"
              role="img"
              aria-label="Illustrative world corridor map highlighting North America, Middle East, and Asia-Pacific"
              className="my-3 h-auto w-full"
            >
              {/* Latitude / Longitude Architectural Grid */}
              <g stroke="rgba(148, 163, 184, 0.1)" strokeWidth="1">
                <line x1="0" y1="70" x2="920" y2="70" />
                <line x1="0" y1="140" x2="920" y2="140" />
                <line x1="0" y1="210" x2="920" y2="210" />
                <line x1="230" y1="0" x2="230" y2="280" />
                <line x1="460" y1="0" x2="460" y2="280" />
                <line x1="690" y1="0" x2="690" y2="280" />
              </g>

              {/* Stylized Abstract Continental Silhouettes */}
              <g fill="rgba(30, 58, 138, 0.28)" stroke="rgba(125, 211, 252, 0.18)" strokeWidth="1">
                {/* North America */}
                <path d="M95 62 L245 55 L295 92 L265 135 L210 155 L145 142 L110 105 Z" />
                {/* South America */}
                <path d="M235 168 L285 178 L305 232 L265 256 L238 220 Z" />
                {/* Europe & Middle East */}
                <path d="M430 58 L545 52 L585 95 L572 152 L515 158 L455 125 L425 90 Z" />
                {/* Africa */}
                <path d="M438 138 L525 142 L542 205 L495 245 L452 215 L432 168 Z" />
                {/* Asia-Pacific */}
                <path d="M582 62 L795 58 L825 118 L772 182 L715 190 L640 155 L585 112 Z" />
                {/* Oceania */}
                <path d="M745 206 L825 204 L835 244 L765 248 Z" />
              </g>

              {/* Curved Corridor Connection Arcs */}
              <path
                d="M215 112 Q 380 42 548 132"
                stroke="rgba(56, 189, 248, 0.25)"
                strokeWidth="1.2"
              />
              <path
                d="M215 112 Q 380 42 548 132"
                stroke="#38BDF8"
                strokeWidth="1.5"
                className={shouldAnimateFlow ? 'flow-line-animated' : ''}
              />
              <path
                d="M548 132 Q 645 92 742 170"
                stroke="rgba(56, 189, 248, 0.25)"
                strokeWidth="1.2"
              />
              <path
                d="M548 132 Q 645 92 742 170"
                stroke="#38BDF8"
                strokeWidth="1.5"
                className={shouldAnimateFlow ? 'flow-line-animated' : ''}
              />

              {/* Interactive Regional Nodes */}
              {GLOBAL_MARKETS.map((market) => {
                const pos = ILLUSTRATIVE_NODES[market.id];
                const isSelected = market.id === selectedMarketId;
                return (
                  <g
                    key={market.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Focus ${market.regionLabel} corridor`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedMarketId(market.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMarketId(market.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle
                      cx={pos.cx}
                      cy={pos.cy}
                      r={isSelected ? 17 : 11}
                      fill={isSelected ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.1)'}
                      stroke={isSelected ? '#38BDF8' : 'rgba(125, 211, 252, 0.45)'}
                      strokeWidth={isSelected ? 1.5 : 1}
                    />
                    <circle
                      cx={pos.cx}
                      cy={pos.cy}
                      r={isSelected ? 5.5 : 4}
                      fill={isSelected ? '#7DD3FC' : '#38BDF8'}
                    />
                    <text
                      x={pos.labelX}
                      y={pos.labelY}
                      textAnchor="middle"
                      fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                      fontSize="12"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {market.regionLabel}
                    </text>
                  </g>
                );
              })}
            </svg>

            <p className="text-[11px] leading-relaxed text-slate-400">
              Illustrative regional corridors only; Aquagen does not depict live network routes or
              active client facilities.
            </p>
          </div>
        </motion.div>

        {/* Three Regional Market Glass Cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {GLOBAL_MARKETS.map((market, index) => {
            const isSelected = market.id === selectedMarketId;
            return (
              <GlassSpotlightCard
                key={market.id}
                tone="frosted-light"
                delayIndex={index}
                className={`flex flex-col justify-between p-7 sm:p-8 ${
                  isSelected ? 'ring-1 ring-[#1D4ED8]/45 border-[#1D4ED8]/50' : ''
                }`}
              >
                <div
                  onMouseEnter={() => setSelectedMarketId(market.id)}
                  onFocusCapture={() => setSelectedMarketId(market.id)}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {market.coordinates}
                    </span>
                    <svg
                      width="38"
                      height="14"
                      viewBox="0 0 38 14"
                      fill="none"
                      aria-hidden="true"
                      className="text-[#1D4ED8]/80"
                    >
                      <circle cx="3" cy="7" r="2" fill="currentColor" />
                      <path
                        d="M5 7H33"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        className={isSelected && shouldAnimateFlow ? 'flow-line-animated' : ''}
                        strokeDasharray="3 3"
                      />
                      <circle cx="35" cy="7" r="2" fill="currentColor" />
                    </svg>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-[#0B1424]">
                    {market.regionLabel}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#1D4ED8]">{market.subRegions}</p>
                  <p className="mt-4 text-[15px] leading-[1.65] text-slate-600">
                    {market.context}
                  </p>
                </div>
              </GlassSpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
