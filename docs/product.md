# FreeKonkur

FreeKonkur helps people find and reuse individual Iranian entrance exam questions. Search is the core product. Practice, custom quizzes and past exams build on the same question bank.

## Agreed direction

- Start with the existing computer engineering master's archive for ۱۳۸۱–۱۴۰۵. Eventually cover all Iranian entrance exam levels and disciplines.
- Keep access free, funded by voluntary donations. Allow anonymous use and optional accounts for progress sync.
- Design desktop-first with a Persian UI, English URLs and English API documentation. Use the FreeKonkur wordmark, approachable professional tone, teal or emerald accents and system-driven light and dark themes. Use [Prototype B — Fluent Workspace](../prototypes/preview/Fluent.png) as the visual reference across the site.
- Publish structured text, math, options and standalone diagrams. Keep verification materials private.
- Support hierarchical topics and multiple tags per question. Offer keyword search and advanced filters.
- Provide filtered JSON access for applications and AI agents, plus a full database download for everyone, with exam identifiers.
- Keep public contributions disabled at launch, including question correction reports, edits and submitted solutions. Longer term, distinguish official keys, AI explanations, community solutions and verification status.
- Open source the frontend, backend and data processing tools under MIT on GitHub with GitHub Actions CI.

## Public API and data distribution

- Launch with anonymous, rate-limited REST access and an OpenAPI specification. Support the same question filters as the site. Defer MCP and omit developer mode from the browsing UI.
- Publish complete JSON and CSV datasets on both the website and GitHub Releases. Excel remains a selection export.
- Git holds canonical question data. Prepare release data locally. Deploy only the ready dataset and public assets. Keep mutable application data such as shared collections and later accounts outside Git.
- Keep source files, page images, scans, source URLs, filenames and acquisition metadata out of Git, builds, API responses, downloads and public pages. Use explicit allowlists for release files.

## Browsing and selection

- Use the Fluent workspace for both the homepage and search results. Keep navigation and subject filters in a persistent right sidebar on desktop, with prominent search above the results. Use Vazirmatn, subtle surfaces, compact rows and expandable question cards.
- Let readers switch between compact previews and full cards. Browsing is read-only. Display options for reference without selectable controls, submission or attempt tracking.
- Support saving, exporting and creating quizzes from selections. Use collections for all persistent selections.
- Prioritize a fixed, recognizable FreeKonkur print format, JSON and CSV/Excel exports.

## Collections and exports

- The first default collection is My Bookmarks (نشان‌شده‌های من). It works like any other collection. There is no separate basket or bookmark store.
- Add questions across searches and sessions. Every collection supports export, sharing and starting an exam. Membership is manually curated, never a saved query.
- Anyone can create a share link without signing in. Each link preserves a permanent snapshot of the selected questions and their order. Later changes require a new link.
- Use a fixed FreeKonkur A4 HTML print layout and title, with questions followed by the answer key by default. No custom titles. Offer «چاپ یا ذخیره به‌صورت PDF» with a preview and instructions to choose Save as PDF in the browser print dialog. Use print CSS for pagination and hide controls. No server PDF generation.

## Exams

- Browsing and exams are the only modes. Use configurable exams for practice.
- Offer original exam simulation or custom settings. Allow pausing any timed exam, including simulations.
- Display one question at a time alongside a persistent answer sheet.
- Keep every exam attempt, including answers, scores and timestamps. Derive personal answer history only from exams.

## Personal library and accounts

- Launch without accounts. Store collections, unfinished exams and complete attempt history locally in the browser. Guests can use search, downloads, exports, sharing, exams and the public API.
- Later, offer optional accounts with username/password, email/password, Google OAuth and GitHub OAuth. Automatically merge local and cloud data on sign-in. Provide cross-device sync and cloud backup. Reserve community participation for accounts.

## Analytics and feedback

- Use PostHog for product analytics, Sentry for error tracking and an in-app bug report flow. Technical bug reports are separate from community edits.

For anonymous visitors, require a description, offer optional screenshots, and redact technical diagnostics. Keep drafts on failure, retry without duplicate reports and confirm receipt. Exclude personal study data from diagnostics.

## Later scope

- Add private question notes and a personal progress dashboard in the next phase.

- Reconsider spaced repetition later.
- Plan for publicly discoverable user collections. Consider comments on questions and exams, and discussion rooms, in a later community phase.
- Leave statistics and research pages out of the initial release.

## Search and navigation

- Search all indexed fields by default, including question text, options, topics and tags. Let users narrow the fields searched. Defer advanced query syntax.
- Use curated Persian and English aliases for equivalent terms such as بن‌بست, بن بست and Deadlock.
- Rank keyword searches by relevance. Show newest exams first when browsing. Use traditional numbered pagination.
- Give levels, disciplines, exams, subjects and topics dedicated browse pages. Give each question a permanent page with read-only options, official answer, exam and question number, tags, exam navigation, related questions, JSON and available solutions.

## Digitization and publication

- Run Python extraction, validation, migration and dataset preparation only on the maintainer’s machine, on demand. CI tests code with fixtures. Production only loads prepared releases, preserving mutable records. When needed, ask Codex directly to transcribe difficult material, classify questions or migrate data. Commit the resulting data to Git. Processing, CI and production must run without an AI service or agent.
- Ask Codex to derive the first topic hierarchy from the pilot dataset. As coverage grows, request migrations to refine the hierarchy and remap existing questions. Preserve question IDs and check for broken topic references.
- Publish questions that pass automated validation. Keep verification status internal. Edit canonical files directly without a separate review tool.
- Distinguish preliminary and final answers in structured data.

## Release plan

1. Build and test the full workflow and website with one complete computer engineering master's exam from the existing archive.
2. Expand to all 25 exams from ۱۳۸۱ through ۱۴۰۵ before public launch.

## Infrastructure and portability

- Use one monorepo for the site, API, canonical data, scripts, documentation and GitHub Actions. Isolate production services, storage and credentials. Use a hybrid of self-hosted services and optional external integrations.
- Serve users in Iran. Moving to an Iranian host must require configuration and data transfer only. Core features must work without international connectivity. Host runtime assets and downloads locally. Support local package mirrors for builds.
- Run pull request checks before deployment. Check migrations, use explicit analytics events and sanitize error reports.

## Proposed acceptance test

Restore a prepared release and backups on a clean host with international access blocked. Check Persian search, diagrams, print preview, exam completion, collections, existing share links, exports and API access. Keep the release and backups available inside Iran before an outage.

## Architecture

- Use TypeScript, Next.js, React, Fluent UI React v9, Fastify, PostgreSQL and Drizzle in a pnpm workspace. Start with PostgreSQL search and test Persian normalization and ranking before considering another engine.
- Store one canonical JSON file per question with JSON Schema validation, Markdown, LaTeX and asset references. Render math locally with KaTeX. Serve OpenAPI documentation with Scalar.
- Use IndexedDB through Dexie. Launch an installable PWA with cached pages and resumable exams. Plan downloadable disciplines and offline search later.
- Use local filesystem assets and Docker Compose in development and production. Keep the private processing workspace outside build contexts.
- Use Vitest and Playwright. Deploy automatically after successful checks on main. Keep the last published dataset when deploying code without a new data release.

## Frontend design system

- Use Microsoft Fluent UI React v9 (`@fluentui/react-components`) and Fluent System Icons (`@fluentui/react-icons`). Compose standard controls into FreeKonkur-specific components such as question cards and exam answer sheets.
- Set `dir="rtl"` on the Persian document and `FluentProvider`. Customize Fluent design tokens for Vazirmatn, emerald accents and Prototype B’s compact spacing. Follow the system color preference with light and dark themes.
- Use Griffel for custom component styles, CSS Grid and Flexbox for page layouts, and native print CSS for booklets. Bundle fonts and icons locally.
- Test Next.js App Router server rendering and hydration early, including RTL layout and theme consistency on first load.
