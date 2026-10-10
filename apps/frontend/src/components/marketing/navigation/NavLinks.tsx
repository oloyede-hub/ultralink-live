import Link from 'next/link';
import { navigation } from '@/data/navigation';
export function NavLinks() {
  return (
    <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6">
      {navigation.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          {item.title}
        </Link>
      ))}
    </nav>
  );
}
