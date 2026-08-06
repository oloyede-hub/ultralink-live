import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';
import { Toast, ToastBar, Toaster } from 'react-hot-toast';
import { APP_NAME, APP_TAGLINE } from '@/constants/app';

const montserrat = Montserrat({
  subsets: ['latin'],
  display: 'swap',
  style: ['normal', 'italic'],
  variable: '--font-montserrat',
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryProvider } from '@/providers/QueryProvider';
import { AppInitializer } from '@/providers/AppInitializer';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.className} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>

      <body className="min-h-full flex flex-col">
        {/* <AppInitializer> */}
        <QueryProvider>
          <Toaster
            {...(t: Toast) => (
              <ToastBar
                toast={t}
                style={{
                  ...t.style,
                  animation: t.visible ? 'custom-enter 1s ease' : 'custom-exit 1s ease forwards',
                }}
              />
            )}
          />
          <TooltipProvider>{children}</TooltipProvider>
        </QueryProvider>
        {/* </AppInitializer> */}
      </body>
    </html>
  );
}
