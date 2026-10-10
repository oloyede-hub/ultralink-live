# UltraLink Live hero redesign report

Implemented in the existing Next.js application using the two supplied image assets and the subsequently supplied landing-page reference. No dependencies were added.

The hero uses a light navigation bar, a two-column desktop composition with a blended operator image, the requested collaboration headline and copy, blue demo CTA, working How It Works anchor, audience indicators and a rounded four-feature strip. Tablet and mobile stack the composition and use two and one feature columns respectively. The original logo asset and /login authentication route are preserved. Resources opens a real FAQ section. Pricing is omitted because no destination exists.

All Request a Demo buttons open an email draft to buorecode@gmail.com with subject "UltraLink Live Demo Request". The existing /contact and /about routes remain untouched; both currently display Coming Soon. The hero image is labelled as illustrative marketing material, with no actual patient record or session implied.

## Files created

- `apps/frontend/public/landing/hero-background.webp`
- `apps/frontend/public/landing/ultrasound-operator.webp`
- `apps/frontend/src/components/marketing/sections/hero/FeatureStrip.tsx`
- `apps/frontend/HERO_REDESIGN.md`

## Files modified

- `apps/frontend/src/components/marketing/sections/trust/TrustBadge.tsx`

- `apps/frontend/src/components/marketing/sections/platform/PlatformNode.tsx`

- `apps/frontend/src/components/marketing/sections/platform/PlatformBackground.tsx`

- `apps/frontend/src/app/globals.css`
- `apps/frontend/src/app/page.tsx`
- `apps/frontend/src/components/marketing/motion/index.ts`
- `apps/frontend/src/components/marketing/navigation/Logo.tsx`
- `apps/frontend/src/components/marketing/navigation/MobileMenu.tsx`
- `apps/frontend/src/components/marketing/navigation/NavLinks.tsx`
- `apps/frontend/src/components/marketing/navigation/Navbar.tsx`
- `apps/frontend/src/components/marketing/sections/ProblemSection.tsx`
- `apps/frontend/src/components/marketing/sections/cta/CTASection.tsx`
- `apps/frontend/src/components/marketing/sections/footer/Footer.tsx`
- `apps/frontend/src/components/marketing/sections/hero/Hero.tsx`
- `apps/frontend/src/components/marketing/sections/hero/HeroActions.tsx`
- `apps/frontend/src/components/marketing/sections/hero/HeroBadge.tsx`
- `apps/frontend/src/components/marketing/sections/hero/HeroContent.tsx`
- `apps/frontend/src/components/marketing/sections/hero/HeroVisualization.tsx`
- `apps/frontend/src/components/marketing/sections/hero/index.ts`
- `apps/frontend/src/components/marketing/sections/platform/PlatformSection.tsx`
- `apps/frontend/src/components/marketing/sections/platform/platform.data.ts`
- `apps/frontend/src/components/marketing/sections/trust/TrustSection.tsx`
- `apps/frontend/src/components/marketing/sections/trust/trust.data.ts`
- `apps/frontend/src/components/marketing/sections/why-ultralink/WhyUltraLinkSection.tsx`
- `apps/frontend/src/components/marketing/sections/workflow/WorkflowSection.tsx`
- `apps/frontend/src/data/navigation.ts`

## Files deleted

- `apps/frontend/src/components/marketing/background/DotPattern.tsx`
- `apps/frontend/src/components/marketing/background/Glow.tsx`
- `apps/frontend/src/components/marketing/background/GridPattern.tsx`
- `apps/frontend/src/components/marketing/background/Herobackground.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/Connection.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/ConnectionLayer.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/Core.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/FloatingNode.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/GlowLayer.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/IntelligenceCore.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/NodeData.ts`
- `apps/frontend/src/components/marketing/intelligence-core/OrbitRing.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/ParticleLayer.tsx`
- `apps/frontend/src/components/marketing/intelligence-core/index.ts`
- `apps/frontend/src/components/marketing/motion/Floating.tsx`
- `apps/frontend/src/components/marketing/sections/hero/HeroStatus.tsx`
- `apps/frontend/src/components/marketing/sections/hero/HeroStatusItem.tsx`
- `apps/frontend/src/components/marketing/sections/hero/hero.data.ts`

The deleted background, intelligence-core and hero status files were used solely by the replaced hero. Repository searches found no remaining consumers outside these removed groups, including imports, exports and configuration references. Floating had no remaining consumer after removing the old hero wrappers; its barrel export was removed. Shared animation wrappers used by other sections remain. Obsolete scan and ambient-breath keyframes were removed; clinical viewing and dashboard styles were retained.

## Image optimisation

| Asset               |      Source PNG | Production WebP | Dimensions |
| ------------------- | --------------: | --------------: | ---------- |
| Abstract background | 1,340,821 bytes |    15,198 bytes | 1672 ? 940 |
| Ultrasound operator | 2,436,761 bytes |   435,724 bytes | 1672 ? 941 |

Combined image payload reduced by approximately 88%. Original supplied PNGs are retained as source assets; production references use WebP. Both images use next/image, responsive sizes and preloading. The operator image has explicit dimensions, natural aspect ratio and no object-cover crop. A desktop mask blends its left edge into the supplied background. No duplicate collaboration interface or status card was added.

## Validation

- `pnpm.cmd --filter frontend exec tsc --noEmit`: passed on final source.
- `pnpm.cmd --filter frontend build`: passed on final source, generating all 30 static pages and retaining dashboard, authentication and clinical routes.
- `pnpm.cmd --filter frontend exec eslint src/app/page.tsx src/components/marketing src/data/navigation.ts`: passed.
- `pnpm.cmd --filter frontend lint`: failed with 36 existing errors and 9 warnings, largely CommonJS browser-test imports and a module variable in an existing test. None were reported in the affected marketing code.
- Prettier check of the changed hero, navigation, landing entry and CSS: passed.
- `git diff --check`: passed.
- Production Chrome checks at 1440, 768, 390 and 320 pixels: images load, natural operator aspect ratio is preserved, no horizontal overflow, every landing anchor resolves and demo CTAs use the supplied email. Feature column counts are 4/2/1/1.
- Mobile drawer: keyboard Enter opens it; selecting How It Works closes it. Reduced-motion preference disables smooth scrolling.
- Desktop and mobile production screenshots were inspected.
- Final production HTML includes the demo email destination.
- Removed hero identifiers and animation references were searched again; no broken references remain.

## Remaining issues and limits

Full-project lint remains blocked by the unrelated existing errors above. Existing /contact and /about pages remain Coming Soon. Demo requests use the visitor's email application; there is no new booking backend. The browser checks cover landing-page behavior; authenticated clinical workflows were not exercised end to end. Pre-existing edits to theme preferences, profile forms, workspace bootstrap and root layout were preserved.

An intermediate build encountered malformed generated development types while development and production commands were both active. The owned development server was stopped and only its generated .next/dev cache was removed; the final build passed with development stopped. Browser interactions were verified against production, avoiding the development server's blocked cross-origin HMR connection.

## Dark-mode follow-up

Added a marketing-site scope around the landing page and to the mobile menu portal. Its dark tokens use #0B1220 page backgrounds, #121E30 cards, #F1F5F9 headings, #A8B8CC secondary text, #293B52 borders and #60A5FA accent text/icons. Primary action buttons retain #2563EB with white text; accent text and action fills use separate tokens. Clinical and dashboard dark tokens and the existing theme preference provider remain unchanged.

Hero, navbar, logo text, badges, audience indicators, feature strip, captions and secondary buttons now use semantic theme tokens. Other landing sections inherit the scoped palette. Platform cards use raised surfaces, status icons use success/warning/info tokens, and the grid uses var(--border) directly instead of wrapping its colour value in hsl(). The final CTA has its own blue panel token and explicit contrasting button colours in both themes.

Removed the mobile background's object-fit: fill stretch. The image now retains cover sizing and fades to the page background; only the abstract background fades in dark mode. The clinical illustration keeps its natural colours and aspect ratio. Desktop blending now softens the top and bottom edges, audience indicators occupy three desktop columns, and mobile hero spacing is reduced.

Validation on the follow-up: production build, standalone TypeScript, affected-marketing ESLint and git diff --check passed. Production Chrome checks passed in light and dark themes at 1440, 768, 390 and 320 pixels. Verified image loading, no horizontal overflow, 4/2/1/1 feature columns, working anchors and email CTAs, keyboard Enter/Escape drawer behavior, dark portal colours and white secondary CTA text. Computed styles confirmed that the global dark primary colour differs from the scoped marketing primary, so clinical tokens were preserved. Dark desktop hero/CTA and light mobile screenshots were inspected.

## Platform-wide dark theme rollout

At the user's request, the marketing palette is now the global application dark theme. This supersedes the earlier marketing-only scope described above. Dark dashboards, sidebars, forms, cards, popovers, dialogs, menus and clinical collaboration surfaces share navy backgrounds, pale headings, muted secondary text and blue accents. The marketing scope now contains only its dedicated CTA panel colours.

Global sidebar and chart tokens now follow this palette. Shared primary buttons use separate brand-button fill tokens with white text, while primary links, icons and selection accents use the lighter dark-mode blue. Admin distribution charts now consume the shared chart variables. Collaboration hub cards use semantic surfaces instead of fixed slate colours. The phone camera page and forced-dark clinical surfaces inherit the same palette, including clinical text and panel tokens. Authentication image panels use the shared navy brand panel. Toast notifications now inherit popover text, surface and border colours and semantic success/error icon colours. Imaging/video pixels and authentication/theme persistence behavior were not changed.

Files changed in this rollout:

- apps/frontend/src/app/globals.css
- apps/frontend/src/components/ui/button.tsx
- apps/frontend/src/components/dashboard/admin/distribution-chart.tsx
- apps/frontend/src/components/collaboration-hub/hub-hero.tsx
- apps/frontend/src/components/live-collaboration/phone-camera-page.tsx
- apps/frontend/src/components/auth/layout/AuthLayout.tsx
- apps/frontend/src/providers/ToasterProvider.tsx

Validation: final production build, standalone TypeScript, affected-component ESLint, Prettier and git diff --check passed. Temporary dark-mode variants of the existing owner, expert and admin browser suites passed against mocked API fixtures, including explicit assertions for the global navy background and blue accent. The clinical room suite passed across both roles and ten viewport sizes after its temporary check was adapted to open device setup using the existing More button. Dashboard and clinical room screenshots were inspected. The original room test expects automatic preflight opening, but the existing app intentionally opens it manually; application session behavior and the committed test were left unchanged. Browser fixtures do not initiate real media sessions.
