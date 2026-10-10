# UltraLink Live analytics

The authenticated `/analytics` page uses real workspace-scoped PostgreSQL aggregates. It follows the existing app shell and shared light/dark tokens. There are no production fixtures, fallback numbers or generated insights.

## API and access

`GET /workspaces/:workspaceId/analytics?range=30&page=1`

- `range`: `7`, `30` (default), `90`, or `custom`.
- Custom dates: `from=YYYY-MM-DD&to=YYYY-MM-DD`, inclusive calendar dates, maximum 366 days.
- All grouping and filtering uses UTC and an exclusive upper SQL bound. Comparisons use the immediately preceding interval of identical length.
- Participant/workload tables use a shared page number and ten rows per table. Counts remain available even when a requested page has no rows.
- JWT and WorkspaceGuard protect the route. The service independently requires a current workspace membership, including for administrators. Workspace role determines scope.
- Owners/managers receive workspace-wide analytics. Experts receive only sessions they actually joined, their assignment workload and their scheduled collaborations. Operators receive their created/assigned case workload and sessions they initiated or actually joined.
- Personal reports never include another member's participation/workload table. Recent case links use the existing clinical case authorization service and omit links when current access has expired.
- Super administrators use the existing `/dashboard` platform view and guarded `/admin` APIs. The new workspace endpoint does not provide global reporting.

One consolidated response supplies all page sections. SQL aggregates run in a repeatable-read transaction; no per-person network queries or unbounded clinical records are returned. Queries select only required fields, not patient names, case titles, clinical questions or report contents. Query keys include user, workspace, membership role, dates and page, and never retain another workspace's report as placeholder data.

## Metrics

| Metric                        | Definition                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Total consultations           | Sessions created during the selected period. Operator scope restricts these to sessions initiated or joined by the operator.                                                                |
| Expert consultations attended | Sessions with the current expert's actual participant join timestamp in the period; invitations are excluded.                                                                               |
| Completed consultations       | Scoped sessions currently `ENDED`, with an end timestamp in the period, regardless of creation date. This is not case completion.                                                           |
| Unique experts                | Distinct expert participant memberships with an actual join in the period; repeated sessions do not multiply this count. Owners/managers only.                                              |
| Expert consultation time      | Sum of valid full session durations for ended sessions the expert joined, ending in the period.                                                                                             |
| Operator cases created        | Cases created by the current operator in the period.                                                                                                                                        |
| Average session duration      | Mean `(endedAt - startedAt)` in minutes for scoped ended sessions ending in the period. Missing starts/ends and negative durations are excluded and coverage is displayed.                  |
| Change                        | Percentage versus the preceding equal-length period. A zero baseline produces a neutral “No prior baseline”, not invented growth.                                                           |
| Status distribution           | Current `WAITING`, `ACTIVE`, `ENDED` status of sessions created/attended in the period. This cohort differs from the completion KPI's end-date cohort.                                      |
| Cases created                 | Scoped cases created in the period. For experts, this is the creation activity of their assigned cases, not cases they authored.                                                            |
| Cases assigned                | Distinct scoped cases with recorded assignment dates in the period; personal views restrict assignment rows to the current membership. The series counts distinct cases within each bucket. |
| Cases completed               | Scoped cases currently `COMPLETED` with `closedAt` in the period.                                                                                                                           |
| Active cases                  | Cases created in the period whose current status is neither completed nor cancelled.                                                                                                        |
| Awaiting assignment           | Cases created in the period, currently `OPEN`, without a pending, accepted or completed assignment.                                                                                         |
| Upcoming collaborations       | Pending/accepted, unstarted collaborations with future start times inside the selected dates. Use custom dates to include future schedules.                                                 |

Expert participation tables use actual joins. Their completed counts/minutes use end dates in the period, so attendance and completion counts may differ. Operator tables aggregate author/initiator activity. Recent activity derives only recorded case creation and session creation/join/end timestamps, limited to eight items; it does not invent audit events.

## Charts and presentation

- Recharts `AreaChart`/`Area` KPI sparklines and consultation trend with a gradient fill, axes, grid, legend and custom tooltip.
- Recharts `PieChart`/`Pie`/`Cell` status donut with total and a readable count/percentage legend; empty data uses a neutral empty ring.
- Recharts `BarChart`/`Bar` clinical workflow chart.
- Every chart uses `ResponsiveContainer`. Main charts enable Recharts accessibility support; decorative sparklines are hidden from assistive technology. Tables have captions and scoped headers.
- Daily buckets for up to 31 days; seven-day buckets anchored to the selected start date for longer ranges.
- Responsive cards, locally scrollable tables, custom-date validation, skeletons, actionable retry and real empty states.
- App shell width uses available container width rather than `100vw`, avoiding a scrollbar-width horizontal overflow.

## Files

Created:

- Backend: `apps/backend/src/workspace/analytics.dto.ts`, `analytics.service.ts`, `analytics.spec.ts`, `analytics-postgres.spec.ts`; `apps/backend/test/jest-analytics.json`.
- Frontend: `apps/frontend/src/app/(dashboard)/analytics/page.tsx`; `apps/frontend/src/components/analytics/{analytics-dashboard.tsx,analytics-charts.tsx,analytics.types.ts,use-analytics.ts}`; `apps/frontend/test/analytics-browser.mjs`.
- This implementation report.

Modified:

- `apps/backend/src/workspace/workspace.controller.ts` and `workspace.module.ts`: register the guarded API/service.
- `apps/frontend/src/constants/navigation.ts` and `test/workspace-navigation.test.mjs`: analytics access for all four workspace roles.
- `apps/frontend/src/components/layouts/app-shell.tsx`: available-width sizing.
- Frontend package: Recharts; backend development package: PostgreSQL type definitions. The locally updated pnpm lockfile is ignored by the existing repository configuration.

Deleted: none. No existing analytics route, obsolete analytics implementation or mock data was present. Existing shared dashboard charts remain referenced and were preserved.

## Validation

- 20 analytics unit/PostgreSQL tests pass. The opt-in PostgreSQL suite ran against the local development server using only TEMP tables inside a transaction, always rolled back. It covers workspace isolation, personal roles (including an owner invited as an expert elsewhere), date boundaries, consultation counts, distinct joins, missing/negative duration timestamps, averages, case closure semantics, zero datasets, invalid dates, comparisons and pagination.
- 18 relevant frontend workspace/navigation/dashboard/authorization regression tests pass.
- Backend TypeScript and production build pass.
- Frontend TypeScript and production build pass; one rebuild encountered a transient Google Fonts fetch failure before retry.
- Analytics changed-file lint passes. Backend source lint passes with nine existing unused-disable warnings. The complete backend `eslint .` run terminated at Node's approximately 2 GB heap limit without producing a complete report. Full frontend lint still reports 36 existing errors and nine warnings, primarily CommonJS browser-test imports and an unrelated test's `module` variable.
- Browser checks use synthetic intercepted APIs against a local production build, not patient data or a real media session. Checks cover Recharts rendering, six widths (320–1536px), shared light/dark palette, date/custom filters, workspace switching, pagination, errors/retry, empty states and all four role views.
- Formatting and `git diff --check` pass.

Run unit tests from `apps/backend` with `pnpm exec jest --runInBand --config=test/jest-analytics.json`. Set `ANALYTICS_TEST_DATABASE_URL` to an authorized local PostgreSQL test connection to enable the TEMP-table integration suite. Run browser checks from `apps/frontend` with `pnpm exec node test/analytics-browser.mjs` against a production frontend on port 3105, or set `ANALYTICS_TEST_URL` to another localhost URL.

## Schema limits

- There is no independent examination-completed timestamp. The report explicitly distinguishes ended consultations and completed cases.
- Participant join/leave records are not a comprehensive connection history. Expert time is full consultation duration, not individual connected minutes.
- Case assignment rows retain their recorded assignment date and current state, not a complete reassignment event history. Case completion uses the current completed state and recorded closure date, not historical snapshots.
- Status/active/awaiting counts describe current state within the selected creation/attendance cohort; they cannot reconstruct past state transitions.
- No fabricated report events, retention rates, feature-adoption metrics, patient details or owner-visible global workspace rankings are added.
