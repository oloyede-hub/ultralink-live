'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { useUpdatePreferences } from '@/features/profile/hooks/useUpdatePreferences';

export default function ThemeToggle(): React.JSX.Element {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const updatePreferences = useUpdatePreferences();

  const toggleTheme = (): void => {
    if (updatePreferences.isPending) return;
    const previousTheme = theme ?? 'system';
    const darkMode = resolvedTheme !== 'dark';
    setTheme(darkMode ? 'dark' : 'light');
    updatePreferences.mutate(
      { darkMode },
      {
        onError: () => {
          setTheme(previousTheme);
          toast.error('Unable to save your theme preference. Please try again.');
        },
      },
    );
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      disabled={updatePreferences.isPending}
      className="border border-border rounded-lg size-9 cursor-pointer"
      aria-label="Toggle dark mode"
      aria-busy={updatePreferences.isPending}
    >
      <Sun className="hidden dark:block size-[1.1rem] text-muted-foreground" />
      <Moon className="dark:hidden size-[1.1rem] text-muted-foreground" />
    </Button>
  );
}
