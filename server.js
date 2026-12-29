/*
 * Արմինֆո ՍՊԸ — application delivery server.
 * Run using Node.js 22+ and a configured authenticated SMTP account.
 * The recipient is fixed on the server; browser visitors cannot alter it.
 */
'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const RECIPIENT = 'info@arminfo.com';
const SUBJECT = 'Արմինֆո ՍՊԸ — Վաճառքի մենեջերի նոր դիմում';
const MAX_BODY = 16 * 1024;
const EXPERIENCE = new Map([
  ['none', 'Փորձ չունեմ'], ['lt1', 'Մինչև 1 տարի'],
  ['1to3', '1–3 տարի'], ['gt3', '3 տարուց ավելի']
]);
const LEGACY_EXPERIENCE = new Set(EXPERIENCE.values());
const LANGUAGES = new Map([['hy', 'Հայերեն'], ['ru', 'Ռուսերեն'], ['en', 'Անգլերեն']]);
const STATIC = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/en.html', ['en.html', 'text/html; charset=utf-8']],
  ['/ru.html', ['ru.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/favicon.ico', ['favicon.ico', 'image/x-icon']],
  ['/assets/favicon-32.png', ['assets/favicon-32.png', 'image/png']],
  ['/assets/favicon-192.png', ['assets/favicon-192.png', 'image/png']],
  ['/script.js', ['script.js', 'text/javascript; charset=utf-8']],
  ['/assets/arminfo-official-logo.png', ['assets/arminfo-official-logo.png', 'image/png']],
  ['/assets/sales-office.webp', ['assets/sales-office.webp', 'image/webp']]
]);

class HttpError extends Error {
  constructor(status, message, code = 'invalid') { super(message); this.status = status; this.code = code; }
}

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Խնդրում ենք ստուգել տվյալները։', 'invalid');
  }
  const field = (key, max) => {
    if (typeof body[key] !== 'string') throw new HttpError(400, 'Խնդրում ենք լրացնել բոլոր պարտադիր դաշտերը։', 'required');
    const value = body[key].trim();
    if (!value || value.length > max || /[\0]/u.test(value)) throw new HttpError(400, 'Խնդրում ենք ստուգել դաշտերի լրացումը։', 'invalid_fields');
    return value;
  };
  if (body.website) throw new HttpError(400, 'Դիմումը չի ընդունվել։', 'rejected');
  const result = {
    name: field('name', 100),
    phone: field('phone', 40),
    city: field('city', 100),
    experience: field('experience', 100),
    pitch: field('pitch', 1400)
  };
  const digits = result.phone.replace(/[^0-9]/g, '');
  if (!/^[+0-9() .-]+$/.test(result.phone) || digits.length < 7 || digits.length > 18) {
    throw new HttpError(400, 'Խնդրում ենք նշել վավեր հեռախոսահամար։', 'phone');
  }
  if (EXPERIENCE.has(result.experience)) result.experience = EXPERIENCE.get(result.experience);
  else if (!LEGACY_EXPERIENCE.has(result.experience)) throw new HttpError(400, 'Ընտրիր աշխատանքային փորձի տարբերակը։', 'experience');
  result.lang = LANGUAGES.has(body.lang) ? body.lang : 'hy';
  return result;
}

function messageText(data, applicationId) {
  return [
    'Արմինֆո ՍՊԸ — Նոր աշխատանքային դիմում',
    'Հաստիք՝ Վաճառքի մենեջեր',
    'Դիմումի ID՝ ' + applicationId,
    'Ամսաթիվ (UTC)՝ ' + new Date().toISOString(),
    'Դիմումի լեզուն՝ ' + (LANGUAGES.get(data.lang) || 'Հայերեն'),
    '',
    'Անուն, ազգանուն՝ ' + data.name,
    'Հեռախոսահամար՝ ' + data.phone,
    'Քաղաք՝ ' + data.city,
    'Վաճառքի փորձ՝ ' + data.experience,
    '',
    'Նոր հաճախորդի ներգրավման մոտեցումը՝',
    data.pitch
  ].join('\n');
}

async function readJson(req) {
  const length = Number(req.headers['content-length'] || 0);
  if (length > MAX_BODY) {
    req.resume();
    throw new HttpError(413, 'Դիմումի չափը չափազանց մեծ է։', 'size');
  }
  const contentType = String(req.headers['content-type'] || '');
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    req.resume();
    throw new HttpError(415, 'Տվյալների անվավեր ձևաչափ։', 'format');
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total <= MAX_BODY) chunks.push(chunk);
  }
  if (total > MAX_BODY) throw new HttpError(413, 'Դիմումի չափը չափազանց մեծ է։', 'size');
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400, 'Տվյալների անվավեր ձևաչափ։', 'format'); }
}

function json(res, status, data) {
  if (res.destroyed) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function createApp({ deliver, publicOrigin = '', rateLimit = 20 } = {}) {
  if (typeof deliver !== 'function') throw new TypeError('deliver must be a function');
  const traffic = new Map();
  const interval = 15 * 60 * 1000;
  let lastSweep = Date.now();
  function allowRequest(ip) {
    const now = Date.now();
    if (now - lastSweep > interval) {
      for (const [key, value] of traffic) if (value.until <= now) traffic.delete(key);
      lastSweep = now;
    }
    let entry = traffic.get(ip);
    if (!entry || entry.until <= now) entry = { count: 0, until: now + interval };
    // Prevent unbounded memory use.
    if (!traffic.has(ip) && traffic.size >= 10000) return false;
    entry.count++;
    traffic.set(ip, entry);
    return entry.count <= rateLimit;
  }

  return async function app(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self'; form-action 'self' mailto:; base-uri 'none'; frame-ancestors 'none'");
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname === '/api/apply' && req.method === 'POST') {
      try {
        // Only accept submissions from our own origin. Do not trust forwarded IP headers.
        if (req.headers.origin) {
          const received = new URL(req.headers.origin);
          if (publicOrigin ? received.origin !== publicOrigin : received.host !== req.headers.host) {
            throw new HttpError(403, 'Դիմումը չի ընդունվել այս էջից։', 'origin');
          }
        }
        if (!allowRequest(req.socket.remoteAddress || 'unknown')) {
          res.setHeader('Retry-After', '900');
          throw new HttpError(429, 'Դիմումների սահմանաչափը գերազանցվել է։ Խնդրում ենք փորձել ավելի ուշ։', 'rate');
        }
        const data = validate(await readJson(req));
        const applicationId = randomUUID();
        // Await SMTP acceptance. Never return success if sending fails.
        await deliver({ to: RECIPIENT, subject: SUBJECT, text: messageText(data, applicationId) });
        json(res, 200, { ok: true, applicationId });
      } catch (error) {
        if (error instanceof HttpError) json(res, error.status, { ok: false, error: error.message, code: error.code });
        else {
          // Keep candidate data and SMTP secrets out of server logs.
          console.error('Application delivery failed.');
          json(res, 503, { ok: false, error: 'Փոստային համակարգը չկարողացավ ընդունել դիմումը։', code: 'delivery' });
        }
      }
      return;
    }
    if (url.pathname === '/api/apply') {
      res.setHeader('Allow', 'POST');
      return json(res, 405, { ok: false, error: 'Օգտագործիր դիմումի ձևը։', code: 'method' });
    }
    if (!['GET', 'HEAD'].includes(req.method) || !STATIC.has(url.pathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const [filename, contentType] = STATIC.get(url.pathname);
    try {
      const content = await fs.readFile(path.join(__dirname, filename));
      res.writeHead(200, {
        'Content-Type': contentType,
        ...(filename.endsWith('.html') ? { 'Content-Language': filename === 'ru.html' ? 'ru' : filename === 'en.html' ? 'en' : 'hy' } : {}),
        'Content-Length': content.length,
        'Cache-Control': filename.startsWith('assets/') ? 'public, max-age=86400' : 'no-cache'
      });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('File unavailable');
    }
  };
}

async function start() {
  const port = Number(process.env.PORT || 3000);
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const required = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length) throw new Error('Missing SMTP settings: ' + missing.join(', '));
  if (!Number.isInteger(port) || port < 1 || port > 65535 || ![465, 587, 2525].includes(smtpPort)) {
    throw new Error('Invalid PORT or SMTP_PORT. Use protected SMTP port 465, 587 or 2525.');
  }
  const publicOrigin = process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : '';
  const rateLimit = Number(process.env.RATE_LIMIT || 20);
  if (!Number.isInteger(rateLimit) || rateLimit < 1) throw new Error('RATE_LIMIT must be a positive integer.');

  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: smtpPort,
    secure: smtpPort === 465,
    requireTLS: smtpPort !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000
  });
  // Confirm that the SMTP service is accessible before accepting applications.
  await transporter.verify();
  const deliver = async message => {
    const info = await transporter.sendMail({
      from: { name: 'Արմինֆո ՍՊԸ | Career', address: process.env.SMTP_FROM },
      ...message
    });
    if (!Array.isArray(info.accepted) || !info.accepted.some(a => String(a).toLowerCase() === RECIPIENT)) {
      throw new Error('SMTP rejected recipient');
    }
  };
  const server = http.createServer(createApp({ deliver, publicOrigin, rateLimit }));
  server.requestTimeout = 30000;
  server.headersTimeout = 10000;
  server.listen(port, process.env.HOST || '0.0.0.0', () => console.log('Արմինֆո ՍՊԸ careers server listening on port ' + port));
}

if (require.main === module) {
  start().catch(error => {
    // Do not log external SMTP responses that might reveal secrets.
    console.error(error.message.startsWith('Missing SMTP settings:') || error.message.startsWith('Invalid PORT') || error.message.startsWith('RATE_LIMIT') ? error.message : 'Could not start application server. Check Node.js, dependencies and SMTP configuration.');
    process.exitCode = 1;
  });
}
module.exports = { createApp, validate, messageText, RECIPIENT, SUBJECT };
