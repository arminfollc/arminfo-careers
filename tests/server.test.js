'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp, RECIPIENT } = require('../server');

const sample = {
  name: 'Փորձնական թեկնածու',
  phone: '+374 91 123456',
  city: 'Վանաձոր',
  experience: '1–3 տարի',
  pitch: 'Կպարզեի հաճախորդի կարիքը և կառաջարկեի համապատասխան ծառայություն։',
  website: ''
};

async function fixture(t, deliver, options = {}) {
  const server = http.createServer(createApp({ deliver, ...options }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}
const post = (base, payload, headers = {}) => fetch(base + '/api/apply', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(payload)
});

test('serves page, CSS and assets, but does not expose server secrets', async t => {
  const base = await fixture(t, async () => {});
  const index = await fetch(base);
  assert.equal(index.status, 200);
  const html = await index.text();
  assert.match(html, /assets\/arminfo-official-logo\.png/);
  assert.match(html, /styles\.css/);
  assert.match(html, /script\.js/);
  for (const resource of ['/styles.css', '/script.js', '/favicon.ico', '/assets/favicon-32.png', '/assets/favicon-192.png', '/assets/arminfo-official-logo.png', '/assets/sales-office.webp']) {
    assert.equal((await fetch(base + resource)).status, 200);
  }
  assert.equal((await fetch(base + '/.env')).status, 404);
  assert.equal((await fetch(base + '/server.js')).status, 404);
});

test('valid application is delivered to the fixed recipient and includes every field', async t => {
  const delivered = [];
  const base = await fixture(t, async email => delivered.push(email));
  const r = await post(base, { ...sample, to: 'unauthorized@example.com' });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].to, RECIPIENT);
  for (const key of ['name', 'phone', 'city', 'experience', 'pitch']) assert.ok(delivered[0].text.includes(sample[key]));
});

test('invalid application, spam trap, foreign origin are rejected', async t => {
  let count = 0;
  const base = await fixture(t, async () => { count++; });
  for (const invalid of [{ ...sample, name: '' }, { ...sample, phone: '123' }, { ...sample, website: 'spam' }]) {
    assert.equal((await post(base, invalid)).status, 400);
  }
  assert.equal((await post(base, sample, { Origin: 'https://unauthorized.example' })).status, 403);
  assert.equal(count, 0);
});

test('SMTP failure is reported as failure without a false confirmation', async t => {
  const base = await fixture(t, async () => { throw new Error('SMTP unavailable'); });
  const r = await post(base, sample);
  assert.equal(r.status, 503);
  assert.equal((await r.json()).ok, false);
});

test('rate limit stops excess submissions', async t => {
  let count = 0;
  const base = await fixture(t, async () => { count++; }, { rateLimit: 1 });
  assert.equal((await post(base, sample)).status, 200);
  assert.equal((await post(base, sample)).status, 429);
  assert.equal(count, 1);
});

test('all three language pages are served with language navigation', async t => {
  const base = await fixture(t, async () => {});
  for (const [url,lang,title] of [
    ['/index.html','hy','Արմինֆո ՍՊԸ'],
    ['/ru.html','ru','ООО «Арминфо»'],
    ['/en.html','en','ARMINFO LLC']
  ]) {
    const r = await fetch(base + url);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-language'), lang);
    const html = await r.text();
    assert.ok(html.includes('<html lang="' + lang + '">'));
    assert.ok(html.includes(title));
    for (const file of ['index.html','ru.html','en.html']) assert.ok(html.includes('href="' + file + '"'));
    assert.match(html, /name="experience".*value="1to3"/);
    assert.ok(html.includes('name="lang" value="' + lang + '"'));
  }
});

test('new applications in all languages reach the same address with Armenian experience and language metadata', async t => {
  const delivered = [];
  const base = await fixture(t, async email => delivered.push(email));
  const labels = {hy:'Հայերեն',ru:'Ռուսերեն',en:'Անգլերեն'};
  for (const lang of Object.keys(labels)) {
    const r = await post(base, { ...sample, lang, experience: '1to3', pitch: 'Test application (' + lang + ')' });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).ok, true);
  }
  assert.equal(delivered.length, 3);
  Object.keys(labels).forEach((lang,i) => {
    assert.equal(delivered[i].to, RECIPIENT);
    assert.ok(delivered[i].text.includes('Դիմումի լեզուն՝ ' + labels[lang]));
    assert.ok(delivered[i].text.includes('Վաճառքի փորձ՝ 1–3 տարի'));
    assert.ok(delivered[i].text.includes('Test application (' + lang + ')'));
  });
});

test('validation returns a language-independent error code for localized feedback', async t => {
  const base = await fixture(t, async () => {});
  const r = await post(base, { ...sample, lang: 'en', experience: '1to3', phone: '12' });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).code, 'phone');
});
