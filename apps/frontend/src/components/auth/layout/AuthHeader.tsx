interface AuthHeaderProps {
  readonly title: string;
  readonly description: string;
}

export function AuthHeader({ title, description }: AuthHeaderProps) {
  return (
    <header className="space-y-2 text-center">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>

      <p className="text-muted-foreground">{description}</p>
    </header>
  );
}
