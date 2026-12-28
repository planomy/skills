# bobblab code map

Start here, search for the named entry point, and read only its nearby code. See the focused source table below for actual extracted paths; the original entry points remain ordered manifests. Keep it current as files move.

## Entry points and presentation

| Feature | Current source | Search anchor / responsibility |
|---|---|---|
| Bootstrap, practice, admin | `index.html` | Inline CSS/JS; student shell, dashboard, skills, paragraphs, results, account/admin and weekly reports. Search exact screen label or function before reading. |
| Classic student shell | `backend/community.js`, `backend/community.css` | Shared student frame, Hub and community UI; `openHub`, `hubLoadPublications`. |
| Imaginarium shell | `backend/desk.js`, `backend/desk.css` | `deskShell`, `deskApplyRoom`, `deskChooseRoom`, navigation, rooms and workspace. |
| Discover (shared) | `backend/community.js`, `backend/community.css` | `discoverBooks`, `discoverState`, `discoverMatches`, `discoverResults`, `renderDiscover`, `discoverRefreshResults`, `discoverCover`. |
| Imaginarium Discover | `backend/desk.js`, tail of `backend/community.css` | `deskDiscoverView`, `deskDiscoverResults`, `deskDiscoverCard`, `deskDiscoverClock`; selectors scoped to `.dc-clocktower`. |
| My Bookshelf | `backend/community.js`, `backend/desk.js`, `backend/desk.css` | `openBookshelf`, `discoverState.scope`; `deskPlusShelfResults`, `deskPlusBook`, `deskPlusTurnPage`; `.dc-plus-browse`. |
| Reading | `backend/community.js`, `backend/desk.js`, `backend/community.css`, `backend/desk.css` | `discoverRead`, `discoverChangeReading`, `deskReaderToolbar`, `deskReaderOrder`. |
| My Studio and publications | `backend/community.js`, `backend/community.css`, `backend/desk.js`, `backend/desk.css` | `studioState`, `openStudio`, `studioTemplateCover`, `studio*`, desk project/studio presentation. |
| Community, author profiles, editorial | `backend/community.js`, `backend/community.css` | `cw*`, `hub*`, `author*`, `pen*`, `editorial*`; moderation and approval UI. |
| Avatar builder | `backend/avatar.js`, `backend/avatar.css`, `backend/avatar-options.js` | Builder UI, asset choices; server counterpart `backend/avatars.mjs`. |
| Login / landing | `backend/landing.html`, `backend/landing.js` | Login, lore and marketing. |

Classic and Imaginarium use the same publications, reading state, student progress and backend. Do not duplicate or fork those systems. Browser scripts loaded by `index.html` use shared globals, so preserve their ordering and function names during extraction. CSS order matters; identify later overrides before moving selectors.

## Backend

`backend/server.mjs` is the HTTP entry point and route/asset registry. Prefer the relevant existing module over adding unrelated logic to the server:

- `studio.mjs`: manuscripts, publications and studio server logic.
- `community.mjs`: community and challenges; `following.mjs`: social/following and reading state.
- `weekly.mjs`, `mailouts.mjs`, `custom-mailouts.mjs`, `certificates.mjs`: weekly reporting and certificates.
- `membership.mjs`, `admin-groups.mjs`, `roster-sync.mjs`: accounts, membership and classes.
- `grading.mjs`, `progress-delta.js`, `progress-guard.mjs`: grading, state and synchronization safeguards.
- `badges.mjs`, `avatars.mjs`, `writer-notices.mjs`: achievements, avatars, notices.
- `backups.mjs`, `offsite-backups.mjs`, `restore-offsite.mjs`: backup/recovery; see `BACKUP-RECOVERY.md`.
- `branding.mjs`, `public-assets.mjs`: branding and asset serving; check the explicit registration list in `server.mjs` for new images.
- `sets.js`, `set2.js`: question banks/content; read `CONTENT_STANDARDS.md` before changes. Do not reformat or load the complete bank for a UI fix.

Discover's weekly reading gauge uses the authenticated `weeklyReadingCount` supplied by `backend/studio.mjs` and the existing Brisbane Sunday 5 pm cutoff in `backend/weekly.mjs`; no extra tracking table.

Discover artwork: `backend/discover-clocktower-v2.webp`, `discover-fittings-v1.webp`, `discover-bookstand-v1.webp`. Bookshelf artwork follows `backend/bookshelf-<theme>-v2.webp`. Desk room art follows `backend/desk-<room>-v1.webp`.

## Focused checks

Run from repository root with the dependencies required by `Dockerfile`. Use the smallest relevant test, and be explicit if the local environment cannot run a browser.

| Change | Tests |
|---|---|
| Imaginarium UI, Discover, bookshelves | `node tests/desk.cjs`, `node tests/desk-browser.mjs` (browser), `node tests/public-assets.mjs` for assets |
| Studio / publication / reading | `node tests/studio.mjs`, `node tests/following.mjs` |
| Community / moderation | `node tests/community-review.mjs`, `node tests/community-hub-review.mjs`, `node tests/community-planner.mjs` |
| Saving / progress | `node tests/save-client.cjs`, `node tests/save-server.mjs`, `node tests/progress-guard.mjs` |
| Login | `node tests/landing.cjs` |
| Weekly | `node tests/weekly.mjs` |

The Dockerfile is the authoritative release test gate. GitHub `main` deploys to Railway. Do not disable or weaken that gate. No schema, student-data or deployment configuration changes for presentation-only refactors.

## Focused frontend source files (implemented)

The five original entry paths (`index.html`, `backend/community.js`, `backend/community.css`, `backend/desk.js`, `backend/desk.css`) are now ordered include manifests. `backend/frontend-sources.cjs` assembles them on the server and in source-reading tests. The delivered HTML, scripts and styles are byte-identical to the previous version at extraction; URLs, global scope, execution order and CSS cascade have not changed. Do not edit the manifests for ordinary UI changes; edit the named source below. Opening raw manifests directly as static pages is not supported; run the existing Node server.

| Feature | Focused source under `backend/frontend/` |
|---|---|
| Imaginarium Discover and clock | `imaginarium/discover.js`, `community/discover-clocktower.css` |
| Shared Discover (state, open, sample books) | `community/discover.js` |
| Shared Discover browsing, cover rendering, search and filters | `community/discover-browse.js`, `community/discover.css` |
| Shared reading, feedback and reading state | `community/discover-reader.js`, `imaginarium/reader.js` |
| Discover inline style and shared genre/theme constants | `community/discover-style.js` |
| Plus bookshelves | `imaginarium/bookshelf.js`, `imaginarium/bookshelf.css` |
| Studio state, template covers, gallery, API | `community/studio.js` |
| Studio recovery, journals and leave guard | `community/studio-recovery.js` |
| Studio project library and author activity | `community/studio-library.js` |
| Studio chapters, save/flush and chapter order | `community/studio-chapters.js` |
| Studio download/print, history and recycle bin | `community/studio-manuscript-tools.js` |
| Studio editor/reference and presentation | `community/studio-reference.js`, `community/studio.css`, `imaginarium/studio-projects.js`, `imaginarium/studio-cabinet.css`, `imaginarium/studio-reader.css` |
| Hub entry, shared menu icon constants and feedback acknowledgement | `community/hub.js` |
| Notifications and private review notices | `community/notifications.js` |
| Classic student shell and navigation | `community/student-shell.js`, `community/shell.css`, `community/legacy-shell.css` |
| Hub home, rewards/streaks, writing prompts, exemplars | `community/hub-home.js` |
| Hub community, announcements, events, showcase and featured writers | `community/hub-community.js`, `community/hub.css`, `community/legacy-hub.css`, `community/home.css`, `community/home-art.css` (embedded artwork), `community/responsive.css` |
| Challenges / admin planner / marking | `community/challenge.js`, `community/admin-planner.js`, `community/review.js`, `community/legacy-base.css`, `community/legacy-challenge.css`, `community/legacy-marking.css`, `community/legacy-planner.css`, `imaginarium/challenge.js` |
| Author profiles, following and editorial | `community/authors.js`, `community/editorial.js`, `community/spotlight-authors.css`, `community/following.css` |
| Navigation / shared frame | `community/shared.js`, `community/shell.css`, `imaginarium/shell.js`, `imaginarium/shell.css`, `imaginarium/rooms.css` |
| Writing workspace / shelf / rail | `imaginarium/workspace.js`, `imaginarium/rail-shelf.js`, `imaginarium/writing-tools.css`, `imaginarium/focus-shelves.css` |
| Practice | `app/practice-tools.js`, `app/practice-run.js`, `app/practice-interactions.css` |
| Paragraphs | `app/paragraphs.js`, `app/paragraph-workspace.css`, `app/paragraph-data.js` (content, not runtime logic) |
| Student dashboard / awards | `app/dashboard-profile.js`, `app/dashboard-charts.js`, `app/achievements.js`, `app/dashboard.css`, `app/save-report-achievements.css`, `community/chapters-achievements.css` |
| Account / saves | `app/saving-account.js` |
| Admin | `app/admin-roster.js`, `app/admin-results.js`, `app/weekly-reports.js`, `app/teacher-workspace.css`, `app/admin-roster.css` |
| Mailouts | `app/weekly-reports.js`, `app/mailouts.css`, `app/custom-mailouts.css` |
| App document, base styles and shared theme | `app/shell-start.html`, `app/shell.css`, `app/workspace-theme.css`, `app/responsive-controls.css`, `app/shell-main.html`, `app/shell-end.html` |

These are ordered source fragments, not independently loaded ES modules. Some legacy styles and shared globals cross feature boundaries; prefer the most specific mapped file for a targeted change. Avoid moving CSS rules across manifest positions without checking cascade effects. New independent logic should use smaller explicit modules where practical.

Run `node tests/frontend-sources.cjs` after changing an include manifest. Source-reading tests must use `readFrontendSource` instead of reading a manifest directly. The existing release gate includes this assembly test.

## Browser regression suite (ordered source fragments)

The unchanged release command is `node tests/browser.mjs`. It loads the ordered include manifest `tests/browser-suite.mjs`, preserving the single original test module, isolated server, shared fixtures, assertions and cleanup. The `.mjs.inc` files in `tests/browser/` are source fragments, not standalone test programs. Read only the appropriate fragment when fixing a regression; use the focused tests above for routine local validation.

| Regression area | Fragment in `tests/browser/` |
|---|---|
| Setup, landing, registration, activation and account notices | `01-setup-landing-accounts.mjs.inc` |
| Home, navigation, practice and paragraphs | `02-home-practice-paragraphs.mjs.inc` |
| Discover, Studio and student preferences | `03-discover-studio.mjs.inc` |
| Admin, classes, roster and mailouts | `04-admin-classes-mailouts.mjs.inc` |
| Editorial and notifications | `05-editorial-and-notifications.mjs.inc` |
| Following, reader and illustrated bookshelves | `06-following-bookshelves.mjs.inc` |
| Chapters and chapter notifications | `07-chapters.mjs.inc` |
| Challenge review, images and reporting | `08-challenge-review-reporting.mjs.inc` |
| Set 2 | `09-set2.mjs.inc` |
| Home showcase and ghost covers | `10-home-showcase-ghost-covers.mjs.inc` |
| Imaginarium, cabinet, desktop and tablet touch/layering | `11-imaginarium-tablets.mjs.inc` |

Test order is significant. Keep the release gate intact, even when running a smaller focused test during development.

## Next structural work

The first extraction keeps public interfaces stable; deeper dependency isolation can be done one subsystem at a time when a real feature warrants it. Do not refactor the database or content banks simply because a file is large. Keep source maps and relevant acceptance checks current.
