import Image from 'next/image';

interface AuthLayoutProps {
  readonly children: React.ReactNode;
  readonly illustration?: React.ReactNode;
}

export function AuthLayout({ children, illustration }: AuthLayoutProps): React.JSX.Element {
  return (
    <main className="min-h-screen bg-background">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* Branding */}
        <section className="relative hidden lg:block overflow-hidden">
          <Image
            src="/illustrations/auth-healthcare.png"
            alt="UltraLink illustration"
            fill
            priority
            className="object-cover"
          />

          {/* Dark overlay for text readability */}
          <div className="absolute inset-0 bg-primary/40" />

          {/* Content */}
          <div className="absolute inset-x-0 bottom-0 z-10 p-12 text-white">
            <h2 className="text-3xl font-bold">AI-powered Clinical Decision Support</h2>

            <p className="mt-2 text-white/90">
              Helping clinicians make faster and more confident decisions.
            </p>
          </div>
        </section>
        {/* Form */}
        <section className="flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </main>
  );
}
