FROM node:24-bookworm-slim AS runtime-base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation2 && rm -rf /var/lib/apt/lists/*
RUN npm install --no-save --omit=dev --no-audit --no-fund pdfkit@0.16.0 pngjs@7.0.0 @aws-sdk/client-s3@3.1197.0
COPY index.html .
COPY backend ./backend
COPY tests/ ./tests/
FROM runtime-base AS release-tests
RUN apt-get update && apt-get install -y --no-install-recommends chromium && rm -rf /var/lib/apt/lists/*
RUN npm install --prefix /tmp/skills-browser --no-save --no-audit --no-fund playwright-core@1.51.1
RUN node tests/frontend-sources.cjs && node tests/landing.cjs && node tests/public-assets.mjs && node tests/studio.mjs && node tests/following.mjs && node tests/progress-delta.mjs && node tests/grading.mjs && node tests/bank.mjs && node tests/set2.mjs && node tests/save-client.cjs && node tests/progress-guard.mjs && node tests/backups.mjs && node tests/offsite-backups.mjs && node tests/weekly.mjs && node tests/community-review.mjs && node tests/challenge-recovery.cjs && node tests/completion-dates.mjs && node tests/community-planner.mjs && node tests/community-hub-review.mjs && node tests/achievement-goals.cjs && node tests/admin-groups.mjs && node tests/avatars.mjs && node tests/student-roster-challenges.mjs && node tests/roster-sync.mjs && node tests/certificates.mjs && node tests/achievement-server.mjs && node tests/save-server.mjs && node tests/mailouts.mjs && node tests/custom-mailouts.mjs && node tests/security-server.mjs && node tests/image-privacy.mjs && node tests/privacy-server.mjs && node tests/load-server.mjs && node tests/sunday-server.mjs && SKILLS_PLAYWRIGHT=/tmp/skills-browser/node_modules/playwright-core node tests/browser.mjs && touch /tmp/skills-release-tests-passed
FROM runtime-base AS runtime
COPY --from=release-tests /tmp/skills-release-tests-passed /tmp/skills-release-tests-passed
CMD ["node","backend/server.mjs"]
