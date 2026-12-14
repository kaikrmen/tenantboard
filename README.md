# tenantboard

A project board where people and AI assistants work on the same data under the same rules.

**Live demo:** https://tenantboard.vercel.app

This is a personal portfolio project by Carmen Cecilia Leon. It is small on purpose, so that every part can be read in one sitting.

![The entrance: an apartment building at dusk, with three keys to choose from](docs/entrance.png)

## In five minutes

**What it is.** A board where a team keeps its tasks as cards and moves them from "to do" to "done". Many teams use the same program and the same database, like tenants in one building, and no team can see into another one. An AI assistant can also work on the board, but only with the key you give it and under the same rules as a person.

**What it is good for.**

- A small company that follows its projects and wants an assistant to tidy up the list on Friday, without giving it the power to delete anything.
- An agency with twenty clients in one system, where mixing up two clients must be impossible and not just unlikely.
- A developer who has to build a product for many customers and wants to see one way to keep their data apart, with the tests that prove it.

**Try the live page (one minute).**

1. Open https://tenantboard.vercel.app and pick the **Admin** key. You now have a flat of your own with sample cards. Nobody else can see it, and it is cleared out after two hours.
2. Drag a card into another room. The lamp of the room shows where it will land.
3. Press **Activity** to see who did what.
4. Press **Viewer** under "Your key". The buttons to change things disappear, and the server would refuse them too.

**Run it and send a first request.** You need Node 24. No database and no configuration.

```bash
git clone https://github.com/kaikrmen/tenantboard.git
cd tenantboard
npm ci
npm run demo
```

Open http://127.0.0.1:3000, enter as admin, press **API keys** and create one. Copy it and ask for your boards from a second terminal:

```bash
curl http://127.0.0.1:3000/api/boards -H "authorization: Bearer PASTE_YOUR_KEY"
```

You get the names of your two boards. The [API](#api) section continues from here, and [MCP](#mcp) shows how to connect an assistant.

### En español

**Qué es.** Un tablero donde un equipo guarda sus tareas como tarjetas y las mueve de "pendiente" a "listo". Muchos equipos usan el mismo programa y la misma base de datos, como vecinos de un edificio, y ninguno puede ver lo que hay en la casa de otro. Un asistente de IA también puede trabajar en el tablero, pero solo con la clave que tú le das y con las mismas reglas que una persona.

**Para qué sirve.**

- Una empresa pequeña que da seguimiento a sus proyectos y quiere que un asistente ordene la lista los viernes, sin darle permiso para borrar nada.
- Una agencia con veinte clientes en un solo sistema, donde mezclar los datos de dos clientes tiene que ser imposible, no solo poco probable.
- Alguien que va a programar un producto para muchos clientes y quiere ver una forma de separar sus datos, con las pruebas que lo demuestran.

**Pruébalo en un minuto.** Abre https://tenantboard.vercel.app/?lang=es y elige la llave **Admin**. Ya tienes un departamento propio con tarjetas de ejemplo, que nadie más puede ver y que se vacía después de dos horas. Arrastra una tarjeta a otro cuarto: la lámpara te muestra dónde va a caer. Abre **Actividad** para ver quién hizo qué. Después cambia a **Visita** y verás que ya no puedes modificar nada.

**Úsalo en tu computadora.** Necesitas Node 24. Ejecuta los cuatro comandos de arriba, abre http://127.0.0.1:3000, entra como admin, crea una clave en **Claves de API** y úsala en el comando `curl` para pedir tus tableros.

## The problem

Products that serve many customers from one database have two recurring risks. A query that forgets the tenant filter shows one customer the data of another. And an AI assistant that gets its own back door ends up with different rules from the people it works for.

tenantboard answers both:

- PostgreSQL itself separates the tenants. A query without a tenant returns nothing.
- The web UI, the REST API and the MCP server call one service layer, so permissions, version checks and the audit log are the same for everyone.

## The interface

Tenants share one building and cannot see through the walls. That is what row-level security does, so the interface is drawn as that building. Neighbours are shadows behind curtains. Ask a window what is inside and it answers "0 rows".

You pick a key to your own flat: viewer, editor or admin. Inside, the four columns are four rooms. The lamp in a room is on when it has cards, and it also comes on when you hold a card over it, so you can see where the card will land.

![The board: four rooms with their lamps on](docs/board.png)

The page speaks English and Spanish. It starts in English and remembers your choice. Changing the language is a power cut: the building goes dark and the lights come back window by window. All sentences are in `src/web/words.ts`, and a missing translation does not compile.

All drawings are SVG made for this project, in `src/web/art`. The neon sign is a set of strokes, not a font.

## Working on it

`npm run demo` uses PGlite, a real PostgreSQL that runs inside the Node process. Its data is gone when you stop it.

To work on the code, run `npm run dev` (API) and `npm run dev:web` (UI with hot reload) in two terminals.

Things worth trying:

1. Enter as admin, move a card, then open **Activity**.
2. Select a card with Tab and press Alt with an arrow key. Focus stays on the card and a screen reader hears its new place.
3. Open the same card in two tabs and save both. The second one explains the conflict and keeps what you typed.
4. Switch to viewer. The controls disappear, and the server refuses the same requests if you send them by hand.

## Architecture

```mermaid
flowchart LR
  browser["React UI"] -->|"session cookie + CSRF token"| rest["REST routes"]
  script["Scripts"] -->|"API key"| rest
  assistant["AI assistant"] -->|"API key, streamable HTTP"| mcp["MCP tools"]
  rest --> services
  mcp --> services["Services<br/>permissions, versions, audit"]
  services --> tenant["withTenant<br/>one transaction, SET LOCAL"]
  tenant -->|"role tenantboard_app"| pg[("PostgreSQL<br/>row-level security")]
  migrate["npm run db:migrate"] -->|"owner role"| pg
```

| Path | What is there |
| --- | --- |
| `migrations/` | Tables, policies and grants. Start here to understand the tenant boundary. |
| `src/server/db/` | The `withTenant` transaction and the two drivers: PostgreSQL and PGlite |
| `src/server/services/` | All business rules. No HTTP in here. |
| `src/server/http/` | REST routes, MCP tools, CSRF and headers |
| `src/shared/contract.ts` | Zod schemas and types used by the API, the MCP tools and the UI |
| `src/web/` | React UI. `art/` has the drawings, `use-card-drag.ts` and `use-card-motion.ts` the movement. |
| `api/index.ts` | Entry point on Vercel. `src/server/main.ts` is the entry point everywhere else. |

## Design decisions

The three that shaped the project have their own records:

- [PostgreSQL row-level security is the tenant boundary](docs/adr/0001-row-level-security-as-tenant-boundary.md)
- [REST and MCP are two doors to one service layer](docs/adr/0002-one-service-layer-for-rest-and-mcp.md)
- [Stateless instances and a private workspace for each visitor](docs/adr/0003-stateless-deployment-and-private-demo-workspaces.md)

Smaller choices:

| Choice | Reason | Price |
| --- | --- | --- |
| Fastify, not NestJS | Fifteen routes and five services do not need a container for dependency injection. Plugins give scoped hooks, and `inject` tests the whole HTTP stack without a port. | No built-in module structure. A large team may want one. |
| SQL in the services, no ORM | Policies, grants and advisory locks are the point of the project. An ORM would hide them. | Row types are written by hand. |
| A version number on each card | Two people can edit at once. The second write gets a 409 with the current card and nobody loses text silently. | Clients must send the version they read. |
| Moves are optimistic, edits are not | A dragged card has to land at once. An edit dialog can wait for the answer, which makes a conflict easy to explain. | Two patterns instead of one. |
| Reordering renumbers the column | It is one statement for at most 100 cards and never runs out of space between two positions. | Does not suit columns with thousands of cards. |
| Own drag code on pointer events, about 130 lines | The card has to lift, follow, land in its slot and go back on a conflict. The built-in HTML drag shows a fixed picture instead. | Touch is left to scrolling, so every card also has a Move button. |
| Movement plays after the layout changed | The new order is rendered first, then each card slides from its old place. Moves by keyboard, mouse or another person all look the same, and nothing waits for an animation. | Positions are measured after each render of the board. |
| Native dialogs and popovers | The browser supplies focus handling and Escape. No UI library to ship. | Older browsers are not supported. |

## Security

| Risk | What stops it |
| --- | --- |
| Reading or writing another tenant | Row-level security, a role that owns nothing, foreign keys that include the tenant, and a startup check that refuses a role able to bypass policies |
| A tenant left behind on a pooled connection | The tenant is set with `SET LOCAL` semantics inside each transaction. The PostgreSQL tests use a single connection for everything to prove it. |
| Stolen session or key table | Only SHA-256 hashes are stored. The secrets have 256 random bits, so a slow password hash would add cost and no safety. |
| Script reading the session | `HttpOnly`, `Secure`, `SameSite=Strict` cookie with the `__Host-` prefix |
| Forged requests from other sites | A CSRF token derived from the session, a `Sec-Fetch-Site` check on every write, and JSON bodies only |
| Injected script | Content security policy that starts from `default-src 'none'` and has no `unsafe` sources. React escapes card text. |
| An API key used to gain rights | Keys carry scopes, cannot manage other keys and cannot be traded for a session |
| Bad input | Every body, query, path and cursor goes through a strict schema. Unknown fields are an error. |
| Editing history | The app role can insert into the audit log and read it. It has no permission to change or delete entries. |
| A missing secret | Outside local mode the process exits if `DATABASE_URL` or `CRON_SECRET` is missing |

### Rate limiting

Requests are limited to 200 a minute per address, and 10 a minute for new demo workspaces. **The counters live in the memory of one instance.** On Vercel several instances may run, so the real limit is higher. It stops a runaway script, not an attack. The limit on live demo workspaces is counted in the database and does hold everywhere.

For a limit in front of all instances, add a rate limiting rule for `/api/*` in the Vercel firewall. The free plan includes one.

## API

Every error has the same shape: `{ "title", "status", "code", "detail" }` with the type `application/problem+json`.

| Method and path | Permission |
| --- | --- |
| `GET /api/boards` | `board:read` |
| `GET /api/boards/:id` | `board:read` |
| `GET /api/boards/:id/cards?status=&limit=&cursor=` | `board:read` |
| `POST /api/boards/:id/cards` | `card:write` |
| `PATCH /api/cards/:id` | `card:write` |
| `POST /api/cards/:id/move` | `card:write` |
| `DELETE /api/cards/:id?version=` | `card:delete` |
| `GET /api/audit?limit=&cursor=` | `audit:read` |
| `GET`, `POST /api/api-keys`, `DELETE /api/api-keys/:id` | `key:manage` |

Viewers have `board:read`. Editors add `card:write`. Admins have all of them.

Create a key in the UI (admin, **API keys**), then:

```bash
export BASE=http://127.0.0.1:3000
export KEY=tbk...   # the key you copied

curl -s $BASE/api/boards -H "authorization: Bearer $KEY"

BOARD=...           # an id from the answer
curl -s "$BASE/api/boards/$BOARD/cards?limit=2" -H "authorization: Bearer $KEY"

curl -s -X POST $BASE/api/boards/$BOARD/cards \
  -H "authorization: Bearer $KEY" -H 'content-type: application/json' \
  -d '{"title":"Order new signs","status":"backlog"}'

CARD=...            # the id of the new card
curl -s -X POST $BASE/api/cards/$CARD/move \
  -H "authorization: Bearer $KEY" -H 'content-type: application/json' \
  -d '{"status":"doing","index":0,"version":1}'
# Send the last one again: 409 version_conflict, with the current card in the answer.
```

### MCP

The endpoint is `/mcp` (streamable HTTP, stateless). Tools: `list_boards`, `list_cards`, `create_card`, `update_card` and `move_card`. With Claude Code:

```bash
claude mcp add --transport http tenantboard $BASE/mcp --header "Authorization: Bearer $KEY"
```

Then ask: "Which cards are in review on the website board? Move the oldest one to done."

## Tests

```bash
npm test             # PGlite, no setup
npm run lint
npm run typecheck
npm audit
```

63 tests in five files:

- `tenant-isolation`: reads, writes and foreign keys across tenants, tried directly in SQL as the application role
- `api`: sessions, CSRF, roles, validation, conflicts, paging, limits and the audit log
- `mcp`: the official MCP client against a real HTTP server, scopes and key handling
- `board-view`: keyboard moves, rollback, queued moves, failed loads, both languages and an axe accessibility check
- `config`: refusing to start without secrets, and equal security headers on Vercel and in the app

The same suite runs against a PostgreSQL server when `TEST_DATABASE_URL` is set to the restricted role. CI does both.

## Deploying to Vercel

You need a PostgreSQL 15 or newer. Any host works. Use its pooled address for the app and its direct address for migrations.

1. Create an empty database called `tenantboard`.
2. Run the migrations from your computer, as the owner. This also creates the role `tenantboard_app` and gives it the password you choose.

   ```bash
   npm ci && npm run build:server
   MIGRATION_DATABASE_URL='postgresql://OWNER:...@DIRECT_HOST/tenantboard?sslmode=require' \
   APP_DB_PASSWORD='a long random password' \
   npm run db:migrate
   ```

3. Import the repository in Vercel. `vercel.json` sets the build, the function, the headers and the daily job.
4. Set these variables for Production, then deploy:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | The pooled address with the user `tenantboard_app`. Some poolers add a project suffix to the user name. |
   | `CRON_SECRET` | 16 or more random letters and digits, for example from `openssl rand -hex 32` |

Set the function region in Vercel to the one closest to your database. Each operation takes several round trips.

The free plan runs cron jobs once a day, at some point in the chosen hour. That is enough here, because expired workspaces are already closed and the job only deletes their rows.

The `Dockerfile` runs the same app on any container host. It needs the same two variables, respects `PORT`, and answers health checks at `/api/health`.

## Limitations

- The only way to sign in is the demo. A real product would add an identity provider. The session and role code would stay the same.
- API keys are static bearer tokens. A public MCP server should offer the OAuth flow from the MCP specification.
- Boards and columns are fixed. You can work on cards but not create a board.
- Other people's changes appear within ten seconds by polling, not instantly.
- Text on cards can contain instructions aimed at an assistant. The tool description says to treat it as data and key scopes limit the damage, but no server can rule this out.
- The app is built to run behind a transaction-mode pooler and the tests cover the property that matters, a connection shared between tenants. They do not include a real pooler.

## License

[MIT](LICENSE). The typefaces Londrina Solid and Atkinson Hyperlegible Next are under the SIL Open Font License.
