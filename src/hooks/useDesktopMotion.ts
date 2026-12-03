import { useEffect, useState } from 'react';

export interface MotionCapabilities {
  isDesktop: boolean;
  hasFinePointer: boolean;
  isPageVisible: boolean;
}

export function useMotionCapabilities(): MotionCapabilities {
  const [capabilities, setCapabilities] = useState<MotionCapabilities>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return { isDesktop: true, hasFinePointer: false, isPageVisible: true };
    }
    return {
      isDesktop: window.matchMedia('(min-width: 1024px)').matches,
      hasFinePointer: window.matchMedia('(hover: hover) and (pointer: fine)').matches,
      isPageVisible: typeof document !== 'undefined' ? !document.hidden : true,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    const update = () => {
      setCapabilities({
        isDesktop: desktopQuery.matches,
        hasFinePointer: pointerQuery.matches,
        isPageVisible: typeof document !== 'undefined' ? !document.hidden : true,
      });
    };

    update();
    desktopQuery.addEventListener('change', update);
    pointerQuery.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);

    return () => {
      desktopQuery.removeEventListener('change', update);
      pointerQuery.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return capabilities;
}
