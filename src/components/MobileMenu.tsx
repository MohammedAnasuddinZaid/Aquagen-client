import { useEffect, useRef } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { NAV_LINKS } from '../config/siteConfig.ts';
import { InstallAppButton } from './InstallAppButton.tsx';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
  activeSection: string;
}

export function MobileMenu({ isOpen, onClose, onNavigate, activeSection }: MobileMenuProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[#061021]/50 backdrop-blur-xs md:hidden"
          onClick={onClose}
          aria-modal="true"
          role="dialog"
          aria-label="Mobile navigation menu"
        >
          <motion.nav
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="ml-auto flex h-full w-full max-w-[min(20rem,100vw-1rem)] flex-col justify-between bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-2xl overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <span className="font-display text-base font-bold tracking-tight text-[#0B1424]">
                  Navigation
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <ul className="mt-6 space-y-2">
                {NAV_LINKS.map((link) => {
                  const isActive = activeSection === link.id;
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(link.href);
                          onClose();
                        }}
                        className={`flex min-h-[44px] items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                          isActive
                            ? 'bg-[#0A1930] text-white'
                            : 'text-[#0B1424] hover:bg-slate-100'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-4 w-4 opacity-60" aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-6 space-y-3">
              <InstallAppButton variant="nav" className="w-full justify-center h-11 border-[#1D4ED8]/30 bg-[#1D4ED8]/5 text-[#1D4ED8]" />
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('#contact');
                  onClose();
                }}
                className="flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#0A1930] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                Contact Us
              </a>
              <p className="pt-1 text-center text-xs text-slate-500">
                North America ? Middle East ? APAC
              </p>
            </div>
          </motion.nav>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
