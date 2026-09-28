# Owner dashboard

The owner view uses the selected workspace membership. Unknown memberships do not
fall back to the owner dashboard. The existing expert, manager and operator views,
authentication, shell and workspace switcher remain in place.

## Data contract

GET /workspaces/:workspaceId/dashboard/owner is protected by JwtAuthGuard,
WorkspaceGuard and WorkspaceRoles('OWNER'). The existing guard also permits
platform super administrators. Every query is scoped to the requested workspace.
OwnerDashboardDto contains metrics and five independently recoverable sections;
a null section means unavailable, never an empty result or zero count.

The service reuses ClinicalCase, ClinicalCaseAssignment, LiveExpertRequest,
LiveSession, ScheduledCollaboration and WorkspaceMember. Counts and member grouping
run in the database. List limits are 3 active sessions, 4 attention cases, 5 scheduled
collaborations and 5 recent cases. This avoids downloading an entire case collection
to compute dashboard statistics. No new database models or migrations are needed.

- Open cases: no closedAt, excluding COMPLETED and CANCELLED.
- High priority: open cases with HIGH or EMERGENCY priority.
- Live sessions: ACTIVE sessions, scoped through their clinical case.
- Upcoming collaborations: unstarted accepted collaborations that have not ended,
  plus pending collaborations whose start time has not passed.
- Awaiting expert: open non-live cases with a pending expert assignment, unexpired
  live request, or future pending collaboration; also cases without any accepted
  expert assignment/request/collaboration.
- Today's workload: cases created today or with a pending/accepted scheduled
  collaboration overlapping today. Completed is the COMPLETED subset of that
  same workload, not a separate population.
- Attention: awaiting-expert cases plus REPORTING cases, highest priority first.
  The displayed elapsed time is explicitly time since the case was updated.
- Team: all current memberships, including OWNER in the total.

Today uses Africa/Lagos (WAT), matching existing clinical case and scheduling views.
This is labelled in the UI. The workspace currently has no configurable timezone.
The client refreshes every 30 seconds and on focus, with workspace-scoped query keys,
request cancellation, loading skeletons, section retries and a stale-data warning.

## Reuse and limitations

The UI reuses Card, Button, StatusBadge, Table, Weather, current-user and workspace
hooks, the existing case picker for request/schedule flows, InviteMemberDialog and
existing case/create/calendar/collaboration routes. View opens the case, leaving
session admission to the existing case/session flow.

No fabricated trends, percentages, scans, weather, presence, users or statistics
are used. Patient reference is the only patient identifier in this DTO. Internal
IDs are used for routing, never rendered as case references.

Presence reliability has not been established, so online counts are omitted.
Session captures are optional and are omitted. Cases without an assigned operator
or expert say Unassigned. Cases without a reference say Clinical case/View case.

There is no implemented /people page, so team counts do not link to it; invitations
use the existing dialog. The clinical cases page does not consume attention-filter
query parameters, so View all leads to its existing unfiltered list. Reports,
billing and invitations pages are not introduced as placeholder routes.

## Verification

- Frontend and backend: pnpm exec tsc --noEmit
- Frontend: pnpm build
- Backend: pnpm exec jest --runInBand
- Frontend: node --test test/owner-dashboard.test.mjs test/workspace-navigation.test.mjs
- Local browser: start the production frontend on port 3105, then run
  node test/owner-dashboard-browser.cjs. All application API requests are intercepted
  with synthetic test fixtures; this does not create clinical records or invitations.
- Lint the changed source files. Full frontend lint currently reports a pre-existing
  explicit-any error in features/workspace/hooks/useInviteMember.ts plus five warnings.
