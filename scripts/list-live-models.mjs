// Lists the Gemini models your API key can use for real-time voice (Live API).
// Usage: npm run live:models   (reads GEMINI_API_KEY from .env.local or the environment)
import { existsSync, readFileSync } from 'node:fs';

for (const file of ['.env.local', '.env']) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const key = process.env.GEMINI_API_KEY ?? process.env.NEXT_PUBLIC_GEMINI_API_KEY;
if (!key) {
  console.error('GEMINI_API_KEY is not set (add it to .env.local).');
  process.exit(1);
}

const models = [];
let pageToken = '';
do {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000${pageToken ? `&pageToken=${pageToken}` : ''}`;
  const res = await fetch(url, { headers: { 'x-goog-api-key': key } });
  if (!res.ok) {
    console.error(`Request failed: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  const data = await res.json();
  models.push(...(data.models ?? []));
  pageToken = data.nextPageToken ?? '';
} while (pageToken);

const live = models.filter(
  (m) => m.supportedGenerationMethods?.includes('bidiGenerateContent') || /live|native-audio/i.test(m.name),
);

console.log(`Your key can see ${models.length} models. Live / real-time candidates:\n`);
if (live.length === 0) console.log('  (none — your key may not have Live API access)');
for (const m of live) {
  console.log(`  ${m.name.replace('models/', '')}`);
  console.log(`      methods: ${(m.supportedGenerationMethods ?? []).join(', ') || '—'}`);
}
console.log('\nTo pin one, add to .env.local:  GEMINI_LIVE_MODEL=<model name above>');
