import Link from 'next/link';
import Image from 'next/image';

export function Logo(): React.JSX.Element {
  return (
    <Link href="/" className="flex items-center gap-3">
      <Image src="/core/screen.png" alt="UltraLink" width={60} height={60} />

      <div className="flex flex-col">
        <span className="text-lg font-bold tracking-tight">UltraLink</span>

        <span className="text-xs text-muted-foreground">Healthcare Intelligence</span>
      </div>
    </Link>
  );
}
