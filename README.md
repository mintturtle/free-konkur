# FreeKonkur

The computer engineering master’s question bank includes all 1,391 numbered questions from ۱۳۹۵–۱۴۰۵. Coverage for ۱۳۸۱–۱۳۹۴ is partial. Answers for ۱۳۹۱ and question 121 of ۱۳۹۵ use the preliminary key. The ۱۳۹۵ correction notice removes question 8 from scoring. [Browse historical examples](http://localhost:3000/?year=1381&year=1404&number=1) or select individual years in the search filters. Use the stable ID or the year and original number together to identify a question.

See the [exam catalog](apps/exam-catalog.ts) for the full simulations, their question counts and time limits. For exams split into two timed booklets, the simulator combines the durations into a single session. The ۱۴۰۴ final key accepts multiple options for 97, 98 and 112. Its 16 diagrams are redrawn as SVGs. The ۱۴۰۵ final key marks 65, 82, 102 and 105 as removed, accepts 2 or 3 for 86, and awards positive credit only for option 1 on 33. These are pilot transcriptions awaiting independent review. Some diagrams are expressed as equations, transition tables or descriptions. Questions 91–95 include redrawn circuit diagrams. The application is separate from the design mockups in `prototypes/`.

## Run locally

Use Node.js 24, pnpm 10.33.2 and Docker Compose.

```sh
pnpm install --frozen-lockfile
docker compose up -d --wait db
pnpm seed
pnpm dev
```

Open [the workspace](http://localhost:3000). Search for `AVL`, toggle a bookmark, refresh and check نشان‌شده‌ها. Choose «انتخاب گروهی» to select questions across searches and pages, then export or share that selection directly, or save it to a new or existing collection. Open an unfiltered collection (including bookmarks) to export, share or print the entire collection.

Choose «آزمون‌ها» and select ۱۴۰۴ or ۱۴۰۵ for a 115-question, 250-minute simulation or adjust its timer and negative marking. Choose «ساخت آزمون» from a selection or an open collection to practice those questions in order. A blank duration means untimed. Pause before leaving to stop the timer. Closing the tab alone leaves the timer running. Reopen «آزمون‌ها» in the same browser to resume or review attempts. IndexedDB stores the questions, answers, current position, timing and results. Clearing site data removes these records.

The practice percentage gives questions equal weight. With negative marking enabled, each wrong answer costs one third of a correct answer. Removed questions never count. Positive-only questions count only when answered correctly. Any option accepted by the key earns full credit. An attempt with no scorable questions has no percentage. Official rankings and subject coefficients are outside this calculation.

Open «فیلترها» to narrow a keyword search or choose a year, subject, topic or original question number. Type in any filter to narrow its options. Select several values in the same field to match any of them. Different fields must all match. Remove individual choices using their chips. Selecting a subject narrows the available topics. Apply changes, including clearing filters, with «اعمال و جستجو» or press Enter in the search box. Group selections are preserved. Persian and Arabic numerals work in the question number box. Run `pnpm seed` locally when upgrading an existing dataset to populate the normalized search fields.

### Question links and search history

Open «صفحه سوال» on an expanded question to visit a permanent page such as [question 61](http://localhost:3000/questions/ce-1405-61). The page includes the official key, bookmarks, collection saving, a direct share link, JSON and links to nearby questions. Related questions prioritize matching topics, then subjects. Previous and next links stay within the same year and appear only when the adjacent number is available.

Applied searches and numbered pages have shareable URLs. For example, [questions 61 and 62](http://localhost:3000/?number=61&number=62&year=1405) uses repeated filters. Pending edits, temporary selections and private collection membership stay out of public search URLs. Use the collection share action to share a saved set. Browser Back and Forward navigate submitted searches.

The web app proxies `/v1` to Fastify on port 4000. Try [a search](http://localhost:3000/v1/questions?q=avl) or [a question](http://localhost:3000/v1/questions/ce-1405-62). The list endpoint accepts `q`, `field`, `year`, `subject`, `topic`, `number`, `ids` (comma-separated) and `page` (20 per page). With explicit IDs the API returns up to 200 rows in the requested order without pagination.

Repeat parameters to combine alternatives, for example [questions 61 or 62](http://localhost:3000/v1/questions?number=61&number=62). This works for `field`, `year`, `subject`, `topic` and `number`. The optional `field` accepts `all` (default), `text` (includes shared passages and code), `options`, `topic`, `subject` or `tags`. The response includes available year, subject and topic combinations in `facets`. Exact filters use the values from those facets and integer question numbers. Keyword search expands curated equivalents such as [cache and حافظه نهان](http://localhost:3000/v1/questions?q=cache&field=topic). All-field keyword results prioritize exact IDs, topics, tags, question text and options in that order. Five pilot questions currently have manually assigned tags.

## Collections

Named collections and the default bookmarks collection live in IndexedDB. Legacy bookmarks migrate on first use. Switching collections clears the current selection. Removing a local collection does not revoke a link. Downloads are generated in the browser as JSON, UTF-8 CSV and XLSX. Printing uses the browser print dialog.

Sharing sends only an ordered list of question IDs to PostgreSQL. `POST /v1/collections` accepts a JSON body such as `{"ids":["ce-1405-61","ce-1405-3"]}` and returns a random ID. Anyone with the link `/?share=<id>` can retrieve the snapshot using `GET /v1/collections/<id>`. The membership and order are immutable. Question content reflects subsequent corrections. The pilot supports up to 200 questions per collection. Back up the collection_snapshots table alongside the question bank.

## Containers

After starting the database and seeding from the host, use one of these alternatives to `pnpm dev`.

```sh
docker compose -f compose.yaml -f compose.dev.yaml up --build
docker compose up --build
```

These Compose settings target local use. Keep the development credentials local. The web and API images exclude the dataset. The server reads PostgreSQL. Only the local import command reads prepared data files. Run `docker compose down` to stop services and retain the database volume.

## Local data and checks

Keep private inputs outside the public dataset. Add only publication-ready question files to `data/questions/`, named by stable ID. Run `pnpm seed` to validate all records against `data/question.schema.json` and upsert them in one transaction. This command preserves existing records absent from the import. For a different database set `DATABASE_URL` explicitly.

```sh
TEST_PILOT=1 pnpm test
pnpm build
```

Integration tests use a seeded local database. Plain `pnpm test` runs the database-independent checks. See [the product brief](docs/product.md) for the longer-term scope.

With the seeded application running on port 3000 and Chrome installed, run `pnpm exec playwright test` to check the browser flow.


## Content conventions

- Store inline KaTeX between dollar signs. Use the code field for preformatted listings and the language field for English reading direction.
- Store shared texts once under `data/passages`. The local importer resolves each passageId, includes the passage in search and embeds it in each API result. Printing groups consecutive references to the same passage.
- Publish standalone diagrams under `apps/web/public/figures` with a site-relative path and descriptive alt text. Keep private materials outside these directories.
- For final keys, use an empty correct array only for removed questions. The scoring field can also indicate positive-only credit. Multiple entries in correct are accepted alternatives.

## Bug reports

Use **گزارش اشکال** to send a description and optionally attach or paste up to three screenshots (5 MiB combined). Drafts stay in memory while the reporting component remains mounted. The API records the screen or question ID and browser family and major version. Reports are anonymous and may contain sensitive user-provided content.

Only database operators can read reports. The API removes reports older than 30 days at startup and hourly. To review recent submissions without printing the image data, run this query in a private PostgreSQL session.

```sql
SELECT created_at, id, payload->>'screen' AS screen,
       payload->>'browser' AS browser, payload->>'description' AS description,
       jsonb_array_length(payload->'screenshots') AS images
FROM bug_reports ORDER BY created_at DESC LIMIT 20;
```

## Production deployment

GitHub Actions tests the API, builds Next.js with the production API route,
and validates a release archive containing the built site, API sources, lockfile,
and tracked question bank. Pushes to `main` send that artifact over SSH to the
VPS. Use **Run workflow** on `main` with **deploy** unchecked to validate the
archive on the server without starting a release. Pull requests only run checks.

The `production` environment is restricted to `main`. Its secrets are
`DEPLOY_HOST` (public hostname), `DEPLOY_HOST_KEY` (pinned SSH host key type
and public key), and `DEPLOY_KEY` (dedicated SSH private key). Restrict the
matching public key for `fk-deploy` to running the operator-installed
`deploy/receive.py` via sudo without arguments.

The receiver checks the checksum, archive contents and host-approved runtime
Dockerfile and Compose file. It serializes activation under `/opt/free-konkur`.
Keep `activate.sh`, `deploy/Dockerfile.runtime`, `compose.production.yaml` and
the receiver root-owned. Install changes to these host files separately before
deploying. The server builds a runtime image without recompiling Next.js,
seeds the database, and checks both containers and HTTP endpoints. Failed
startup restores the previous containers. CI also checks the public homepage
and question API. Re-run a failed deployment job to retry the current release.
