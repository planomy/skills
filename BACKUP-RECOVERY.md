# Scribblab offsite recovery

Scribblab still creates verified local SQLite snapshots. If all five environment variables below are configured, the service compresses and encrypts the verified snapshot using AES-256-GCM before uploading to its private Cloudflare R2 bucket. It reads back and authenticates the objects before rotating the oldest copies. It retains up to seven daily and four weekly copies, and retries hourly after failure. A partial configuration does not stop the application.

Set variables in the existing service (never commit credentials):
- R2_ENDPOINT: the bucket account's S3 HTTPS endpoint.
- R2_BUCKET: the private backup bucket.
- R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY: an Object Read & Write token scoped to that bucket only.
- BACKUP_ENCRYPTION_KEY: 32 random bytes encoded as 64 hexadecimal characters (`openssl rand -hex 32`).

Keep the encryption key in a secure location independent of Railway, such as a trusted password manager. Losing it makes the backups unrecoverable. Do not change this key unless you have planned a migration and securely retained the original key for older backups. The R2 access credentials can be rotated separately.

The owner-only Database recovery panel shows the most recently authenticated offsite date and counts, or a safe error message. The bucket contains encrypted objects under `scribblab/v1/daily/` and `scribblab/v1/weekly/`. Dates follow Brisbane time; a weekly copy is made on the first successful backup in each Sunday-starting week. Keep the bucket private. A bucket placement hint is not a guaranteed data-residency jurisdiction.

## Recover a separate copy

1. Download a known-good `.sqlite.gz.enc` object from R2 to a trusted, encrypted local disk.
2. On a trusted machine with Node.js 24, use the original encryption key supplied securely as the environment variable `BACKUP_ENCRYPTION_KEY`. Do not put the key in shell history, source code, or a command argument.
3. Run:

   ```
   node backend/restore-offsite.mjs downloaded.sqlite.gz.enc NEW-restored.sqlite
   ```

   The output path must not already exist. The tool authenticates, decompresses and checks SQLite integrity before creating the output. It never modifies a live database. The decrypted output is sensitive: keep it private and securely remove it when no longer needed.
4. Inspect the restored database and test it in an isolated environment before any controlled replacement of the live volume. The snapshot deliberately excludes session/reset tokens. Account and writing records, password hashes, progress, mail history and awards may still be present, so restrict access.

Do not rely solely on a successful upload: check the owner panel and periodically rehearse restoration. Storage charges depend on actual usage; a Cloudflare budget alert is recommended. Recovery points capture the verified daily local snapshot, not necessarily every keystroke. Keep the student manuscript download reminder as an additional layer.
