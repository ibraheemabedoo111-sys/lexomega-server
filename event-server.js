// سيرفر أحداث LEX-Ω — بدون أي مكتبات. التشغيل:
//   ADMIN_SECRET=كلمة_سر_قوية node event-server.js
// ثم ضع رابطه في اللعبة: const EVENT_SERVER='https://رابط-سيرفرك';
const http = require('http');
const crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const SECRET = process.env.ADMIN_SECRET;
if (!SECRET || SECRET.length < 8) { console.error('ضع ADMIN_SECRET (8 أحرف على الأقل)'); process.exit(1); }

let current = null; // {id,key,endsAt}
const H = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const send = (res, code, obj) => { res.writeHead(code, H); res.end(JSON.stringify(obj)); };

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (!req.url.startsWith('/event')) return send(res, 404, { error: 'not found' });
  if (req.method === 'GET') {
    if (current && current.endsAt <= Date.now()) current = null;
    return send(res, 200, current || {});
  }
  if (req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 2048) req.destroy(); });
    req.on('end', () => {
      let d; try { d = JSON.parse(body); } catch { return send(res, 400, { error: 'bad json' }); }
      if (!same(d.secret || '', SECRET)) return send(res, 401, { error: 'unauthorized' });
      if (d.stop) { current = null; return send(res, 200, { ok: true }); }
      const minutes = Math.max(1, Math.min(240, Number(d.minutes) || 5));
      if (typeof d.key !== 'string' || !/^[A-Za-z]{1,30}$/.test(d.key)) return send(res, 400, { error: 'bad key' });
      current = { id: Date.now(), key: d.key, endsAt: Date.now() + minutes * 60000 };
      send(res, 200, { ok: true, event: current });
    });
    return;
  }
  send(res, 405, { error: 'method' });
}).listen(PORT, () => console.log('event server on :' + PORT));
