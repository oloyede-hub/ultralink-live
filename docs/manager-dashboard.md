# Manager clinical operations dashboard

The selected workspace membership selects this dashboard. Global user roles do not select a manager view. Switching workspace remounts the dashboard, resets filters/dialogs, and uses a workspace-and-user-specific query key.

## Reuse and composition

The manager composes the existing operational attention, active-collaboration, schedule, team overview and quick-action components. Shared `ClinicalDashboardHeader`, `DashboardWorklist`, `DashboardMetricCard`, `DashboardSection`, `PriorityBadge`, `ClinicalStatus`, UI table/buttons and loading/error states provide the same visual system across roles. The operator and manager share the new header and paginated worklist; expert and operator share the extracted `ScheduleAction` and priority badge.

New manager-specific pieces are the composition, metrics, typed response and query hook. The layout prioritizes attention and unassigned work, rather than copying the owner's metrics. Desktop has three operational cards and worklist/schedule columns; mobile places team last and schedule before the worklist. The wide worklist uses a table; narrower screens use cards.

## API and authorization

`GET /workspaces/:workspaceId/dashboard/manager?tab=all&page=1` uses JWT authentication, `WorkspaceGuard`, the MANAGER workspace role and `ClinicalCaseAccessService.scope` before any data reads. Authorization failures are not converted into empty results. It reuses the existing bounded operational overview queries, passing the clinical access predicate into them, and adds server-side worklist counts/pagination. This avoids downloading case collections to calculate counts. No new Prisma model or migration is needed for the dashboard.

Tabs: all authorized cases; unassigned open cases with no PENDING/ACCEPTED/COMPLETED expert assignment; in progress ASSIGNED/LIVE/REPORTING; awaiting expert under the existing operational filter; COMPLETED. Pending assignments count as assigned, while declined-only cases are unassigned. Assignment and consultation are distinct: an accepted consultation does not create a case assignment in this dashboard.

Open/attention/live/schedule definitions reuse the existing operational overview. The day uses Africa/Lagos (WAT). Live counts are ACTIVE rooms; upcoming counts are pending future or accepted consultations without an existing room. Counts and pagination are server-side; worklist pages contain at most five cases. Secondary failures produce section-level errors.

## Existing workflows and permissions

Create Case uses `/dashboard/create-case`. Assign Expert and Schedule Collaboration use the existing case picker and respective case routes. The picker now also offers Create new clinical case. Invitations use the existing dialog and backend authorization; no invitation is sent simply by opening the dashboard.

Managers may oversee live case information, but media still requires explicit session participation. Active collaboration View opens the authorized case detail page. The dashboard does not create rooms, fetch tokens, or connect/publish media. Existing Socket.IO hooks invalidate dashboard queries; a 15-second refresh covers changes without an existing broadcast event.

## Deliberate reference differences

Team Members shows real membership totals by role, not decorative online statistics. No new presence aggregation was introduced for managers. The operator's available expert panel uses existing presence-based discovery instead.

Clinical placeholders replace decorative ultrasound pictures; no patient images or full demographics are fabricated. No trends, graphs, professional honorifics, or weather data are invented. Existing weather remains unchanged.

There are no implemented team-management, reports, dedicated experts, invitation-management or manager-settings pages to link from this dashboard. Sidebar links are restricted to implemented permitted routes; invitations remain an action dialog. Owner-only administration stays hidden.

## Validation

Backend: `pnpm exec tsc --noEmit`, `pnpm exec jest --runInBand`, changed-source ESLint.
Frontend: production build, ESLint, `node --test test/workspace-navigation.test.mjs test/owner-dashboard.test.mjs`.
Browser: `node test/clinical-dashboards-browser.cjs` against a local frontend, with isolated synthetic API fixtures. It covers manager/operator switching, responsive layout, filters/pages, action routes, invitation dialog, request flow, join, partial errors and empty states. Browser fixtures are test-only and do not enter production data.

Current checks: 26 backend tests and 10 frontend navigation/dispatch tests passed. Changed dashboard source passes lint. Full frontend lint retains the pre-existing `useInviteMember.ts:18` explicit-any error and four existing warnings (VerifyEmail, the old sparkline, marketing Connection, and use-messages). These are outside the dashboard implementation.

Visual review also corrected shared mobile navbar sizing: invitations use an accessible compact button on small screens, keeping navigation and account controls within the viewport.
