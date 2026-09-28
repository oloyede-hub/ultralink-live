# Operator clinical worklist

The old operator route still consumed demo data when reviewed. The interrupted implementation had a backend summary and empty component files. The route now uses the completed real-data composition: membership-based header, four metrics, expert assistance hero, primary case worklist, upcoming collaborations and available experts.

## Reuse

Uses the same header, metric cards, worklist, section states and priority badges as other dashboards. Existing `ExpertCard`, `CollaborationCasePicker`, `useHubAction`, request form, calendar and room routes remain authoritative. `ScheduleAction` is shared with the expert dashboard. The hero uses Lucide clinical iconography, not imitation patient imagery.

## Data

`GET /workspaces/:workspaceId/dashboard/operator?tab=all&page=1` is guarded by JWT, selected OPERATOR membership and clinical access scope. It counts only accessible cases and operator-associated consultations/rooms, with five cases per page and bounded secondary lists. It does not download the entire case collection.

My Cases uses existing creator/participation access. In Progress is ASSIGNED/LIVE/REPORTING. Awaiting Expert is a nonclosed case with a pending expert assignment, unexpired live request or future pending consultation. Scheduled is a nonclosed case with an accepted, not-ended consultation without a room. Completed uses COMPLETED. Filters can overlap because a case may have multiple workflows.

Today's Cases includes cases created today, with a consultation overlapping today, or with an operator-participated live room started today or still open. Completed/remaining are subsets of that workload; cancelled cases are not remaining. WAT matches the other dashboards.

Live/Scheduled combines waiting/active rooms and future or ongoing accepted/pending consultations requested by this operator. Appointments already linked to rooms are excluded from scheduled counts. The list prioritizes open rooms, then upcoming appointments.

## Discovery and actions

Expert discovery reuses one eligibility predicate with the existing discovery and create-request service: EXPERT membership in the selected workspace, active account, ONLINE presence seen within 90 seconds and no current session. The current product supports workspace-local live discovery; the dashboard does not expand or narrow that rule. Results are limited to three; Browse experts enters the existing case-based discovery flow. Stale dashboard data does not continue showing availability indefinitely.

Request Live Expert first selects or creates a clinical case. An expert-card Request carries that expert as a preference to the existing form. Discovery rechecks availability, sorts the preferred expert first, and still requires explicit selection and confirmation. No request, session or media connection is created on dashboard load.

No demo patients, scans, trends or fake availability are rendered. Worklist demographics are limited to patient reference and clinical question. Skeletons, retries, empty states, mobile cards and workspace-isolated query keys are shared patterns.

Validation is documented with the manager dashboard. Real database integration and live media calls are not part of the isolated browser tests.
