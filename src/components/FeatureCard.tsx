import type { BenefitItem } from '../data/siteContent.ts';
import { GlassSpotlightCard } from './GlassSpotlightCard.tsx';

interface FeatureCardProps {
  item: BenefitItem;
  delayIndex: number;
  variant?: 'default' | 'compact';
}

export function FeatureCard({ item, delayIndex, variant = 'default' }: FeatureCardProps) {
  return (
    <GlassSpotlightCard
      tone="frosted-light"
      delayIndex={delayIndex}
      className={variant === 'compact' ? 'p-6 sm:p-7' : 'p-7 sm:p-8'}
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-4">
        <span className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">
          {item.index}.
        </span>
        <span className="h-px flex-1 bg-slate-200/60" aria-hidden="true" />
      </div>
      <h3 className="mt-5 font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B1424]">
        {item.title}
      </h3>
      <p className="mt-3 text-[15px] leading-[1.65] text-slate-600">{item.description}</p>
    </GlassSpotlightCard>
  );
}
