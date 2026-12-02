import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { validateAlumni } from '../src/lib/alumni.ts';
import api from '../api/alumni.ts';

const submission = { submissionId: randomUUID(), name: 'UJI SISTEM ALUMNI', level: 'MI', graduationYear: 2020, city: 'Bekasi', activity: 'Pengujian', institution: '', story: '<script>contoh teks</script>', whatsapp: '+6281234567890', email: 'uji@example.com', dataConsent: true, publishConsent: true };
assert.equal(validateAlumni(submission, 2026).publishConsent, true);
for (const patch of [{ dataConsent: false }, { publishConsent: 'true' }, { name: 'A' }, { level: 'SMA' }, { graduationYear: 3000 }, { graduationYear: 2020.5 }, { whatsapp: 'bukan nomor' }, { email: 'salah' }, { submissionId: '' }, { story: 'a'.repeat(601) }]) assert.throws(() => validateAlumni({ ...submission, ...patch }, 2026));

let rows = [];
const properties = new Map([['ALUMNI_API_SECRET', 'test-secret'], ['ALUMNI_SHEET_ID', 'test-sheet']]);
const rate = new Map();
let locked = false;
const sheet = { getLastRow: () => rows.length + 1, getRange: (row, _column, count) => ({ getValues: () => rows.slice(row - 2, row - 2 + count), setValues: values => { rows.push(...values); } }) };
const context = vm.createContext({
  PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties.get(key) }) },
  SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush: () => {} },
  LockService: { getScriptLock: () => ({ tryLock: () => { assert.equal(locked, false); locked = true; return true; }, releaseLock: () => { locked = false; } }) },
  CacheService: { getScriptCache: () => ({ get: key => rate.get(key), put: (key, value) => rate.set(key, value) }) },
  ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }) },
  Utilities: { formatDate: () => '2026' },
});
vm.runInContext(await readFile('apps-script/alumni/Code.gs', 'utf8'), context);
const gas = input => context.doPost({ postData: { contents: JSON.stringify(input) } });
assert.equal(gas({ action: 'list' }).status, 403);
assert.equal(rows.length, 0);
const request = { action: 'register', token: 'test-secret', clientKey: 'a'.repeat(64), data: submission };
assert.equal(gas(request).ok, true);
assert.equal(gas(request).ok, true);
assert.equal(rows.length, 1, 'Repeated submission must be idempotent');
assert.equal(locked, false);
assert.equal(gas({ ...request, data: { ...submission, submissionId: randomUUID(), name: 'UJI PRIVAT', publishConsent: false } }).ok, true);
const listing = gas({ action: 'list', token: 'test-secret', query: {} });
assert.equal(listing.total, 1);
assert.equal(listing.items[0].name, submission.name);
assert.ok(!JSON.stringify(listing).includes(submission.email));
assert.ok(!JSON.stringify(listing).includes(submission.whatsapp));
assert.equal(gas({ action: 'list', token: 'test-secret', query: { level: 'MTs' } }).total, 0);
assert.equal(gas({ action: 'list', token: 'test-secret', query: { search: 'sistem', year: '2020' } }).total, 1);
rows[0][12] = 'hidden';
assert.equal(gas({ action: 'list', token: 'test-secret', query: {} }).total, 0, 'Admin must be able to withdraw publication');
assert.equal(context.alumniCell_('=IMPORTXML("test")'), '\'=IMPORTXML("test")');
for (let i = 0; i < 3; i++) assert.equal(gas({ ...request, data: { ...submission, submissionId: randomUUID() } }).ok, true);
assert.equal(gas({ ...request, data: { ...submission, submissionId: randomUUID() } }).status, 429);

process.env.ALUMNI_SCRIPT_URL = 'https://script.google.com/macros/s/TEST/exec';
process.env.ALUMNI_API_SECRET = 'test-secret';
const nativeFetch = globalThis.fetch;
let upstreamCalls = 0;
globalThis.fetch = async (_url, options) => {
  upstreamCalls++;
  const payload = JSON.parse(options.body);
  assert.equal(payload.token, 'test-secret');
  assert.equal(payload.clientKey?.includes('127.0.0.1') ?? false, false);
  return Response.json(payload.action === 'register' ? { ok: true, id: submission.submissionId, published: false } : { ...listing, items: [{ ...listing.items[0], email: 'should-not-leak@example.com', whatsapp: 'private', token: 'private' }] });
};
try {
  const make = (body, origin = 'https://khairulfalah.my.id') => new Request('https://khairulfalah.my.id/api/alumni', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'x-vercel-forwarded-for': '127.0.0.1' }, body: JSON.stringify(body) });
  assert.equal((await api.fetch(make(submission, 'https://other.example'))).status, 403);
  assert.equal((await api.fetch(make({ ...submission, dataConsent: false }))).status, 400);
  assert.equal((await api.fetch(make({ ...submission, website: 'spam' }))).status, 400);
  assert.equal(upstreamCalls, 0);
  const saved = await api.fetch(make(submission));
  assert.equal(saved.status, 201);
  assert.equal((await saved.json()).published, false);
  const publicResponse = await api.fetch(new Request('https://khairulfalah.my.id/api/alumni'));
  const body = await publicResponse.text();
  assert.ok(!body.includes('should-not-leak'));
  assert.ok(!body.includes('private'));
  assert.equal(publicResponse.headers.get('cache-control'), 'no-store');
  globalThis.fetch = async () => { throw new Error('sensitive upstream details'); };
  const failed = await api.fetch(new Request('https://khairulfalah.my.id/api/alumni'));
  assert.equal(failed.status, 503);
  assert.ok(!(await failed.text()).includes('sensitive upstream'));
} finally { globalThis.fetch = nativeFetch; }
console.log('PASS: validation, consent, private contact redaction, hidden profiles, filtering, idempotency, write locking, formula safety, rate limiting, origin checks, and upstream failures.');
