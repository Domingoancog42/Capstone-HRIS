import { useEffect, useRef, useState } from 'react';

export const SIDEBAR_NAVIGATION_DELAY_MS = 1000;

export default function useSidebarNavigationLoader({
  delayMs = SIDEBAR_NAVIGATION_DELAY_MS,
  navigate,
  pathname,
}) {
  const timeoutRef = useRef(undefined);
  const previousPathnameRef = useRef(pathname);
  const [isNavigationLoading, setIsNavigationLoading] = useState(false);
  const [pendingItem, setPendingItem] = useState(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) {
      return;
    }

    previousPathnameRef.current = pathname;

    if (!isNavigationLoading && !pendingItem) {
      return;
    }

    if (typeof window !== 'undefined' && timeoutRef.current !== undefined) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }

    setIsNavigationLoading(false);
    setPendingItem(null);
  }, [isNavigationLoading, pathname, pendingItem]);

  const handleSidebarSelect = (item) => {
    if (!item?.path || item.path === pathname) {
      return;
    }

    if (typeof window === 'undefined') {
      navigate(item.path);
      return;
    }

    if (timeoutRef.current !== undefined) {
      window.clearTimeout(timeoutRef.current);
    }

    setPendingItem(item);
    setIsNavigationLoading(true);

    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = undefined;
      navigate(item.path);
    }, delayMs);
  };

  return {
    handleSidebarSelect,
    isNavigationLoading,
    pendingItem,
  };
}
