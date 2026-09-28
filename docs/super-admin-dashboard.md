# Super Admin platform dashboard

## Architecture and scope

The global `User.role === SUPER_ADMIN` selects the platform dashboard before workspace-role routing. Platform bootstrap does not require a workspace membership or clinical profile onboarding. Platform queries and navigation are independent of the workspace switcher. Ordinary workspace dashboards retain their membership-based routing and permissions.

Reused: authentication/session store and hooks, JWT/role guards and decorators, Prisma models, existing safe Users API, dashboard metric/section/loading/empty primitives, StatusBadge, buttons/inputs, application shell, notification controls, LiveKitService, StorageService, and RealtimeService. No dependency or duplicate model was added.

New UI components: AdminHeader/date range control, PlatformMetrics, PlatformActivityChart, DistributionChart, WorkspaceList, PlatformActivityFeed, TopWorkspaces, SystemHealth, and the administrative workspace/user/audit directory views. The dashboard composes these rather than containing their implementation. SVG/CSS charts use database aggregates and provide numerical values. Wide workspace tables become mobile cards.

## APIs and authorization

All `/admin/*` endpoints use the existing JwtAuthGuard, RolesGuard and global SUPER_ADMIN decorator:

- `GET /admin/dashboard`: partial-result aggregate dashboard; range=7/30/90/custom, from/to for custom, UTC days, at most 366 days.
- `GET /admin/workspaces`: paginated name search, membership/case/live-session counts.
- `GET /admin/workspaces/:id`: owner contact and administrative counts/role breakdown only.
- `GET /admin/audit-logs`: paginated existing events, date/action/actor search and optional workspace/user filters.
- `GET /admin/system-health`: authenticated bounded probes, cached for 30 seconds.
- `GET /health`: public minimal process liveness (`status: ok`), not a readiness guarantee.

AdminRangeQuery and AdminListQuery validate request parameters. The existing `/users` endpoint gains an optional WorkspaceRole membership filter and safe membership counts; it does not expose auth secrets or create separate expert/operator/manager tables.

## Aggregation and counting

Prisma count/groupBy queries calculate platform metrics, modality counts, membership roles and top workspace case volumes. Parameterized SQL groups historical creation counts by day across ClinicalCase, LiveSession, User and Workspace. Workspace live-session counts are grouped in one bounded query, avoiding N+1 reads. Only aggregate results and bounded directory rows reach the frontend.

Total users excludes soft-deleted accounts. Role distribution counts memberships belonging to non-deleted users, not mutually exclusive people. Current active collaborations combine ACTIVE live sessions and ACCEPTED, unexpired scheduled collaborations without an associated live session on an open case. Historical collaboration counts count LiveSession creation dates, not scheduled requests. Period counts, modality usage, activity and top workspace volumes use the chosen range; total/current metrics and recent workspace summaries remain platform-wide. Volume is not a clinical quality ranking.

Migration `20260928090000_platform_activity_indexes` adds createdAt indexes to User, Workspace, ClinicalCase and LiveSession for date-range aggregation. No new tables or models. The migration is included but has not been applied to a live database.

## Privacy and health

No patient names, clinical content, images, audit metadata, IP addresses, tokens or secrets are returned by the new platform views. Workspace details do not grant clinical access. Audit summaries only show existing enum event types, actor names and timestamps; missing event infrastructure is not simulated.

Database health executes SELECT 1. LiveKit Cloud health uses the existing server-side listRooms client without requesting participant tokens or creating/joining rooms. Storage checks the configured bucket via the existing integration. Only successful remote probes show measured latency. Missing configuration, memory fallback and failures are explicit. API Responding and Socket.IO Initialized describe local process state, not end-to-end service health. Probe errors never return credential-bearing exception text.

## Deliberate omissions

There is no fabricated global search, weather/location, subscription plan, growth percentage, availability, infrastructure status or activity event. Functional search exists on workspace/user/audit directories. Unimplemented platform invitations, reports and settings are omitted from navigation. Existing audit coverage is primarily authentication/security and live-session events. Normal query refetching is used; no new Socket.IO connection or media subscription was added.

## Validation

Centralized backend admin tests live in `apps/backend/test/admin` and use `test/jest-admin.json`. They cover global authorization (including ordinary workspace roles), aggregate/date semantics, privacy-safe selection, partial failures and health behavior. Frontend routing/navigation tests cover Super Admin precedence and workspace-role behavior. The local Chrome harness in `apps/frontend/test/admin-dashboard-browser.cjs` intercepts API calls with isolated synthetic test fixtures; fixtures are never shipped as application data. Browser tests do not validate a deployed database or live third-party integration.

Validation results: backend TypeScript, changed-backend lint and production build passed; 42 centralized admin tests and 26 existing backend tests passed. Frontend TypeScript and production build passed; 11 dashboard dispatch/navigation tests passed. All frontend source lint checks passed with existing warnings. Repository-wide frontend lint remains blocked by existing CommonJS-import and Next module-variable rules in older test scripts. Admin browser checks and Owner/Expert/Manager/Operator browser regressions passed against the production build, including responsive layouts, workspace switching, permission gates, partial errors, retry and empty states. Real deployed database queries and external integration connectivity were not exercised.
