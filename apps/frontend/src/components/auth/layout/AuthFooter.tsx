import Link from 'next/link';

interface AuthFooterProps {
  readonly text: string;
  readonly linkText: string;
  readonly href: string;
}

export function AuthFooter({ text, linkText, href }: AuthFooterProps) {
  return (
    <footer className="text-center text-sm">
      <span className="text-muted-foreground">{text} </span>

      <Link href={href} className="font-medium text-primary hover:underline">
        {linkText}
      </Link>
    </footer>
  );
}
