'use client';

export function OnboardingBackground() {
  return (
    <>
      <div className="pointer-events-none fixed inset-0 -z-20 bg-background" />

      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.08),transparent_30%)]" />

      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.04]"
        style={{
          backgroundImage: 'radial-gradient(circle,#94a3b8 1px,transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
    </>
  );
}
