import { createHmac } from 'node:crypto';
import { validateAlumni } from '../src/lib/alumni.ts';

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const unavailable = () => json({ ok: false, message: 'Layanan alumni sedang tidak tersedia. Silakan coba lagi beberapa saat.' }, 503);

export default {
  async fetch(request: Request): Promise<Response> {
    if (!['GET', 'POST'].includes(request.method)) return json({ ok: false, message: 'Metode tidak didukung.' }, 405, { Allow: 'GET, POST' });
    const scriptUrl = process.env.ALUMNI_SCRIPT_URL;
    const secret = process.env.ALUMNI_API_SECRET;
    if (!scriptUrl || !secret || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(scriptUrl)) return unavailable();
    const url = new URL(request.url);
    let payload: Record<string, unknown>;
    if (request.method === 'POST') {
      const origin = request.headers.get('origin');
      if (origin !== url.origin) return json({ ok: false, message: 'Permintaan tidak diizinkan.' }, 403);
      if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ ok: false, message: 'Format data tidak didukung.' }, 415);
      if (Number(request.headers.get('content-length') || 0) > 9000) return json({ ok: false, message: 'Data terlalu besar.' }, 413);
      let raw: unknown;
      try {
        const body = await request.text();
        if (new TextEncoder().encode(body).byteLength > 9000) return json({ ok: false, message: 'Data terlalu besar.' }, 413);
        raw = JSON.parse(body);
      } catch { return json({ ok: false, message: 'Data formulir tidak valid.' }, 400); }
      if (raw && typeof raw === 'object' && 'website' in raw && raw.website) return json({ ok: false, message: 'Pengiriman tidak dapat diproses.' }, 400);
      try {
        const data = validateAlumni(raw);
        const address = request.headers.get('x-vercel-forwarded-for') || 'local';
        const clientKey = createHmac('sha256', secret).update(address).digest('hex');
        payload = { action: 'register', data, clientKey };
      } catch (error) { return json({ ok: false, message: error instanceof Error ? error.message : 'Periksa kembali isian Anda.' }, 400); }
    } else {
      payload = { action: 'list', query: { search: (url.searchParams.get('search') || '').slice(0, 100), level: (url.searchParams.get('level') || '').slice(0, 3), year: (url.searchParams.get('year') || '').slice(0, 4), page: Math.max(1, Math.min(10000, Number(url.searchParams.get('page')) || 1)) } };
    }
    try {
      const response = await fetch(scriptUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, token: secret }), signal: AbortSignal.timeout(20000), redirect: 'follow' });
      if (!response.ok) return unavailable();
      const result = await response.json();
      if (!result.ok) {
        const status = [400, 403, 429].includes(result.status) ? result.status : 503;
        return json({ ok: false, message: status === 429 ? 'Terlalu banyak pengiriman. Silakan coba lagi dalam 15 menit.' : 'Data belum tersimpan. Periksa isian atau coba kembali beberapa saat.' }, status);
      }
      if (request.method === 'POST') return json({ ok: true, id: result.id, published: result.published }, 201);
      // Pertahanan tambahan: proxy juga membatasi field publik secara eksplisit.
      if (!Array.isArray(result.items)) return unavailable();
      return json({ ok: true, items: result.items.map((item: Record<string, unknown>) => ({ id: item.id, name: item.name, level: item.level, graduationYear: item.graduationYear, city: item.city, activity: item.activity, institution: item.institution, story: item.story })), total: result.total, totalPublic: result.totalPublic, page: result.page, pages: result.pages, years: result.years });
    } catch { return unavailable(); }
  },
};
