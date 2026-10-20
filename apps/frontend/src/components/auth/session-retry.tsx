'use client';

export function SessionRetry({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <h1 className="text-xl font-semibold">Unable to load your workspace</h1>
      <p>Please check your connection and try again.</p>
      <button
        type="button"
        className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
        onClick={onRetry}
      >
        Try again
      </button>
    </div>
  );
}
