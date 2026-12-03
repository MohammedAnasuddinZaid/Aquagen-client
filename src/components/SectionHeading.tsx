import { motion } from 'motion/react';
import { ARCHITECTURAL_EASE, VIEWPORT_ONCE, dividerGrowVariant } from '../motion/variants.ts';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  tone = 'light',
  align = 'left',
  className = '',
}: SectionHeadingProps) {
  const isDark = tone === 'dark';
  const alignClass = align === 'center' ? 'text-center mx-auto max-w-3xl' : 'max-w-3xl';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.52, ease: ARCHITECTURAL_EASE }}
      className={`${alignClass} ${className}`.trim()}
    >
      <div className={`flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''}`}>
        <p
          className={`text-xs font-semibold uppercase tracking-[0.16em] ${
            isDark ? 'text-sky-300' : 'text-[#1D4ED8]'
          }`}
        >
          {eyebrow}
        </p>
        <motion.span
          aria-hidden="true"
          variants={dividerGrowVariant}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className={`hidden sm:inline-block h-px w-12 origin-left ${
            isDark ? 'bg-sky-400/40' : 'bg-[#1D4ED8]/30'
          }`}
        />
      </div>

      <h2
        className={`mt-3 font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-[-0.025em] leading-[1.12] text-balance ${
          isDark ? 'text-white' : 'text-[#0B1424]'
        }`}
      >
        {title}
      </h2>

      {subtitle ? (
        <p
          className={`mt-4 text-base sm:text-lg leading-[1.65] ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {subtitle}
        </p>
      ) : null}
    </motion.div>
  );
}
