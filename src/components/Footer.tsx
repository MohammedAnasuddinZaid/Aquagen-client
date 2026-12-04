import { ArrowUp } from 'lucide-react';
import { CONTACT_DETAILS, NAV_LINKS, SITE_ASSETS } from '../config/siteConfig.ts';
import { InstallAppButton } from './InstallAppButton.tsx';

interface FooterProps {
  onNavigate: (href: string) => void;
  onOpenAdvisoryDesk?: () => void;
}

export function Footer({ onNavigate, onOpenAdvisoryDesk }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#061021] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-4">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#top');
              }}
              aria-label="Back to top"
              className="inline-flex rounded-xl bg-white p-2.5 transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              <img src={SITE_ASSETS.logo} alt="Aquagen" className="h-12 w-12 object-contain" />
            </a>

            <p className="font-display text-base font-semibold text-white">
              Accelerating Sustainable Data Center Deployment.
            </p>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Global commercial origination and infrastructure advisory connecting breakthrough
              thermal management, behind-the-meter power, and predictive facility AI technologies
              with data center operators and builders.
            </p>
          </div>

          {/* Navigation Mirror */}
          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Navigation
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.href);
                    }}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#scope"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('#scope');
                  }}
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Scope Configurator
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('#contact');
                  }}
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Direct Contact Details */}
          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Direct Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <span className="block text-xs text-slate-500">Email</span>
                <a
                  href={`mailto:${CONTACT_DETAILS.email}`}
                  className="font-medium text-white hover:text-sky-300 transition-colors"
                >
                  {CONTACT_DETAILS.email}
                </a>
              </li>
              <li>
                <span className="block text-xs text-slate-500">LinkedIn</span>
                <a
                  href={CONTACT_DETAILS.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white hover:text-sky-300 transition-colors"
                >
                  https://linkedin.com
                </a>
              </li>
              <li>
                <span className="block text-xs text-slate-500">Telephone</span>
                <span className="text-slate-400">{CONTACT_DETAILS.telephonePlaceholder}</span>
              </li>
              <li>
                <span className="block text-xs text-slate-500">Office Address</span>
                <span className="text-slate-400">{CONTACT_DETAILS.officeAddressPlaceholder}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400">
          <p>&copy; {currentYear} Aquagen. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-5">
            <span>North America · Middle East · APAC</span>
            <InstallAppButton variant="footer" />
            {onOpenAdvisoryDesk ? (
              <button
                type="button"
                onClick={onOpenAdvisoryDesk}
                className="text-slate-400 hover:text-white transition-colors underline decoration-slate-600 underline-offset-4 cursor-pointer"
              >
                Advisory Desk
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onNavigate('#top')}
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
            >
              <span>Back to top</span>
              <ArrowUp
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
