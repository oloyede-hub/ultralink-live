# UltraLink Live Collaboration

## Collaboration room interface

`ClinicalWorkspace` owns the existing annotation, frozen-frame and capture-lock state. Both operator and expert use the shared components in `components/live-collaboration/room`; role permissions determine the clinical controls, not the page layout. The obsolete role workspaces and standalone annotation, device-settings and session-navigation panels have been removed after confirming they have no consumers.

The route omits dashboard navigation. Operator controls focus on media, capture and freeze with a floating probe view; experts additionally receive the clinical tool rail and desktop secondary video area. Room surfaces share the design system dark-theme declaration, including popovers and captures. The toolbar fits without horizontal scrolling, with scaled desktop controls and a grouped annotation menu on mobile. A mandatory preflight modal overlays the full-page room and keeps the existing device, speaker and connection checks before joining. Escape and backdrop clicks cannot dismiss it until joined; Leave exits without joining. The toolbar More button reopens device setup during a session. After joining, the dark room fits the ultrasound and normalized annotation layer together within the remaining viewport. Available probe/camera feeds appear in an expandable secondary rail for desktop experts and as picture-in-picture tiles on smaller screens; missing feeds reserve no space.

The Case, Chat, Participants and Captures drawer starts closed. Desktop drawers reduce the stage only when open; below 1280px the same content appears in an accessible modal sheet. A persistent editor portal preserves unsaved text when closing the drawer or changing breakpoints. Case context and attachments use the existing case API. Captures retain the existing save and measurement panels.

Freeze and Capture call the existing browser-frame capture function. Freeze opens Captures, and Resume live releases the frozen frame and capture lock. The toolbar and expert rail use the existing Tool type and command handler; LiveKit and Socket.IO transport code is unchanged.

## LiveKit Cloud setup

Live video and audio now use LiveKit Cloud through livekit-client in the browser and livekit-server-sdk on the backend. The custom peer connection and SDP/ICE signaling transport has been removed. Socket.IO continues to carry authorized application controls and annotations; media travels through LiveKit.

Set these backend environment variables (see .env.example):

    LIVEKIT_URL=wss://your-project.livekit.cloud
    LIVEKIT_API_KEY=your-api-key
    LIVEKIT_API_SECRET=your-api-secret

Keep the API key and secret on the backend. Do not prefix them with NEXT_PUBLIC. Restart the API after configuration changes. The frontend obtains a short-lived room token from the authenticated GET /workspaces/:workspaceId/live-sessions/:sessionId/media/token endpoint after joining the session. Token responses are not cached. LiveKit handles media negotiation, SFU routing, relay connectivity and reconnects; separate application TURN configuration is no longer used.

Apply the capture/pairing migration and regenerate Prisma before starting the API if those changes have not been deployed:

    pnpm --filter backend exec prisma migrate deploy
    pnpm --filter backend exec prisma generate

Serve the frontend and API over HTTPS for phone/device access. FRONTEND_URL must match the origin allowed by the socket gateway. NEXT_PUBLIC_API_URL must be reachable from participating devices. A QR code pointing to localhost cannot be opened from a phone. CASE_UPLOAD_DIRECTORY selects the clinical attachment storage directory.

## Feeds and permissions

Operators select ultrasound capture, probe camera, optional face camera and microphone sources. These publish as separate named tracks: ultrasound, probe, camera and audio. Video uses LiveKit's Camera source; audio uses Microphone. Changing devices replaces the corresponding published track. The expert viewer accepts ultrasound/probe tracks only from host/operator roles, plus probe video from a paired auxiliary camera. Experts publish camera and microphone tracks.

Existing workspace/case authorization and explicit session participation remain authoritative. A workspace role alone does not grant session media access. Session participants must join through the existing HTTP lifecycle before obtaining an account room token. Tokens are bound to one opaque session room, expire after 60 seconds for initial connection, and cannot administer rooms, publish data messages or change their role metadata. LiveKit manages token refresh for established connections. Unknown/observer roles receive no publishing grant.

Phone pairing links carry an opaque secret in the URL fragment, removed from browser history after reading. Pairing expires after five minutes and is single use. Redemption returns a camera credential held in memory, valid for two hours. It authenticates the camera's socket and obtains a video-only LiveKit grant for its bound session. The phone cannot subscribe to room media or access account APIs, chat or annotations. Its video publishes directly to LiveKit; the laptop does not relay it.

Regular participants rejoin the Socket.IO control room on reconnection without unnecessarily replacing their LiveKit connection. Annotation ownership and normalized pointer validation remain enforced on the server. Only session experts publish shared annotations.

## Session lifecycle

The database retains WAITING, ACTIVE and ENDED states. The browser also shows readiness, connection, reconnecting and failed states. Leaving marks the participant as left and removes their LiveKit participant. Ending the session deletes its LiveKit room. Neither a temporary control-socket disconnect nor a temporary media interruption ends the clinical session.

Backend reconciliation runs every ten seconds to remove participants who lost case/session access or whose camera pairing expired or was revoked. Closed cases and ended sessions have their rooms deleted. Only rooms matching sessions in this deployment's database are managed, so a shared Cloud project does not cause another deployment's rooms to be deleted. Failed Cloud cleanup is retried during reconciliation. Meaningful session and saved-capture actions retain the existing audit logging.

LiveKit distributes media independently of the API. Application annotation state is still held in one API process; multiple API replicas need shared control state and a compatible Socket.IO adapter before scaling that part of the application.

## Clinical captures

Normalized overlays follow the actual video aspect ratio. Freeze captures the currently received ultrasound browser frame and available probe frame with separate timestamps. Frozen annotations remain local; resume live to share drawings again.

Save to Case writes PNG files through existing clinical attachment storage. ClinicalCaseAttachment records retain session, author, timestamps, paired-image ID, label, note, dimensions and structured annotations. Probe images keep their own timestamps and do not receive ultrasound overlays. Case details can preview captures with overlays; downloads return the original PNG. Saved captures remain readable after the session ends while case access is valid.

Captures are browser video frames, not machine-native DICOM images. Measurements are uncalibrated pixels. Diagnostic AI, physical calibration and full-session recording are not implemented; recording remains off.

## Verification

Backend tests, from apps/backend after building and applying migrations:

    node node_modules/jest/bin/jest.js livekit --runInBand
    $env:RUN_COLLABORATION_SMOKE='1'
    $env:RUN_LIVE_MEDIA_SMOKE='1'
    node test/collaboration-smoke.cjs

The smoke suite uses temporary local database fixtures and requires working Cloud configuration for media checks. It exercises scoped token grants, workspace/session isolation, invited experts and operators, phone expiry/revocation, annotation ownership, protected captures, idempotent saves and leaving/rejoining. Test fixtures, captures and their Cloud rooms are cleaned up afterward.

Frontend tests, from apps/frontend:

    node --test test/*.test.mjs
    node test/live-media-browser.cjs
    $env:RUN_LIVEKIT_BROWSER='1'
    node test/livekit-cloud-browser.cjs

live-media-browser.cjs checks source contracts. livekit-cloud-browser.cjs launches an isolated headless Chrome profile, imports the actual LiveKit transport modules, and sends generated canvas frames and audio through a temporary Cloud room. It verifies distinct feeds, decoded pixels, source replacement/removal, phone subscription isolation and server-driven participant removal. It deletes its Cloud room and browser profile afterward. Set CHROME_PATH for a nonstandard Chrome installation. No patient images or real devices are used. Frontend regression tests also enforce the 250-line limit for live collaboration components.

## Remaining hardware acceptance

Check the real capture card's resolution/frame rate, image orientation and text legibility. Test phone pairing over HTTPS, camera switching, microphone/speaker feedback and autoplay restrictions. Exercise separate networks, reconnects, device unplugging, multiple experts and long sessions. Compare captured ultrasound/probe timestamps and image quality. Generated-frame tests do not establish physical device compatibility or clinical image quality.
