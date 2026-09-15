# Live Collaboration Hub

The sidebar opens /dashboard/live-collaboration. The page reads clinical collaboration activity without obtaining LiveKit tokens or creating sessions. The optional ?view=history view shows paginated session history.

## Existing workflows

Request Live Expert and Schedule Collaboration use the same shared clinical-case picker as Calendar, then navigate to the existing case-specific workflows. Existing case entry points retain their known case ID. Active sessions navigate to their existing preflight room; scheduled sessions use the existing collaboration join endpoint and its 10-minute admission window. Expert responses use existing request/notification services.

## Read API

GET /workspaces/:workspaceId/live-collaboration?section=active|upcoming|requests|recent&page=1

Each section returns items, total, page and pageSize. Active/upcoming/request pages hold three records; history pages hold six. Sections load and retry independently. Existing socket events invalidate hub queries; a 15-second polling fallback covers workspace activity. This read endpoint allows 120 requests/minute to accommodate four independently refreshed sections; other endpoint limits are unchanged.

WorkspaceGuard and ClinicalCaseAccessService scope every query. Owners and managers can see workspace activity; other members see permitted cases and collaborations involving them. Visibility never grants session entry: canJoin additionally requires participation, an open case and the applicable session/schedule state. Session entry is revalidated by the existing APIs. Current sessions from the user's presence record appear first. Foreign workspace records are not returned.

Upcoming appointments exclude those already associated with a session, preventing duplicate cards. Requests include outstanding requests and response updates from the last seven days. Expired requests are displayed using existing expiry timestamps without mutating records on hub reads. History uses the existing ENDED state; no fabricated completion/no-show statuses or parallel records are introduced. Hub responses omit patient references, histories and request message bodies.

## UI

The implementation reuses SectionHeader, Card, Button, Badge, Avatar, EmptyState, Table and Sheet. Desktop shows three operational sections and a session-history table. Mobile stacks sections and renders history cards. The shared mobile sidebar now has a working menu trigger, focus trapping and Escape dismissal. Colors follow the existing theme; the hero uses lightweight decorative vector artwork.

There is no Reports destination in the current application, so the hub does not add an inactive Reports link.

## Verification

From apps/backend after building:

    $env:RUN_HUB_SMOKE='1'
    node test/collaboration-hub-smoke.cjs

The test creates temporary local fixtures for owners, managers, operators, experts and another workspace. It checks visibility, workspace isolation, join eligibility, expiration, pagination, deduplication, revoked access and read-only behavior.

From apps/frontend:

    node --test test/*.test.mjs
    node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3105
    node test/collaboration-hub-browser.cjs

The browser test uses Chrome with synthetic API responses. It checks desktop/mobile layout, navigation, case selection, expert actions, isolated section failures and no automatic session/token calls. Set CHROME_PATH or HUB_TEST_URL for a different local setup. Authorization is verified separately by the real backend fixture suite.
