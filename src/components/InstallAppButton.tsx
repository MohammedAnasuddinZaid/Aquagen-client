import { Download, Check, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from '../hooks/usePwaInstall.ts';

interface InstallAppButtonProps {
  variant?: 'nav' | 'footer' | 'hero';
  className?: string;
}

export function InstallAppButton({ variant = 'nav', className = '' }: InstallAppButtonProps) {
  const { canPrompt, isInstalled, isIos, promptInstall } = usePwaInstall();
  const [showIosTip, setShowIosTip] = useState(false);

  if (isInstalled) {
    const label = variant === 'nav' ? 'App installed' : 'App installed on this device';
    return (
      <span className={`inline-flex items-center gap-2 text-xs font-medium text-emerald-600 ${className}`}>
        <Check className="h-4 w-4" aria-hidden="true" />
        <span className={variant === 'nav' ? 'hidden xl:inline' : ''}>{label}</span>
      </span>
    );
  }

  if (canPrompt) {
    const base =
      variant === 'nav'
        ? 'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#1D4ED8]/30 bg-[#1D4ED8]/5 px-3.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer'
        : variant === 'hero'
          ? 'btn-sheen inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/90 px-6 py-3 text-sm font-semibold text-[#0B1424] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-all active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer backdrop-blur-sm'
          : 'inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer';

    return (
      <button type="button" onClick={() => void promptInstall()} className={`${base} ${className}`}>
        <Download className="h-4 w-4" aria-hidden="true" />
        <span className={variant === 'nav' ? 'hidden sm:inline' : ''}>Install App</span>
      </button>
    );
  }

  if (isIos) {
    return (
      <div className={`relative ${className}`}>
        <button
          type="button"
          onClick={() => setShowIosTip((v) => !v)}
          className={
            variant === 'nav'
              ? 'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8]/50 hover:text-[#1D4ED8] transition-all cursor-pointer'
              : 'inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors cursor-pointer'
          }
          aria-expanded={showIosTip}
        >
          <Smartphone className="h-4 w-4" aria-hidden="true" />
          <span className={variant === 'nav' ? 'hidden sm:inline' : ''}>Install App</span>
        </button>
        {showIosTip ? (
          <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-xl">
            On iPhone/iPad: tap <strong>Share</strong> then <strong>Add to Home Screen</strong>.
          </div>
        ) : null}
      </div>
    );
  }

  return null;
}
