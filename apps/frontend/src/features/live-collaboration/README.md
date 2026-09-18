# Live collaboration

- api/: HTTP adapters for live requests, sessions, captures, phone pairing, schedules and hub data.
- hooks/: React Query queries/mutations, cache updates, polling, socket subscriptions, media lifecycle and flow state.
- types/: shared domain and media types.
- lib/: LiveKit transport, frame conversion and formatting helpers.

Components consume feature hooks and keep rendering and local UI interactions. They do not import HTTP adapters, Axios or React Query. Query keys, workspace-scoped endpoints and request IDs are preserved so the existing realtime invalidation and retry behavior continue to work.

The live-collaboration-feature.test.mjs suite checks the component boundary, 250-line component limit, API contracts and capture upload metadata.
