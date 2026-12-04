import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { SITE_ASSETS } from '../config/siteConfig.ts';
import { useMotionCapabilities } from '../hooks/useDesktopMotion.ts';
import { useSpringPointer } from '../hooks/useSpringPointer.ts';
import { ARCHITECTURAL_EASE } from '../motion/variants.ts';
import { Button } from './Button.tsx';
import { HeroAmbientWebGL } from './HeroAmbientWebGL.tsx';
import { HeroEnergyField } from './HeroEnergyField.tsx';
import { InstallAppButton } from './InstallAppButton.tsx';
import { MediaFrame } from './MediaFrame.tsx';

interface HeroSectionProps {
  onNavigate: (href: string) => void;
  ambientVideoSrc?: string;
}

const HEADLINE_WORDS = [
  'Accelerating',
  'Sustainable',
  'Data',
  'Center',
  'Deployment.',
];

export function HeroSection({ onNavigate, ambientVideoSrc }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { isDesktop, isPageVisible } = useMotionCapabilities();
  const heroContainerRef = useRef<HTMLElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useSpringPointer(heroContainerRef, {
    onUpdate: (x, y) => {
      pointerRef.current.x = x;
      pointerRef.current.y = y;
    },
  });

  const enableParallax = isDesktop && !prefersReducedMotion;

  const { scrollYProgress } = useScroll({
    target: heroContainerRef,
    offset: ['start start', 'end start'],
  });

  const heroTextY = useTransform(scrollYProgress, [0, 1], ['0%', '8%']);
  const heroTextOpacity = useTransform(scrollYProgress, [0.55, 0.98], [1, 0.25]);
  const heroMediaY = useTransform(scrollYProgress, [0, 1], ['0%', '-4%']);
  const heroStageScale = useTransform(scrollYProgress, [0, 1], [1, 0.975]);

  return (
    <section
      id="top"
      ref={heroContainerRef}
      className="relative overflow-hidden bg-white pt-14 sm:pt-20 lg:pt-24 pb-16 sm:pb-24"
    >
      {/* Real-time WebGL Fluid-Thermal Shader Backdrop */}
      <HeroAmbientWebGL pointerRef={pointerRef} />

      {/* Subtle Architectural Linework Parallax Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[580px] opacity-[0.42] transition-transform duration-100 ease-out"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(15, 23, 42, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.045) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
          transform: enableParallax
            ? 'translate3d(calc(var(--spring-x, 0) * -8px), calc(var(--spring-y, 0) * -6px), 0)'
            : undefined,
        }}
      />

      {/* Procedural Energy & Fluid Streamline Particle Layer */}
      <HeroEnergyField pointerRef={pointerRef} />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          style={enableParallax ? { y: heroTextY, opacity: heroTextOpacity } : undefined}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-8"
        >
          <div className="max-w-4xl">
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: ARCHITECTURAL_EASE }}
              className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1D4ED8]"
            >
              Global Data Center Infrastructure
            </motion.p>

            {/* Staggered Word-Level Headline Reveal */}
            <h1 className="mt-4 font-display text-[2.35rem] sm:text-5xl lg:text-[4rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#0B1424] text-balance">
              {HEADLINE_WORDS.map((word, index) => (
                <motion.span
                  key={word}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: 16, filter: 'blur(4px)' }
                  }
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{
                    duration: 0.52,
                    delay: prefersReducedMotion ? 0 : 0.05 + index * 0.055,
                    ease: ARCHITECTURAL_EASE,
                  }}
                  className="inline-block mr-[0.26em] last:mr-0"
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.52,
                delay: prefersReducedMotion ? 0 : 0.3,
                ease: ARCHITECTURAL_EASE,
              }}
              className="mt-6 max-w-2xl text-base sm:text-lg lg:text-[1.1875rem] leading-[1.65] text-slate-600"
            >
              Aquagen connects breakthrough infrastructure technologies with the data center
              operators and builders ready to deploy them — across North America, the Middle East,
              and APAC.
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: prefersReducedMotion ? 0 : 0.38,
                ease: ARCHITECTURAL_EASE,
              }}
              className="mt-9 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4"
            >
              <Button
                variant="primary"
                href="#innovators"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('#innovators');
                }}
                className="w-full sm:w-auto"
              >
                <span>For Technology Innovators</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>

              <Button
                variant="secondary"
                href="#operators"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('#operators');
                }}
                className="w-full sm:w-auto"
              >
                <span>For Data Center Operators</span>
              </Button>
              <InstallAppButton variant="hero" className="w-full sm:w-auto" />
            </motion.div>
          </div>

          {/* Minimal Animated Scroll Indicator */}
          <motion.a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#about');
            }}
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            aria-label="Scroll to About Aquagen"
            className="hidden lg:inline-flex items-center gap-3 pb-1 text-xs font-medium tracking-wide text-slate-500 hover:text-[#0B1424] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
          >
            <span>Scroll to explore</span>
            <span className="relative h-8 w-[1.5px] overflow-hidden rounded-full bg-slate-200">
              <span
                aria-hidden="true"
                className={`absolute inset-0 bg-[#1D4ED8] ${
                  !prefersReducedMotion && isPageVisible ? 'scroll-indicator-line' : ''
                }`}
              />
            </span>
          </motion.a>
        </motion.div>

        {/* Cinematic Widescreen Infrastructure Visual Container with Pointer Depth & Scroll Scale */}
        <motion.div
          style={enableParallax ? { y: heroMediaY, scale: heroStageScale } : undefined}
          initial={
            prefersReducedMotion
              ? false
              : {
                  opacity: 0,
                  y: 22,
                  clipPath: 'inset(6% 0% 0% 0% round 24px)',
                }
          }
          animate={{
            opacity: 1,
            y: 0,
            clipPath: 'inset(0% 0% 0% 0% round 24px)',
          }}
          transition={{ duration: 0.85, delay: 0.24, ease: ARCHITECTURAL_EASE }}
          className="mt-12 sm:mt-16"
        >
          <div
            className="relative overflow-hidden rounded-2xl lg:rounded-3xl border border-slate-200/90 bg-[#061021] shadow-2xl shadow-[#0A1930]/14"
            style={
              enableParallax
                ? {
                    transform:
                      'translate3d(calc(var(--spring-x, 0) * 5px), calc(var(--spring-y, 0) * 4px), 0)',
                  }
                : undefined
            }
          >
            {ambientVideoSrc ? (
              <MediaFrame
                src={SITE_ASSETS.dataCenterExterior}
                videoSrc={ambientVideoSrc}
                alt="Modern sustainable data center infrastructure"
                loading="eager"
                className="aspect-[16/9] lg:aspect-[21/9] w-full"
              />
            ) : (
              <motion.div
                initial={prefersReducedMotion ? false : { scale: 1.045 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.4, delay: 0.25, ease: ARCHITECTURAL_EASE }}
                className="grid grid-cols-1 md:grid-cols-12 min-h-[340px] sm:min-h-[430px] lg:h-[530px]"
              >
                <div className="relative md:col-span-8 overflow-hidden group">
                  <motion.div
                    className="h-full w-full"
                    animate={
                      !prefersReducedMotion && isPageVisible
                        ? { scale: [1, 1.04, 1] }
                        : undefined
                    }
                    transition={
                      !prefersReducedMotion && isPageVisible
                        ? { duration: 22, repeat: Infinity, ease: 'easeInOut' }
                        : undefined
                    }
                  >
                    <MediaFrame
                      src={SITE_ASSETS.dataCenterExterior}
                      alt="Modern enterprise data center campus exterior architecture"
                      loading="eager"
                      className="h-[260px] sm:h-[320px] md:h-full w-full"
                      imgClassName="object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </motion.div>
                </div>

                <div className="relative md:col-span-4 border-t md:border-t-0 md:border-l border-white/10 overflow-hidden group">
                  <motion.div
                    className="h-full w-full"
                    animate={
                      !prefersReducedMotion && isPageVisible
                        ? { scale: [1.02, 1.06, 1.02] }
                        : undefined
                    }
                    transition={
                      !prefersReducedMotion && isPageVisible
                        ? { duration: 19, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }
                        : undefined
                    }
                  >
                    <MediaFrame
                      src={SITE_ASSETS.serverRack}
                      alt="High-density AI server rack aisle inside modern data center"
                      loading="eager"
                      className="h-[240px] sm:h-[280px] md:h-full w-full"
                      imgClassName="object-[50%_38%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* Measured scrim + Frosted Glass Foreground Layers */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#061021]/90 via-[#061021]/45 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 lg:p-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-end">
                <div className="md:col-span-8 glass-surface-dark rounded-xl px-5 py-3.5 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                    Advisory Mandate
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-medium text-slate-100">
                    Thermal Management{' '}
                    <span aria-hidden="true" className="mx-1.5 text-sky-400">
                      ·
                    </span>{' '}
                    Behind-the-Meter Power{' '}
                    <span aria-hidden="true" className="mx-1.5 text-sky-400">
                      ·
                    </span>{' '}
                    Predictive Facility AI
                  </p>
                </div>

                <div className="md:col-span-4 glass-surface-dark rounded-xl px-5 py-3.5 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                    Active Corridors
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-medium text-slate-100">
                    North America <span aria-hidden="true" className="mx-1">·</span> Middle East{' '}
                    <span aria-hidden="true" className="mx-1">·</span> APAC
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
