import { useEffect, useState } from 'react';

const DRAWER_STORAGE_KEY = 'synthite_uws_drawer_open';

export function useDrawerState() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(() => {
    const saved = sessionStorage.getItem(DRAWER_STORAGE_KEY);
    if (saved !== null) return saved === 'true';
    return window.innerWidth >= 768;
  });

  useEffect(() => {
    sessionStorage.setItem(DRAWER_STORAGE_KEY, String(isDrawerOpen));
  }, [isDrawerOpen]);

  return [isDrawerOpen, setIsDrawerOpen];
}
