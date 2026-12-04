import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { NAV_LINKS, SITE_ASSETS } from '../config/siteConfig.ts';
import { ARCHITECTURAL_EASE } from '../motion/variants.ts';
import { searchSections } from '../services/sectionSearch.ts';
import { InstallAppButton } from './InstallAppButton.tsx';
import { MobileMenu } from './MobileMenu.tsx';
import { ScrollProgressBar } from './ScrollProgressBar.tsx';

interface NavbarProps {
  activeSection: string;
  onNavigate: (href: string) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const results = searchSections(query);

  useEffect(() => {
    let rafId = 0;
    const syncScrollState = () => {
      rafId = 0;
      const isPastThreshold = window.scrollY > 24;
      setScrolled((prev) => (prev === isPastThreshold ? prev : isPastThreshold));
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(syncScrollState);
      }
    };

    syncScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [searchOpen]);

  const handleSelectResult = (anchor: string) => {
    setSearchOpen(false);
    setQuery('');
    onNavigate(anchor);
  };

  return (
    <header
      ref={searchContainerRef}
      className={`sticky top-0 z-40 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled
          ? 'border-b border-slate-200/90 bg-white/94 backdrop-blur-md shadow-xs'
          : 'border-b border-transparent bg-white/75 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#top');
          }}
          aria-label="Aquagen home"
          className="inline-flex items-center shrink-0 rounded-lg transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <img
            src={SITE_ASSETS.logo}
            alt="Aquagen"
            className="h-11 w-11 md:h-13 md:w-13 object-contain mix-blend-multiply"
          />
        </a>

        {/* Zone 2: Center Navigation Links with Animated Underline */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 lg:gap-9">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(link.href);
                }}
                className={`group relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                  isActive ? 'text-[#0B1424]' : 'text-slate-600 hover:text-[#0B1424]'
                }`}
              >
                {link.label}
                {isActive ? (
                  <motion.span
                    layoutId="nav-active-indicator"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#1D4ED8]"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-slate-300 scale-x-0 origin-left transition-transform duration-200 group-hover:scale-x-100"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search Trigger + Install + Primary Contact Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <InstallAppButton variant="nav" className="hidden md:inline-flex" />
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? 'Close section search' : 'Search site sections'}
            aria-expanded={searchOpen}
            aria-controls="section-search-panel"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-all duration-200 hover:border-[#1D4ED8]/50 hover:text-[#1D4ED8] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer"
          >
            <AnimatePresence mode="wait" initial={false}>
              {searchOpen ? (
                <motion.span
                  key="close-search"
                  initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                  transition={{ duration: 0.14 }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="open-search"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.14 }}
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#contact');
            }}
            className="btn-sheen hidden sm:inline-flex h-10 items-center justify-center rounded-full bg-[#0A1930] px-5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all duration-200 hover:bg-[#1D4ED8] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            Contact Us
          </a>

          {/* Morphing Hamburger / Close Mobile Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B1424] md:hidden hover:bg-slate-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <span className="relative flex h-4 w-4 flex-col items-center justify-center" aria-hidden="true">
              <span
                className={`absolute h-[1.75px] w-4 rounded-full bg-current transition-transform duration-200 ${
                  mobileOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'
                }`}
              />
              <span
                className={`absolute h-[1.75px] w-4 rounded-full bg-current transition-opacity duration-150 ${
                  mobileOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`absolute h-[1.75px] w-4 rounded-full bg-current transition-transform duration-200 ${
                  mobileOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      <ScrollProgressBar />

      {/* Compact Section Search Panel */}
      <AnimatePresence>
        {searchOpen ? (
          <motion.div
            id="section-search-panel"
            role="region"
            aria-label="Search site sections"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: ARCHITECTURAL_EASE }}
            className="border-t border-slate-200 bg-white/98 backdrop-blur-md shadow-lg"
          >
            <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && results.length > 0) {
                      e.preventDefault();
                      handleSelectResult(results[0].anchor);
                    }
                  }}
                  placeholder="Jump to a section (e.g., thermal cooling, innovators, APAC, contact)..."
                  aria-label="Search sections"
                  className="w-full rounded-xl border border-slate-300 bg-[#F7F9FC] py-3 pl-11 pr-4 text-sm text-[#0B1424] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-100">
                {results.length > 0 ? (
                  results.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectResult(item.anchor)}
                      className="flex w-full items-start justify-between gap-4 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[#F7F9FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-[#1D4ED8]">{item.category}</span>
                        </div>
                        <p className="mt-0.5 font-display text-sm font-semibold text-[#0B1424]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600 line-clamp-2">
                          {item.summary}
                        </p>
                      </div>
                      <ArrowRight
                        className="mt-1 h-4 w-4 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-4 text-sm text-slate-500">
                    No matching sections found for &ldquo;{query}&rdquo;. Try searching for cooling,
                    power, innovators, operators, or markets.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <MobileMenu
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onNavigate={onNavigate}
        activeSection={activeSection}
      />
    </header>
  );
}
