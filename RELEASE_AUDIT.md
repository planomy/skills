# Skills Lab release audit and recovery notes

## Release gates

The Docker build runs the structural bank checks, browser save/recovery checks,
progress integrity, local snapshot/restore, report calculations, PDF tests,
achievement and save integration, mailout simulation, account security, classroom
load tests, and Chromium smoke test. Chromium is installed in a separate build
stage and is not part of the running service. All test data uses isolated
temporary SQLite files and the email provider is mocked.

The load test creates 200 accounts with 500 recorded answers each and exercises
30, 50 and 100 simultaneous student save/presence requests while admin reports
are being requested. This measures local server behaviour during build, not
internet latency or a guarantee of production capacity.

## Recovery

The service keeps up to three daily SQLite snapshots beside DB_PATH, inside
skills-private-backups. Copies are verified with SQLite integrity_check, use
restrictive filesystem permissions, and exclude token records. They are on the
same volume and are not offsite backups. A volume failure can destroy both the
working database and its local snapshots.

Admin can download the most recent verified snapshot from Accounts > Database
recovery. The download includes student personal information, progress, settings,
password hashes, awards and mail records. Store it securely in an encrypted,
access-controlled location outside Railway. Do not share it or put it in GitHub.

A restore is a deliberate maintenance operation, not an in-app action. First
preserve the current live database/volume, stop writes, restore into a separate
test database, verify integrity and record counts, and reconcile mailout history
with Resend. Before starting a restored production instance, turn off mailouts
in the restored database (weekly_mail_settings.enabled_from = NULL), inspect
queued and accepted emails, and ensure no already-delivered reports can be
resent. Only then replace the production data under an agreed recovery procedure.
Do not overwrite the running SQLite file or restore production merely to test it.

## Remaining trust boundaries

The server validates account ownership, revisions, continuity, question IDs,
point ranges and paragraph structure. However, the browser currently calculates
new answer correctness and sends scores. This is suitable for low-stakes practice
but is not authoritative assessment or fraud-proof. A server-owned attempt
protocol would be needed before using the results for high-stakes grading or
valuable rewards. The current offline-save semantics and historical progress
must be preserved during such a migration.

The browser smoke test uses desktop Chromium with desktop, tablet and phone
viewport sizes, not physical iOS Safari or Android devices. Actual scheduled
Sunday inbox delivery still requires a real enabled mailout. Simulations do not
send student emails. Resend acceptance is not proof of inbox delivery.
