# Profile page implementation

The authenticated `/profile` page follows the supplied profile design inside the existing dashboard shell. The cover reuses `public/landing/ultrasound-operator.webp`; identity, credentials, memberships and account dates come from authenticated APIs. The onboarding route `/profile/setup` remains available.

## Features

- Six accessible Radix tabs with URL state: Personal Information, Professional Profile, Workspace Roles, Security, Notifications and Preferences. Inactive content is unmounted.
- Editable names, phone, professional title, location and biography; email remains read-only. Professional details reuse the existing title, profession, specialty, registration number, organisation, department and country fields, with optional experience and registration authority.
- Server-derived email verification, account creation and last successful login. Credential verification and MFA have neutral descriptions rather than working-looking controls.
- Current-workspace role in the header, active membership roles, ownership, join dates and switching through the existing auth store. No pending invitations or self-service role editing.
- JPEG/PNG/WebP photo selection, preview, progress, save, removal and initials fallback. Onboarding uses the same uploader. Names/photos update the shared sidebar and navbar immediately.
- Existing password-change endpoint and hashing; changing a password revokes other sessions. Active-session listing excludes expired/revoked sessions and authentication secrets. Revocation checks ownership, blocks subsequent authenticated HTTP requests and disconnects affected sockets on the running backend instance.
- Persisted invitation-email and browser-notification preferences. The invitation sender respects the recipient's email preference; native browser alerts require permission and use generic text. The in-app inbox and security emails remain available.
- Persisted light/dark mode using the existing platform palette and saved IANA timezone. Calendar API boundaries, date placement, time labels, current-time indicator and account timestamps respect the saved timezone, including daylight-saving transitions. The calendar notification button links to the central profile preferences.
- Loading skeleton, retry/error states, missing-field states, responsive layout, scrollable keyboard-accessible tabs and labelled forms.

## Files created

Paths below are relative to the repository root.

| Path                                                                          | Purpose                                                           |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `apps/frontend/src/app/(dashboard)/profile/page.tsx`                          | Dashboard route and Suspense boundary                             |
| `apps/frontend/src/components/profile/profile-page.tsx`                       | Cover, identity, tabs, account/membership cards and quick actions |
| `apps/frontend/src/components/profile/profile-details.tsx`                    | Personal/professional views and forms                             |
| `apps/frontend/src/components/profile/avatar-uploader.tsx`                    | Shared persisted photo workflow                                   |
| `apps/frontend/src/components/profile/profile-security.tsx`                   | Password form and current-user session controls                   |
| `apps/frontend/src/components/profile/profile-preferences.tsx`                | Notification, theme and timezone settings                         |
| `apps/frontend/src/features/profile/schema/profile-edit.schema.ts`            | Frontend field/password validation                                |
| `apps/frontend/test/profile-validation.test.mjs`                              | Validation and protected-field tests                              |
| `apps/frontend/test/profile-browser.mjs`                                      | Isolated Chrome UI checks                                         |
| `apps/backend/src/profile/avatar-validation.ts`                               | MIME, signature and 2 MB size checks                              |
| `apps/backend/src/profile/profile.spec.ts`                                    | Profile, ownership, preference, password and session tests        |
| `apps/backend/src/sessions/sessions.controller.ts`                            | Safe own-session API                                              |
| `apps/backend/test/jest-profile.json`                                         | Focused Jest configuration with project aliases                   |
| `apps/backend/test/profile-smoke.cjs`                                         | Real local HTTP/database checks using temporary fixtures          |
| `apps/backend/prisma/migrations/20261010120000_profile_details/migration.sql` | Five nullable user fields                                         |
| `docs/profile-page.md`                                                        | This implementation report                                        |

## Files modified

- Backend schema: `apps/backend/prisma/schema.prisma`.
- Existing profile APIs: `apps/backend/src/profile/profile.controller.ts`, `profile.service.ts`, `profile.select.ts`, `dto/complete-profile.dto.ts`, `dto/update-preferences.dto.ts`.
- Authentication/session integration: `apps/backend/src/auth/auth.controller.ts`, `auth.service.ts`, `strategies/jwt.strategy.ts`; `apps/backend/src/sessions/sessions.service.ts`, `sessions.module.ts`; `apps/backend/src/realtime/realtime.gateway.ts`, `realtime.module.ts`.
- Existing storage/invitations: `apps/backend/src/storage/storage.service.ts`; `apps/backend/src/workspace/invitation.service.ts`.
- Existing frontend profile contracts: `apps/frontend/src/features/profile/types/index.ts`, `api/profile.api.ts`, `hooks/profile.keys.ts`, `hooks/useProfile.ts`, `hooks/useCompleteProfile.ts`, `hooks/useUpdatePreferences.ts`, `schema/complete-profile.schema.ts`; `apps/frontend/src/features/auth/types.ts` now re-exports the shared profile type.
- Shared identity/navigation: `apps/frontend/src/features/workspace/hooks/use-bootstrap.ts`; `apps/frontend/src/constants/navigation.ts`; `apps/frontend/src/components/layouts/navbar/user-menu.tsx`.
- Onboarding: `apps/frontend/src/components/profile/forms/AvatarForm.tsx` now uses the persisted uploader and no longer saves a temporary `blob:` URL.
- Notifications: `apps/frontend/src/features/notifications/hooks/useNotifications.ts`.
- Calendar: `apps/frontend/src/components/calendar/calendar-dates.ts`, `calendar-event-card.tsx`, `calendar-event-dialog.tsx`, `calendar-page.tsx`, `calendar-preferences.tsx`, `calendar-sidebar.tsx`, `calendar-toolbar.tsx`, `calendar-views.tsx`.
- Regression tests: `apps/frontend/test/calendar-dates.test.mjs`, `workspace-navigation.test.mjs`.

Earlier analytics changes remain in the working tree and are separate from this profile implementation. No new dependencies were required for the profile page.

## Files deleted

`apps/backend/src/profile/dto/upload-avatar.dto.ts` was removed after reference inspection. Its arbitrary URL input is replaced by validated multipart upload; callers and onboarding were updated. Existing shared primitives, onboarding sections and referenced image assets were preserved.

## APIs

All profile/session routes use JWT authentication and obtain the user ID from server authentication context. The global validation pipe rejects unsupported fields; update services also explicitly allowlist fields. Password/refresh hashes, reset and verification tokens, private clinical data and other users' profiles are absent from responses.

| Method / route               | Change                                                                                                                                                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /profile`               | Reused; safe personal/professional data plus email verification, creation/last-login dates and password-sign-in availability                                                                                    |
| `PATCH /profile`             | Reused; allowed names/personal/professional fields, preserving omitted values                                                                                                                                   |
| `PATCH /profile/preferences` | Reused; notification booleans, dark mode and validated IANA timezone                                                                                                                                            |
| `POST /profile/avatar`       | Existing route now takes multipart `avatar`; maximum 2 MB; JPEG/PNG/WebP MIME and header checks                                                                                                                 |
| `DELETE /profile/avatar`     | Added; clears the URL and attempts safe cleanup of the user's stored image                                                                                                                                      |
| `GET /profile/workspaces`    | Added; actual current-user memberships with join dates, including Super Admin memberships. Existing `/workspaces/all` returns platform-wide workspaces for Super Admins and is not an equivalent membership API |
| `GET /sessions`              | Added; unexpired own sessions with a current-session flag and safe metadata                                                                                                                                     |
| `DELETE /sessions/:id`       | Added; revoke another own session. Current session uses the existing Sign out workflow                                                                                                                          |
| `POST /auth/change-password` | Reused; existing validation/current-password check/hashing plus other-session revocation                                                                                                                        |

Photos reuse the configured Supabase provider and existing public workspace-logo bucket, under `avatars/<authenticated-user-id>/<random-id>.<extension>`. Cleanup validates this owned prefix and filename before removing an object. Upload failure preserves the previous reference; database-save failure attempts cleanup of the new object. No temporary browser URL or image bytes are stored in PostgreSQL. A missing storage integration returns a clear service-unavailable response.

## Schema and migration

Added nullable `User.phoneNumber`, `location`, `bio`, `registrationAuthority` (text) and `yearsExperience` (integer). Existing records require no backfill. DTOs cap biography at 500 characters and experience at 0–80 whole years. Names cannot be empty or null. Email, roles and verification fields cannot be changed through these APIs.

Migration: `apps/backend/prisma/migrations/20261010120000_profile_details/migration.sql`. Prisma client generation and migration deployment succeeded on the local development database. The pre-existing pending `20260928090000_platform_activity_indexes` migration was also applied. No production database was changed.

## Validation executed

- Backend: `pnpm exec jest --config test/jest-profile.json --testRegex .spec.ts$ --runInBand`: **175 passed, 9 skipped**, 11 passing suites. Skips are opt-in analytics PostgreSQL tests. The profile suite includes invitation email delivery preferences.
- Frontend: `pnpm exec node --test test/*.test.mjs`: **75 passed**.
- Real local API/database smoke: `pnpm exec node test/profile-smoke.cjs`: **passed**. Covers unauthenticated access, protected fields, foreign-user isolation, strict boolean/name/timezone validation, actual saved preferences, memberships, forged photo rejection, foreign/current-session restrictions, revoked JWTs and password hashing. Only temporary synthetic users/workspaces/sessions were created and cleaned up; real clinical records were not accessed. Cloud storage is disabled in this check.
- Chrome: `pnpm exec node test/profile-browser.mjs`: **passed** against the production frontend with intercepted synthetic API responses. Covers six widths (320, 390, 768, 1024, 1280, 1536), avatar dimensions, URL tabs, repeated quick-action editing, personal/professional saves, password/session controls, notification persistence, shared dark palette, current-workspace role switching and photo preview/upload/removal.
- Frontend and backend TypeScript checks: **passed**. Frontend and backend production builds: **passed**. The frontend was rebuilt after correcting avatar dimensions.
- Changed frontend/backend source lint and full backend source lint excluding generated Prisma files were checked. Repository-wide generated/test-file lint issues are separate; commands and final results are reported with the completed checks.
- `git diff --check`: **passed**.

Browser uploads use fixtures; no real cloud object was uploaded during validation. The authenticated backend rejects forged images in the real local HTTP smoke check; provider-backed success/failure paths are covered with mocks.

## Deferred infrastructure

MFA enrolment/recovery, identity/professional credential approval, phone verification, secure email-change verification, localisation, custom date formats and granular clinical/reminder email subscriptions have no supporting workflow. They were not implemented or presented as working controls. Browser notifications require browser support/permission and an open connected app; a new background push service was not added.
