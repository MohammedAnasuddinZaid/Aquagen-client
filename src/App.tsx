import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AboutSection } from './components/AboutSection.tsx';
import { AdvisoryDeskModal } from './components/AdvisoryDeskModal.tsx';
import { CommercialDivideSection } from './components/CommercialDivideSection.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { FluidStreamDivider } from './components/FluidStreamDivider.tsx';
import { Footer } from './components/Footer.tsx';
import { GlobalMarketsSection } from './components/GlobalMarketsSection.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { InnovatorSection } from './components/InnovatorSection.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OperatorSection } from './components/OperatorSection.tsx';
import { ScopeWorkbenchSection } from './components/ScopeWorkbenchSection.tsx';
import type { ConfiguredScopePayload } from './components/ScopeWorkbenchSection.tsx';
import type { EnquiryRegion, EnquiryType } from './config/siteConfig.ts';

const TRACKED_SECTIONS = ['about', 'innovators', 'operators', 'markets', 'contact'] as const;

export default function App() {
  const [activeSection, setActiveSection] = useState<string>('');
  const [preselectedEnquiryType, setPreselectedEnquiryType] = useState<EnquiryType | ''>('');
  const [preselectedRegion, setPreselectedRegion] = useState<EnquiryRegion | ''>('');
  const [configuredScope, setConfiguredScope] = useState<{
    technicalContext: string;
    suggestedMessage: string;
    nonce: number;
  } | null>(null);
  const [advisoryDeskOpen, setAdvisoryDeskOpen] = useState(false);

  useEffect(() => {
    const elements = TRACKED_SECTIONS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      {
        rootMargin: '-35% 0px -50% 0px',
        threshold: 0.05,
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const navigateToAnchor = useCallback((href: string) => {
    if (href === '#top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const targetId = href.replace(/^#/, '');
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectEnquiryAndScroll = useCallback(
    (type: EnquiryType) => {
      setPreselectedEnquiryType(type);
      navigateToAnchor('#contact');
    },
    [navigateToAnchor]
  );

  const handleApplyConfiguredScope = useCallback(
    (payload: ConfiguredScopePayload) => {
      setPreselectedEnquiryType(payload.enquiryType);
      setPreselectedRegion(payload.region);
      setConfiguredScope({
        technicalContext: payload.technicalContext,
        suggestedMessage: payload.suggestedMessage,
        nonce: Date.now(),
      });
      navigateToAnchor('#contact');
    },
    [navigateToAnchor]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#0B1424]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#0A1930] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar activeSection={activeSection} onNavigate={navigateToAnchor} />

        <main id="main-content" className="flex-1">
          <HeroSection onNavigate={navigateToAnchor} />
          <AboutSection />
          <FluidStreamDivider tone="dark" />
          <CommercialDivideSection />
          <FluidStreamDivider tone="light" flip />
          <InnovatorSection onDiscussPartnership={handleSelectEnquiryAndScroll} />
          <OperatorSection onRequestBriefing={handleSelectEnquiryAndScroll} />
          <FluidStreamDivider tone="light" />
          <GlobalMarketsSection />
          <ScopeWorkbenchSection onApplyScope={handleApplyConfiguredScope} />
          <ContactSection
            preselectedEnquiryType={preselectedEnquiryType}
            preselectedRegion={preselectedRegion}
            configuredScope={configuredScope}
          />
        </main>

        <Footer
          onNavigate={navigateToAnchor}
          onOpenAdvisoryDesk={() => setAdvisoryDeskOpen(true)}
        />

        <AdvisoryDeskModal
          isOpen={advisoryDeskOpen}
          onClose={() => setAdvisoryDeskOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
