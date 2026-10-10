'use client';

import { Toaster, ToastBar } from 'react-hot-toast';

export function ToasterProvider() {
  return (
    <Toaster
      toastOptions={{
        style: {
          background: 'var(--popover)',
          color: 'var(--popover-foreground)',
          border: '1px solid var(--border)',
        },
        success: {
          iconTheme: { primary: 'var(--success)', secondary: 'var(--background)' },
        },
        error: {
          iconTheme: { primary: 'var(--destructive)', secondary: 'var(--background)' },
        },
      }}
    >
      {(t) => (
        <ToastBar
          toast={t}
          style={{
            ...t.style,
            animation: t.visible ? 'custom-enter 1s ease' : 'custom-exit 1s ease forwards',
          }}
        />
      )}
    </Toaster>
  );
}
