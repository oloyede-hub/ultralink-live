'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

const slides = [
  {
    eyebrow: 'Connected care, anywhere',
    title: 'Clinical clarity at the speed of care.',
    description:
      'Bring specialists, imaging, and confident decisions together in one secure workspace.',
    image: '/illustrations/auth-healthcare.png',
    imageAlt: 'Clinicians collaborating around medical imaging and AI analysis',
  },
  {
    eyebrow: 'Built for teleradiology',
    title: 'Read together. Respond faster.',
    description:
      'Share studies instantly and keep every conversation close to the case that matters.',
    image: '/illustrations/carosel2.png',
    imageAlt: 'UltraLink Live illuminated logo',
  },
  {
    eyebrow: 'Designed for teams',
    title: 'Expertise without borders.',
    description: 'Make collaboration feel effortless, from first upload to final clinical handoff.',
    image: '/core/screen.png',
    imageAlt: 'UltraLink healthcare mark',
  },
] as const;

interface AuthLayoutProps {
  readonly children: React.ReactNode;
  readonly illustration?: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps): React.JSX.Element {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);

  useEffect(() => {
    if (isCarouselPaused) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveSlide((currentSlide) => (currentSlide + 1) % slides.length);
    }, 5500);

    return () => window.clearInterval(interval);
  }, [isCarouselPaused]);

  const currentSlide = slides[activeSlide];

  return (
    <main className="min-h-screen bg-background">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* Branding */}
        <section
          aria-label="UltraLink highlights"
          className="relative hidden overflow-hidden bg-[var(--brand-panel)] lg:block border-r-2"
          onMouseEnter={() => setIsCarouselPaused(true)}
          onMouseLeave={() => setIsCarouselPaused(false)}
          onFocusCapture={() => setIsCarouselPaused(true)}
          onBlurCapture={() => setIsCarouselPaused(false)}
        >
          <Image
            key={activeSlide}
            src={currentSlide.image}
            alt={currentSlide.imageAlt}
            fill
            priority
            className="object-cover opacity-80 transition-transform duration-1000"
          />

          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,18,32,0.08)_10%,rgba(11,18,32,0.35)_48%,rgba(11,18,32,0.96)_100%)]" />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-cyan-300/10 blur-3xl" />

          <div className="absolute inset-x-0 bottom-0 z-10 p-12 text-white">
            <div
              className="mb-8 flex items-center gap-3"
              aria-label={`Slide ${activeSlide + 1} of ${slides.length}`}
            >
              {slides.map((slide, index) => (
                <button
                  key={slide.eyebrow}
                  type="button"
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={activeSlide === index ? 'true' : undefined}
                  onClick={() => setActiveSlide(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    activeSlide === index ? 'w-12 bg-cyan-300' : 'w-5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200">
              {currentSlide.eyebrow}
            </p>

            <h2 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight">
              {currentSlide.title}
            </h2>

            <p className="mt-4 max-w-lg text-base leading-7 text-white/75">
              {currentSlide.description}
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
