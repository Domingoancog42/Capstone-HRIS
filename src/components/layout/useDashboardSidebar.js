import { useEffect, useState } from 'react';

const SIDEBAR_COLLAPSE_STORAGE_KEY = 'hris_sidebar_collapsed';
const MOBILE_BREAKPOINT = 960;

function getStoredCollapsedState() {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY) === 'true';
}

export default function useDashboardSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(getStoredCollapsedState);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const syncViewportState = () => {
      if (window.innerWidth > MOBILE_BREAKPOINT) {
        setIsMobileOpen(false);
      }
    };

    syncViewportState();
    window.addEventListener('resize', syncViewportState);

    return () => {
      window.removeEventListener('resize', syncViewportState);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, String(isCollapsed));
  }, [isCollapsed]);

  const handleMenuToggle = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT) {
      setIsMobileOpen((currentValue) => !currentValue);
      return;
    }

    setIsCollapsed((currentValue) => !currentValue);
  };

  const closeMobileSidebar = () => {
    setIsMobileOpen(false);
  };

  return {
    closeMobileSidebar,
    handleMenuToggle,
    isCollapsed,
    isMobileOpen,
  };
}
