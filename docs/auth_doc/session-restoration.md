# Session restoration

Access tokens stay in memory. Reloading a protected page restores the session using
an HTTP-only refresh cookie before loading user, profile, and workspace data.

Every successful `/auth/refresh` rotates the cookie and returns only the access
token and token type. Production cookies use `SameSite=None; Secure` for HTTPS
frontend/API deployments on different sites; development uses `SameSite=Lax`.
`FRONTEND_URL` must exactly match the frontend origin allowed by the API CORS
configuration. Browsers that block third-party cookies may require an API proxy
under the frontend site; cookie attributes cannot override that browser setting.

Refreshes share one promise per tab. On browsers with Web Locks (HTTPS or localhost),
the same lock serializes refreshes across tabs so requests use the latest cookie.
Browsers without Web Locks retain per-tab coordination only.

Only authentication failures clear auth or redirect to login. Temporary startup
failures show a retry screen. Refresh tokens include a unique JWT ID and are
SHA-256 digested before bcrypt hashing to avoid bcrypt's 72-byte truncation.
Existing bcrypt hashes migrate on renewal without a database migration.

## Automated checks

- `pnpm --filter backend test:auth`
- `pnpm --filter frontend test:auth`
- `pnpm --filter backend exec tsc --noEmit`
- `pnpm --filter frontend exec tsc --noEmit`

## Deployment verification

With the deployed frontend and API over HTTPS, sign in and confirm the API sets
an HTTP-only, Secure refresh cookie. Refresh the dashboard repeatedly and confirm
successful refresh responses replace the cookie. Repeat in two tabs, then log out
and confirm protected requests fail. Disconnect the network during startup and
confirm the retry screen appears without losing a valid session. Repeat with
third-party cookies blocked to determine whether a same-site API proxy is needed.
