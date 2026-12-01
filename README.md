# PokerVerse Admin

Operations console for PokerVerse: players, live tables, economy, billing, tournaments, clubs, live-ops, content, moderation, support, analytics, system settings and admin RBAC.

Next.js 16 (App Router, Cache Components, Server Actions), React 19, Tailwind CSS 4, TypeScript. It has no UI kit or chart library. The components and the SVG charts are in `components/`.

## Setup

```bash
npm install
cp .env.example .env.local     # set API_BASE_URL
npm run dev                    # http://localhost:3000 (use -p 3001 if the backend runs on 3000)
```

Running against a local backend:

```bash
cd ../zynga-backend && npm run build && PORT=3100 node dist/main.js
cd ../zynga-admin && echo "API_BASE_URL=http://localhost:3100" > .env.local && npx next dev -p 3001
```

Outside production, the backend creates a dev SUPER_ADMIN, `admin@pokerverse.local` / `ChangeMe!2026`. Its password is temporary, so the console sends you to **/account** to change it before you can do anything else.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `API_BASE_URL` | yes | Backend origin, without `/v1`. Production: `https://pokerverse-backend-production.up.railway.app`. Read only on the server. `NEXT_PUBLIC_API_BASE_URL` is accepted as a fallback, but it is not needed. |
| `COOKIE_SECURE` | no | Turns the `Secure` flag on the session cookie on (`true`) or off (`false`). It defaults to on when `NODE_ENV=production`. Set it to `false` only for a plain-HTTP staging host. |

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build (`-p <port>`) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check (run `npx next typegen` first on a fresh checkout) |

## Architecture

- **API contract**: `lib/admin.contracts.ts` is a byte-identical copy of `../zynga-backend/src/contracts/admin.contracts.ts`. The backend's `npm run contracts:sync` copies it here. The route list is in that file's header comment.
- **Server-only backend access**: `lib/api.ts` calls the backend from Server Components and Server Actions. It attaches `Authorization: Bearer <token>` and maps `{ statusCode, message, code }` errors to `ApiError`. The browser never sees the backend URL or the token.
- **Auth**: the login form is a Server Action. It calls `POST /v1/admin/auth/login` and stores the 8 h JWT in the httpOnly, SameSite=Lax cookie `pv_admin_session` (Secure in production). `proxy.ts` sends any request without that cookie to `/login`. If the backend answers 401, the request is redirected through `/logout`, which clears the cookie and returns to `/login?expired=1`. Signing out is a POST Server Action.
- **Permissions**: `GET /admin/auth/me` runs once per request (`lib/auth.ts`). The navigation and the action buttons are hidden when the role lacks the permission (`lib/nav.ts`, `can()`). The backend still enforces every permission, and a 403 shows a "no permission" state.
- **Mutations**: each module's `actions.ts` holds Server Actions. They validate the form, call the backend and run `refresh()`. `components/ui/action-dialog.tsx` renders the confirmation modal. Destructive and financial actions require a reason, which goes to the audit log. The most dangerous ones (ban, wallet adjustment, maintenance, club delete, tournament cancel) also require typing a confirmation phrase. Wallet adjustments and grants send an idempotency key per form render, so a double submit replays the first result instead of posting twice.
- **Lists**: filters, tabs and the cursor live in the URL search params (plain GET forms). Pagination runs on the server with a cursor (`nextCursor`). Columns sort on the client within the loaded page. Each route has `loading.tsx` and an `error.tsx` boundary, plus inline empty and error states.

## Pages

| Route | What it does |
| --- | --- |
| `/login` | Sign in |
| `/` | KPIs, 14-day signups, DAU and purchases charts. Signups by **platform** (Android/iOS) and by **sign-up method** (Google/Apple/Email/Guest) as donuts, a platform × method chart and a matrix (today, 7 days or 30 days). Queue counters. |
| `/players` | Search and filter by platform, method, status, guest, VIP and sort. Platform and method badges on every row. |
| `/players/[id]` | A header showing where the player came from (platform and sign-up method, plus methods linked later). Sign-in history, wallet, purchases, sessions, reports, suspensions, tickets and notes. Actions: suspend, ban, lift, force logout, reset username, add note. |
| `/games`, `/games/[tableId]` | Live tables. Table detail shows the board, pot and seats (never hole cards). Actions: close (after hand or now), kick. |
| `/tables` | Stake and table templates: create, edit, enable/disable, open a table. |
| `/wallet`, `/wallet/[userId]` | Lookup, global ledger feed, reconciliation, chip debt. Per-user ledger and compensating adjustment. |
| `/billing` | Purchases, refunds, VIP subscriptions, catalog, store re-sync. |
| `/tournaments`, `/tournaments/new`, `/tournaments/[id]` | List, schedule (with blind presets), standings and results, cancel with refunds. |
| `/clubs`, `/clubs/[id]` | Club list. Detail shows members (remove) and chat (delete a message, clear the pin), and the club can be deleted. |
| `/rewards` | Daily ladder editor, mission pools, live events (create and end), chip grants. |
| `/content` | News CRUD, banner CRUD, broadcasts segmented by platform and VIP. |
| `/moderation` | Report queue, case view and resolve (DISMISS, WARN, SUSPEND, BAN), appeals, chat-filter violations, moderation log. |
| `/support`, `/support/[id]` | Tickets (filter, reply, set status, assign) and bug reports. |
| `/analytics` | Platform and method split, app versions, retention cohort heatmap, engagement, revenue and the chip economy, funnel. |
| `/settings` | Maintenance mode, Android and iOS versions and store URLs, feature flags, change history and rollback. |
| `/admins` | Admin users (invite with a one-time temporary password, edit, reset), role matrix, full audit log with before/after diffs. |
| `/account` | Your identity and permissions. Change your password. |

## Deployment

**Vercel**: import the repo and set `API_BASE_URL`. No other configuration is needed.

**Railway / any Node host**: `npm ci && npm run build`, then `npm start -- -p $PORT`. Set `API_BASE_URL` and `NODE_ENV=production`, and serve over HTTPS, because the session cookie is `Secure`.

The console calls the backend from the server, so the backend does not need CORS for the console's origin.

## Security notes

- The admin JWT lives only in an httpOnly cookie. It is never in localStorage or client JavaScript.
- SameSite=Lax plus Server Actions protect against CSRF: Next.js checks the Origin of action POSTs. The only GET with a side effect is `/logout`, and all it does is sign you out.
- `proxy.ts` is an optimistic gate only. The backend verifies the token, the role and the permission on every call.
- Security headers: `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: same-origin` and `noindex`. The `X-Powered-By` header is turned off.
- The console never shows hole cards. Wallet changes are compensating ledger rows only. Every mutation is audited by the backend with the reason you give.
- Restrict who can reach the console: put it behind VPN or SSO in front of the host, or use IP allow-listing. Rotate the bootstrap admin password right away (the console forces this).
