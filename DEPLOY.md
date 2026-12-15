# DEPLOY.md — how this site actually goes live

_Written 2026-08-20 after an hour was lost assuming otherwise. Read this before touching anything
about publishing._

## ⚠ Pushing to GitHub does NOT update the live site

`git push` updates the repo and rebuilds GitHub Pages at
`https://fullylucid.github.io/oudkempeneet-cafe-pitch/`. That address is the **pitch
artifact**. It is *not* what the client's customers see, and for a long time the registry listed
it as "live", which is exactly what caused the confusion.

**The client's real site is `https://www.oudkempeneetcafe.nl/`** and it is served by a **Cloudflare
Worker** in Dave's account:

```
worker:   aged-mountain-afcf        (Workers static assets)
domains:  oudkempeneetcafe.nl, www.oudkempeneetcafe.nl   (Worker custom domains)
account:  DAVE_CF_ACCOUNT   token: DAVE_CF_TOKEN   (~/.config/shmorganism/secrets.env)
```

Because both hostnames are **Worker custom domains**, there is no proxied origin. Consequences
that wasted a lot of time and will waste yours:

- Zone **cache purge does nothing** — there is no zone cache in front of this.
- **Development mode does nothing**, for the same reason.
- A cache-busting query string returns the *old* page, because it is not a caching problem at all.
- `dig` shows `AAAA -> 100::`, Cloudflare's placeholder address. **That record is the tell**: it
  means a Worker or Pages custom domain serves the hostname, never a proxied origin.

## ⚠ The client's repo has the NARROW guard — carry `.assetsignore` in every patch

`cafe-home` (the client's own repo, which is what actually deploys) still carries the short
`.assetsignore`: `*.md`, `*.json`, `.assetsignore`, `.gitignore`, `.github/`. This mirror's guard
is much wider and has grown twice since.

**So when ordering work propagates to `cafe-home` as a patch, `.assetsignore` must travel IN THAT
PATCH.** If it does not, the gap is transplanted rather than fixed, and the next deploy publishes
whatever the narrow list misses. Today that would include `beheer/` — the menu manager — which is
not a page with a private URL: it is an open edit screen for the café's prices, sitting on the
café's live business domain. It is the worst thing in this repo to leak and the repo is one
careless propagation away from doing it.

Check after any propagation, against the live domain:

```sh
for f in beheer/site/index.html ordering/site/index.html src/tally.js migrations/0001_schema.sql; do
  curl -s -o /dev/null -w "$f %{http_code}\n" "https://www.oudkempeneetcafe.nl/$f"; done   # all 404
```

## ⚠ Internal docs must never ship as public assets

`wrangler deploy` uploads **everything** in the assets directory. On 2026-08-24 this file itself
was published to the client's domain and served at `https://www.oudkempeneetcafe.nl/DEPLOY.md`
until it was noticed — it names the Cloudflare account and token variables, the worker name and our
internal process. Strip internal files from the staging copy before deploying:

```sh
rm -f /tmp/cafe/site/DEPLOY.md
# Leave .assetsignore alone. The file committed at the repo root IS the guard, and `git archive`
# has just copied it here. This line used to be `printf 'DEPLOY.md\n*.md\n' > …/.assetsignore`,
# which narrowed the guard back to the two patterns that had already failed once — ROOM.json
# matched neither and shipped. Widen the committed file instead; never rewrite it at deploy time.
```

The publish snippet below does the same `rm`. **After every deploy, check that it worked:**

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://www.oudkempeneetcafe.nl/DEPLOY.md   # must be 404
```

## To publish

```sh
set -a; . ~/.config/shmorganism/secrets.env; set +a
export CLOUDFLARE_API_TOKEN="$DAVE_CF_TOKEN" CLOUDFLARE_ACCOUNT_ID="$DAVE_CF_ACCOUNT"

mkdir -p /tmp/cafe/site && git archive HEAD | tar -x -C /tmp/cafe/site
cat > /tmp/cafe/wrangler.toml <<'TOML'
name = "aged-mountain-afcf"
compatibility_date = "2026-08-01"
[assets]
directory = "./site"
not_found_handling = "404-page"
TOML
cd /tmp/cafe && rm -f /tmp/cafe/site/DEPLOY.md                      # never ship internal docs
# Leave .assetsignore alone. The file committed at the repo root IS the guard, and `git archive`
# has just copied it here. This line used to be `printf 'DEPLOY.md\n*.md\n' > …/.assetsignore`,
# which narrowed the guard back to the two patterns that had already failed once — ROOM.json
# matched neither and shipped. Widen the committed file instead; never rewrite it at deploy time.
npx --yes wrangler@latest deploy
```

Takes effect **immediately** — no cache wait. Wrangler only uploads changed files.

**Rollback**: previous versions are retained on the Worker; roll back with
`wrangler rollback` or via the Cloudflare dashboard. Check before assuming a bad deploy is fatal.

## Verify after publishing — on the real domain, not localhost

An HTTP `200` proves bytes exist, not that the page is right. Compare content:

```sh
curl -sL https://www.oudkempeneetcafe.nl/menu -o /tmp/live.html
md5sum /tmp/live.html menu.html      # must match
```

Then load it in a browser at 390px and count what actually renders. On 2026-08-20 the menu was
verified at **110 prices visible in each of nl/de/en**, no overflow, no JS errors.

## Menu content rules

The menus come from the client as **per-language PDFs** (Menukaart + Drankenkaart). Latest set and
extracted text: `~/shmorganism/soma/state/merritt/assets/oudkempen-menus-2026-08-19/`.

- Every item and price comes from the PDF **verbatim, per language**. Never translate — each
  language page carries the client's own wording.
- **Dutch and German use a comma** (`€ 25,95`); **English uses a point** (`€ 25.95`). Keep each
  language's own convention; do not normalise.
- Verify **mechanically**, never by eye: extract every price from each language and diff against
  that language's PDF, both directions — zero mismatches and zero orphans. These are real prices in
  front of a customer at a table.
- All three languages live in the `I18N` object in `menu.html`; the inline markup is only the
  default rendering, so counting inline prices undercounts badly.

## Ordering menu: its own card, and D1 is the truth from the first seed onward

The takeaway menu is **not** the restaurant menu: Dave's takeaway card (studio group msg 136,
2026-10-23) has its own prices and its own dishes. Its source is `data/takeaway.json`, transcribed
from that card; `menu.html` is the restaurant page only and feeds nothing in ordering. The ordering
backend reads the menu from **D1**, seeded from `data/menu.json`, which `tools/build-menu.py`
produces from `data/takeaway.json`. Until the menu manager (Part Two) exists, a menu change is:

1. edit `data/takeaway.json` (names in nl/en/de, price in cents, category, choices);
2. `python3 tools/build-menu.py`, then `python3 tools/build-bestellen.py` and `python3 tools/build-beheer.py`;
3. `python3 tools/gen-seed.py data/menu.json migrations/0002_seed_menu.sql` while no D1 has applied
   0002 — after that, a NEW migration number, never an edit of an applied one;
4. `python3 tests/test_menu.py` (must pass; it pins every price on the card) and apply the migration.

Categories, their order, their labels and their notes (e.g. "Maximum 2 sauces") live in
`data/takeaway.json` too; no template keeps a category list of its own. The ordering *mechanics*
are tested against a frozen copy of the old restaurant menu, `tests/fixtures/menu.json`, because it
exercises what the card does not (21% alcohol, never-orderable rows, an invented choice).

**The schema freezes the same way the seed does.** `migrations/0001_schema.sql` may still be
edited today only because it has never been applied — there is no `d1_databases` binding, no
`database_id` and no `d1 execute` anywhere in this tree (checked 2026-09-06). The moment it is
applied to any D1, it is frozen and every change after it takes a new migration number. The
failure mode if you edit an applied migration is not a merge conflict you would notice; it is an
environment that quietly lacks a column, and finds out at the first write.

Per-item VAT (`vat_rate`) and `orderable` are **client-signed values** (`tools/gen-vat-sheet.py`
makes the sheet). Do not change them in code because a category rule says so; change them because
the signed sheet says so. Gate: merritt-studio `oudkempeneet-ordering-PHASE1-GATE.md`, condition 8.

## Ordering app (bestellen.) — build and test before any PR

```
python3 tools/build-bestellen.py          # ordering/site/index.html from the template + data/menu.json + src/tally.js
python3 tests/test_menu.py && node tests/tally.test.js
```
`src/tally.js` is THE totals function (cart, Worker, emails, bookkeeper sheet all use it — gate
condition 6). The page inlines it at build time; the Worker requires it. Change it in one place.
The built page is a sandbox until step 4: it shows the payload the till would receive and never
calls an API. Previews go to the STUDIO's Cloudflare account, never the client's.

## Ordering Worker (bestellen.) — deploy, secrets, go-live

```
worker:    oudkempen-bestellen           (ordering/worker/wrangler.toml; assets = ordering/site)
test URL:  https://oudkempen-bestellen.dave-f36.workers.dev   (robots: Disallow until the custom domain)
live host: bestellen.oudkempeneetcafe.nl  (custom domain — attached on Schyler's go, see below)
D1:        oudkempen-bestellen  b52c8305-806a-4cee-99cf-aa62f424476e  (migrations/ applied 2026-11-12: 0001, 0002 — FROZEN from here on)
secrets:   SEAL_KEY (wraps the MultiSafepay key at rest), SETUP_TOKEN (the go-live link)
email:     Cloudflare Email Routing send binding, from bestellen@oudkempeneetcafe.nl to the café inbox (must be a VERIFIED destination)
cron:      */5 — reconcile pending orders, retry unsent alerts
```

Deploy (from `ordering/worker/`, after `python3 tools/build-bestellen.py` at the root):

    set -a; . ~/.config/shmorganism/secrets.env; set +a
    CLOUDFLARE_API_TOKEN="$DAVE_CF_TOKEN" CLOUDFLARE_ACCOUNT_ID="$DAVE_CF_ACCOUNT" npx -y wrangler@4 deploy

Never from a push (gate cond. 2): Workers Builds is not connected and must not be for this Worker.
Rollback = `wrangler rollback` (versions are retained). A menu change after today = a NEW migration
file (`wrangler d1 migrations apply oudkempen-bestellen --remote`); never edit 0001/0002 again.

**Where the MultiSafepay key lives.** Not in Workers Secrets and not in the repo: it is pasted on the
go-live page, checked against MultiSafepay (which also tells test from live), sealed with `SEAL_KEY`
(AES-GCM) and kept in D1 `settings.msp_key_sealed`. Rotating `SEAL_KEY` orphans the sealed copy —
paste the key again. `settings.msp_mode` says which platform the Worker talks to.

**Go-live page.** `https://<host>/golive?t=<SETUP_TOKEN>` until `GOLIVE_UNTIL` (wrangler.toml vars) or
until `wrangler secret delete SETUP_TOKEN`. It shows six steps that turn green from real state, and
takes the key, a test alert and a €0,01 test order. Tokens are handed over privately, never in the
Telegram group.

**Opening to customers (Schyler's go, recorded with a handle), in this order:**
1. Steps 2–5 green on the go-live page (inbox verified, LIVE key, one paid test).
2. Add to wrangler.toml: `routes = [{ pattern = "bestellen.oudkempeneetcafe.nl", custom_domain = true }]` and deploy.
   Step 6 turns green on the first request to that host.
3. On www: `_redirects` with `/bestellen https://bestellen.oudkempeneetcafe.nl 302` and `/order …` (Q28),
   deploy the www Worker per the top of this file, verify the internal-paths 404 list.
4. `curl https://bestellen.oudkempeneetcafe.nl/api/health` → `mode: live`; robots now allows `/`.
5. Hand merritt the handles for the cafe-home patch.

Nothing in `ordering/worker/` is ever published on www: `.assetsignore` excludes `ordering/` and `*.toml`.

## Back office (/beheer) — staff login and opening hours

The café's own admin lives on the ordering Worker at `bestellen.oudkempeneetcafe.nl/beheer`
(source: `ordering/worker/src/admin.js`, pages in `ordering/site/beheer/`). Stage 1 is the login and
the opening hours; the menu manager, orders and settings follow as their own PRs.

**Login.** No passwords. A staff member types their address and gets a one-time link (15 minutes,
single use, opened with a button so a mail scanner cannot spend it). Sessions last 30 days. The
database holds only SHA-256 hashes of link tokens and session ids. Staff are the rows of table
`staff`; while it is empty, the first login request makes the verified order inbox its owner
(`settings.alert_to`, else the built-in café inbox; only once `alert_verified_at` is set). The mail goes
through the same Email Routing binding as order alerts, so **a staff address must be a verified
Email Routing destination** or its link is never delivered. To add someone: verify the address in
Cloudflare (Email → Email Routing → Destination addresses), then

    npx -y wrangler@4 d1 execute oudkempen-bestellen --remote --command "insert into staff(email,role) values('name@example.com','staff')"

To lock someone out at once: set `disabled_at` on their `staff` row (their sessions stop on the
next request).

**Roles.** `owner` may do everything. `staff` may change calendar days and read; the weekly rule
is owner-only (`CAN` in `admin.js` — an action not listed there is owner-only, so a new screen is
closed to staff until someone decides otherwise). "Overal uitloggen" (Logboek tab) ends every
session of the address that pressed it.

**Paid fondue reservations.** Closing a date, or giving it hours that exclude a paid table's time,
is refused (409) with the guests named until staff press "Toch opslaan". Closing does not refund
or mail anyone: staff contact the guest and refund in the MultiSafepay dashboard.

**Opening hours.** `hours_week` is the weekly rule, `hours_exceptions` the calendar (closed days,
other hours, a note for guests in nl/en/de). The order guard and the fondue reservation check read
them (60 s cache); if the tables cannot be read the Worker falls back to the hours in
`hours.js` (`DEFAULT_SCHED`), never to "closed". `GET /api/hours` is the public read: the ordering page asks it every
minute (built-in hours as fallback); the notes in it are staff free text, so whatever shows them
sets them as TEXT, never as HTML.

**Takeaway ordering starts at 17:00** (Dave, 2026-11-21), whatever time the café opens:
`ORDER_FROM_M` in `hours.js`, mirrored in the ordering page's fallback engine. Table and fondue
reservations follow the café's opening time, not this. It was hotfixed live on 2026-11-21 from
branch `hotfix/orders-from-17-live` (the pre-back-office code, Worker version 8c6b15ce); main carries
the same rule, so deploying main keeps it.

**Menu manager (`/beheer/menu`).** One template, two outputs: `beheer/beheer.template.html` builds
the practice page (`python3 tools/build-beheer.py`, one file, nothing saved) and the real manager
(`python3 tools/build-beheer.py --live` → `ordering/site/beheer/menu.{html,css,js}`, no menu baked in,
no inline script or style). Edit the template, run both, commit all outputs; `tests/menu.test.js`
fails if `menu.js` is not the template's script.
- The page sends OPERATIONS (`update`, `option_price`, `reorder`, `archive`, `create`) to
  `POST /beheer/api/menu/ops`; `menu.js planOps` validates the whole list and D1 applies it as one
  batch, all or nothing. `orderable` cannot be written; removing a dish archives it; a new dish's id
  is made by the server.
- Staff may mark a dish sold out; everything else is the owner's.
- **Sold out lasts for the Amsterdam day it was set on** and is enforced in the order guard
  (`db.js loadMenu`), not only shown.
- Categories live in D1 (`menu_cats`, migration 0004). The ordering page asks `GET /api/menu` on load
  and every minute; what `tools/build-bestellen.py` inlines is the first paint and the fallback.
- The page sends the total it showed (`total_cents`); if a price changed since, the Worker answers
  409 `price_changed` and the page reloads the menu. The amount charged is always the Worker's.
- From the first save in the manager, D1 and `data/menu.json` differ. D1 is the truth; a rebuild of
  the ordering page from `data/menu.json` only changes the first paint.

**VAT report (`/beheer`, tab Btw, owner only).** `vat.js`: every `paid` order on the Amsterdam day
of `paid_at`, turnover per rate from the order's own lines, VAT as stored on the order.
`GET /beheer/api/vat?from=&to=` (JSON) and `/beheer/api/vat.csv` (semicolons, decimal commas; the
download is logged as `vat_export`). Refunds are listed, never subtracted: only their total is known,
not their date or rate. No migration. Tests: `node tests/vat.test.js`.

**Deploy order — migration first.** 0003 only adds tables; the old Worker ignores them, the new
Worker needs them for /beheer (ordering itself falls back and keeps working either way).

    cd ordering/worker
    set -a; . ~/.config/shmorganism/secrets.env; set +a
    export CLOUDFLARE_API_TOKEN="$DAVE_CF_TOKEN" CLOUDFLARE_ACCOUNT_ID="$DAVE_CF_ACCOUNT"
    npx -y wrangler@4 d1 migrations apply oudkempen-bestellen --remote   # 0003 (staff, hours) and 0004 (menu categories)
    npx -y wrangler@4 deploy

**Verify after the deploy** (all on the real host):

    B=https://bestellen.oudkempeneetcafe.nl
    for p in /beheer/app /beheer/app.html /beheer/login.html /beheer/api/hours /beheer/api/log; do curl -s -o /dev/null -w "$p %{http_code}\n" $B$p; done   # 404 404 404 401 401
    curl -s -o /dev/null -w "%{http_code}\n" -X PUT -H 'content-type: application/json' -d '{}' $B/beheer/api/hours/week                                    # 401
    curl -s $B/api/hours | head -c 200                                                                                                                        # the week, as JSON
    curl -s $B/api/health                                                                                                                                     # still mode:live

**Before a deploy, run it locally** — the pure tests cannot see cookies, D1 or the mail binding:

    node tests/admin.test.js
    cd ordering/worker && npx -y wrangler@4 d1 migrations apply oudkempen-bestellen --local && npx -y wrangler@4 dev --local

`wrangler dev` writes each mail to `.wrangler/tmp/email/…eml` (the login link is in it) and
rewrites the request host to the route's hostname, so swap the host in the link for `localhost`.

## Kitchen screen (/keuken) — a paired tablet, not a staff login

`ordering/worker/src/kitchen.js`, page in `ordering/site/keuken/`. Today's paid takeaway orders
(soonest pickup first) and the fondue tables reserved for today; the only write is an order's
`kitchen_state` (`done` / back to `new`). Polls every 15 s, rings on a new order after the first tap.

- **Migration 0005 first, then the Worker** (the new routes read `kitchen_devices`):
  `npx -y wrangler@4 d1 migrations apply oudkempen-bestellen --remote`, then deploy as above.
  0005 only creates a table; nothing existing changes, and the old Worker ignores it.
- **Pairing.** An owner opens /beheer → Keuken → "Koppelcode maken" (action `kitchen_devices`,
  owner only). The 8-character code works once, for 15 minutes; typed into /keuken it becomes the
  cookie `__Secure-keuken` (Path=/keuken, 180 days). That cookie is not a staff session and opens
  nothing under /beheer. Only SHA-256 values are stored. "Intrekken" ends a tablet at its next poll.
- **On the iPad:** open `bestellen.oudkempeneetcafe.nl/keuken` in Safari → Share → Add to Home
  Screen → open the new icon → type the code. Pair INSIDE the home-screen app: its cookie jar is
  not reliably Safari's.
- Before a deploy that touches it: `node tests/kitchen.test.js`, then against `wrangler dev --local`
  pair a device and check `/keuken/api/orders` is 401 without the cookie and with a staff cookie.
- The screen shows the guest's name and phone number (to call about an order), never the e-mail
  address. It does not accept or refuse orders and tells the guest nothing: that is a later stage.
