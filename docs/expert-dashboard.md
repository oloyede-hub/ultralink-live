# Expert clinical worklist

The expert dashboard is selected by the current WorkspaceMember role. It reuses the
owner dashboard's light card styling and role-neutral DashboardMetricCard,
DashboardSection, SectionState, ClinicalStatus, date formatting and focus styling.
The existing Card, Button, StatusBadge, Table, Weather, authentication/workspace,
profile and SocketProvider infrastructure remain in use.

New focused components provide the expert header, metrics, incoming request,
schedule, pending reviews, paginated assignments and recent collaborations.
No large quick-actions area, AI metrics, fabricated trends or medical images were added.

## Backend contract and authorization

GET /workspaces/:workspaceId/dashboard/expert?tab=all&page=1 returns ExpertDashboardDto.
JwtAuthGuard, WorkspaceGuard and WorkspaceRoles('EXPERT') protect the route.
ClinicalCaseAccessService.scope runs before any dashboard aggregation, and authorization
errors are propagated rather than converted into empty sections.

Every clinical query includes the current workspace and existing case access predicate.
Assignments additionally require the current user's workspace membership. Requests and
scheduled consultations additionally require the current user to be the selected expert.
Live sessions additionally require their participation. Recent sessions require a real
joinedAt record. The caller cannot choose another expert through request parameters.

SUPER_ADMIN follows existing guard behavior, but the service still applies the same
membership/case-access rules used by the collaboration hub and only returns that user's
own work. This endpoint does not create a global cross-workspace inbox.

Database counts, a validated tab parameter and bounded pagination avoid fetching the
whole worklist into the browser. Limits are three incoming requests, five schedule entries,
four reviews, five assignments per page and three completed sessions. Individual section
failures return null and show a retry state. Empty arrays mean genuinely empty sections.

## Metric and filter definitions

- Assigned: PENDING, ACCEPTED or COMPLETED assignments to this expert.
- New: PENDING assignments whose cases are not completed or cancelled.
- In progress: ACCEPTED assignments on OPEN, ASSIGNED or LIVE cases.
- Review: ACCEPTED assignments on REPORTING cases.
- Completed: completed assignments or assignments whose cases are COMPLETED.
- Awaiting review: New plus Review, two disjoint groups. The header describes this
  as outstanding assigned work, without claiming all of it was created today.
- Live requests: PENDING requests addressed to this expert, unexpired and on open cases.
- Today's sessions: accepted scheduled collaborations, future pending collaborations
  overlapping today, plus standalone live consultations overlapping today.
  A scheduled room is counted through its collaboration only, avoiding double counting.
- Next session: the next confirmed, not-yet-started scheduled consultation today.

Today uses Africa/Lagos (WAT), the existing clinical/calendar convention, and is labelled.
The shared dashboard date helper is also used by the owner dashboard.

## Actions and refresh

Accept & Join and Decline call the existing liveExpertApi.respond through useHubAction.
Schedule Join uses the existing collaborationApi.join; live-room links use existing room
routes. Existing backend presenters determine canJoin/canRespond, and the existing
mutation endpoints remain authoritative. No room, token or media connection is created
by merely viewing the dashboard. Expired requests are removed from the actionable card
on the client as well as filtered by the backend.

The existing SocketProvider and live/collaboration update hooks invalidate the expert
query. A 15-second refresh and focus refresh provide fallback updates. Query keys include
workspace, user, tab and page; requests are cancellable. Workspace changes reset the
worklist state. A response from an old workspace does not navigate over the newly
selected workspace.

## Real data limitations

- Presence exists but is automatic: heartbeat sets ONLINE/BUSY and disconnect sets OFFLINE.
  No manual availability setter exists. The header therefore displays actual presence
  and connection status, with no invented dropdown or availability persistence.
- Report and draft-report models are not a working report editor/API in this application.
  Reviews use actual assignment and REPORTING states and open authorized case details.
- Clinical thumbnails are optional and omitted; neutral clinical icons are used.
- No profile honorific is fabricated. The user's actual professionalTitle is shown beside
  their workspace identity.
- Expert navigation contains only implemented permitted destinations: dashboard, assigned
  cases, live collaboration, calendar, messages and professional profile setup.
  Reports, availability settings, billing and empty settings destinations are not added.
- The shared navbar hides invitations from experts/operators. InvitationService already
  enforces OWNER/MANAGER authorization.
- The general clinical-cases page includes all cases the expert may access, which can also
  include consultation invitations. Exact assignment filters/pagination are in this worklist.

Patient reference is the only patient identifier in assignment rows. Request context is
limited to the existing clinical question and request message. IDs are used for routing,
never as displayed fallback case references. Dashboard logs contain section names only.

## Verification

- Frontend and backend TypeScript checks.
- Backend unit suite, including expert-role guard, workspace/user filters, clinical access
  rejection, expiry predicates, bounded pagination, stale presence and partial failures.
- Existing owner/expert routing and workspace-navigation tests, updated for expert links.
- Frontend production build and source lint.
- Local browser harness: start production frontend on port 3105 and run
  node test/expert-dashboard-browser.cjs. It intercepts application API requests with
  test-only fixtures and exercises accept, decline, response conflicts, join, expiry,
  tab/pagination queries, workspace switching, mobile layout and empty/error states.

Full frontend source lint retains the pre-existing explicit-any error in
features/workspace/hooks/useInviteMember.ts and four existing warnings.
No database migration or new dependency is required.
