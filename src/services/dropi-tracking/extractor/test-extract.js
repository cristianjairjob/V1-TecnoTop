// Manual smoke test of the deployed job. Do not run on import or print order data/secrets.
const origin = process.env.APP_URL;
const secret = process.env.CRON_SECRET;
async function main() {
  if (!origin || !secret || new URL(origin).protocol !== 'https:') throw Error('APP_URL HTTPS and CRON_SECRET required');
  const response = await fetch(new URL('/api/cron/dropi-tracking', origin), {
    method: 'POST', headers: { Authorization: `Bearer ${secret}` }, redirect: 'error', signal: AbortSignal.timeout(290000),
  });
  const result = await response.json();
  console.log(JSON.stringify({ status: response.status, skipped: result.skipped, scanned: result.scanned, changed: result.changed, sent: result.notification?.sent, failed: !response.ok || Boolean(result.error) }));
  if (!response.ok || result.error) process.exitCode = 1;
}
main().catch(() => { console.error('Extractor verification failed; inspect protected administration logs.'); process.exitCode = 1; });
