# Velora API

The backend: one TypeScript service (a modular monolith, see ADR-002 in the root README), built with [Hono](https://hono.dev) on Node 22.13+.

## Run it

```bash
cd api
npm install
cp .env.example .env
npm run db:migrate # creates or updates the tables
npm run db:seed    # adds 60 sample people; run again after a new sign-up so some of them like that account
npm run dev        # http://localhost:8787/health
npm test
npm run typecheck
```

To remove the sample people: `delete from users where is_sample;`. The seed refuses to run with `NODE_ENV=production`.

## Conventions (every module follows these)

| Topic | Rule |
|---|---|
| Layout | One folder per module in `src/modules/<name>/`: `routes.ts` (HTTP only), `service.ts` (rules), `repo.ts` (SQL). Modules talk to each other through services, never through another module's tables. |
| Paths | Everything under `/v1`. Nouns, plural where it's a collection: `/v1/posts/:id/applications`. |
| JSON | camelCase keys. Timestamps are ISO 8601 strings in UTC. IDs are UUIDv7 strings. |
| Validation | Every body, query and param is parsed with zod before handler logic. Unknown keys are rejected. |
| Errors | Throw `ApiError(status, code, message)`. The response is always `{ error: { code, message, requestId, details? } }`. The app switches on `code`; `message` is for developers, never shown to users. |
| Auth | `Authorization: Bearer <accessToken>`. Access tokens are short-lived; refresh with `/v1/auth/refresh`. |
| Vocabulary | Roles, languages, skills and places are stored and sent as IDs, never labels (labels are translated in the app). |
| Location | Never return coordinates or kilometres about another user. Distance is a band (ADR-003). |
| Logs | One JSON object per line, with `requestId`. Never log phone numbers, OTP codes or tokens. |
| Tests | `app.request()` against `createApp()`, no port needed. Pure rules get plain unit tests. |
