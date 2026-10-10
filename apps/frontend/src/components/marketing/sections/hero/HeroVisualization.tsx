import Image from 'next/image';
export function HeroVisualization() {
  return (
    <figure className="hero-visual min-w-0 lg:-ml-12 lg:w-[calc(100%+48px)]">
      <Image
        src="/landing/ultrasound-operator.webp"
        alt="Illustration of a sonographer performing an ultrasound examination with a remote imaging expert on the UltraLink Live collaboration screen."
        width={1672}
        height={941}
        sizes="(min-width: 1536px) 790px, (min-width: 1024px) 55vw, calc(100vw - 48px)"
        preload
        className="hero-scene h-auto w-full rounded-2xl lg:rounded-none"
      />
      <figcaption className="mt-3 px-4 text-center text-xs leading-5 text-muted-foreground">
        Illustrative platform preview. No real clinical session or patient record is shown.
      </figcaption>
    </figure>
  );
}
