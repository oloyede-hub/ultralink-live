'use client';

import { useEffect, useRef } from 'react';
import { ThemeProvider as NextThemeProvider, useTheme } from 'next-themes';
import { useAuthStore } from '@/features/auth/store/auth.store';

function SavedThemePreference() {
  const profile = useAuthStore((state) => state.profile);
  const isAdmin = useAuthStore((state) => state.user?.role === 'SUPER_ADMIN');
  const { setTheme } = useTheme();
  const appliedPreference = useRef<string | null>(null);
  const profileId = profile?.id;
  const darkMode = profile?.darkMode;
  const hasSavedPreference = profile?.profileCompleted || isAdmin;

  useEffect(() => {
    if (!profileId || !hasSavedPreference || typeof darkMode !== 'boolean') {
      appliedPreference.current = null;
      return;
    }
    const preference = profileId + ':' + darkMode;
    // Theme changes can replace setTheme; only a new saved preference should override a preview.
    if (appliedPreference.current !== preference) {
      appliedPreference.current = preference;
      setTheme(darkMode ? 'dark' : 'light');
    }
  }, [profileId, darkMode, hasSavedPreference, setTheme]);

  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="theme">
      <SavedThemePreference />
      {children}
    </NextThemeProvider>
  );
}
