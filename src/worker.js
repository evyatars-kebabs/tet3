import { DurableObject } from 'cloudflare:workers';
import page from './index.html';
import { GEAR, clean, keys, taken } from './rules.js';

const KIDS = [
  { id: 'or-boy', name: 'אור', tag: 'בן' }, { id: 'or-girl', name: 'אור', tag: 'בת' },
  ...['אורי', 'איתן', 'אביתר', 'חיים', 'יהודה', 'יובל', 'יותם', 'לוטם', 'מרק', 'נדב', 'ניר', 'עומר', 'תום', 'תלין',
    'אליאן', 'הודיה', 'נעמה', 'אלה', 'קרינה', 'יוכבד', 'נורן', 'גבע', 'ליה', 'נבו', 'ניצן', 'עלמה'].map(name => ({ id: name, name })),
];

// אובייקט יחיד מטפל בכל הרישומים בזה אחר זה, כך ששניים לא יכולים לתפוס את אותו מקום יחד.
export class Meal extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS dishes (kid TEXT PRIMARY KEY, dish TEXT NOT NULL)');
  }
  rows() { return this.ctx.storage.sql.exec('SELECT kid, dish FROM dishes').toArray(); }
  state() {
    const rows = this.rows(), by = new Map(rows.map(r => [r.kid, r.dish])), used = rows.flatMap(r => keys(r.dish));
    return {
      kids: KIDS.map(k => ({ ...k, dish: by.get(k.id) ?? null })),
      gear: GEAR.map(name => ({ name, taken: used.includes(name) })),
    };
  }
  save(kid, dish) {
    const clash = dish && taken(dish, this.rows().filter(r => r.kid !== kid).map(r => r.dish));
    if (clash) return { taken: clash, ...this.state() };
    if (dish) this.ctx.storage.sql.exec('INSERT INTO dishes VALUES (?, ?) ON CONFLICT(kid) DO UPDATE SET dish = excluded.dish', kid, dish);
    else this.ctx.storage.sql.exec('DELETE FROM dishes WHERE kid = ?', kid);
    return this.state();
  }
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/' && req.method === 'GET')
      return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-cache' } });
    if (pathname !== '/api/meal') return new Response('Not found', { status: 404 });
    const meal = env.MEAL.get(env.MEAL.idFromName('tet3'));
    if (req.method === 'GET') return json(await meal.state());
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    let body;
    try { body = await req.json(); } catch { return json({ error: 'json' }, 400); }
    if (!KIDS.some(k => k.id === body?.kid) || typeof body.dish !== 'string') return json({ error: 'input' }, 400);
    const dish = clean(body.dish);
    if (dish.length > 40 || (dish && !keys(dish).length)) return json({ error: 'input' }, 400);
    const result = await meal.save(body.kid, dish);
    return json(result, result.taken ? 409 : 200);
  },
};
