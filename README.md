# Secret Santa · The Midnight Workshop

A gift exchange app built with Next.js 16 (App Router, Cache Components), SQLite (`bun:sqlite`) and Bun.

## Run it

```bash
bun install
bun run dev          # http://localhost:3000
# production
bun run build && bun run start
```

The scripts use `bun --bun` so Next runs on the Bun runtime, which `bun:sqlite` needs.

## How it works

1. **Host creates a celebration**: name, date, and an optional gift amount. The host enters their name and chooses whether they're in the exchange.
2. **Share**: the host panel shows a QR code and a unique link (`/c/<id>`).
3. **Guests join** by entering their name. A per-celebration httpOnly cookie remembers them. There are no accounts.
4. **Wish lists**: everyone in the exchange adds items, each with an optional link.
5. **Draw names**: the host shuffles everyone into a single gift-giving loop, so nobody draws themselves. Each person then tears open their envelope to see who they're gifting and that person's wish list. The host can reopen the draw to let more people join.

## Config

| Env var         | Default                      | Purpose                                                    |
| --------------- | ---------------------------- | ---------------------------------------------------------- |
| `DATABASE_PATH` | `./data/secret-santa.sqlite` | SQLite file location                                       |
| `APP_URL`       | derived from request headers | Public base URL for share links/QR (set this behind proxies) |
| `ADMIN_USERNAME` | unset (no admin)            | Admin sign-in name. Reserved: nobody can sign up with it. The admin gets **Users** (`/admin`) to make password reset links |
| `ADMIN_PASSWORD` | unset (no admin)            | Admin password. Both must be set for the admin account to exist |

Sign-in is rate limited: 5 failed attempts per username per minute, and 20 failed sign-ins, sign-ups or password resets per IP per minute. The IP comes from `X-Forwarded-For`, so put the app behind a proxy that sets it.
