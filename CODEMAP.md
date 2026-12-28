# bobblab code map

Start here, search for the named entry point, and read only its nearby code. This is a navigation map of the present architecture, not a claim that the modules below have already been split. Keep it current as files move.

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

## Incremental extraction plan (not yet implemented)

1. Establish this map and maintenance rules.
2. Extract the clocktower-only Discover CSS and desk Discover functions into dedicated files, preserving selectors, script order, globals and asset routes. Verify both layouts and the local-time clock.
3. Extract the shared Discover/reader logic only after mapping dependencies on studio, community and reading state; preserve the Classic view and public entry points.
4. Extract bookshelf-specific rendering/styles independently; verify all four themes, filtering and paging.
5. Extract Studio presentation and then shared Studio logic; verify existing manuscripts, saves, publishing and Classic/Imaginarium switching.
6. Extract Hub/community screens and finally the mixed inline CSS/JS in index.html in small, independently tested packages.

Each package gets its own branch/commit, targeted regression checks and owner acceptance. Do not mix redesigns with structural extraction. Large file sizes alone are not grounds to rewrite working code.
