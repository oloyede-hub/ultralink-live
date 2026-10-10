import Link from 'next/link';
import Image from 'next/image';

export function Logo(): React.JSX.Element {
  return (
    <Link href="/" className="flex items-center gap-3">
      <Image src="/core/screen.png" alt="UltraLink" width={60} height={60} />

      <div className="flex flex-col">
        <span className="text-xl font-bold tracking-tight sm:text-2xl">
          UltraLink <span className="text-primary">Live</span>
        </span>
      </div>
    </Link>
  );
}
