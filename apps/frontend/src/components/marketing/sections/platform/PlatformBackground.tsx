'use client';

export function PlatformBackground(): React.JSX.Element {
  return (
    <>
      <div
        className="
          absolute
          inset-0
          -z-20
          bg-[radial-gradient(circle_at_center,rgba(37,99,235,.08),transparent_70%)]
        "
      />

      <div
        className="
          absolute
          inset-0
          -z-10
          opacity-30
          [background-image:linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)]
          [background-size:48px_48px]
        "
      />
    </>
  );
}
