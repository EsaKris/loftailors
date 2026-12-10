import { createHash } from 'crypto';
import { db } from './db';

// Meta Conversions API: reports a paid order to Meta from the SERVER, as a backup to the browser pixel.
// Browsers often miss the Purchase (iPhones, Facebook/Instagram's in-app browser, ad blockers, a customer who closes the tab at Paystack).
// The event id is the order number, the same id the browser sends, so Meta counts each sale once.
// Switched on only when META_PIXEL_ID and META_CAPI_ACCESS_TOKEN are both set. It never throws and never delays an order for long.
const sha = (v: string) => createHash('sha256').update(v).digest('hex');
const norm = (v?: string | null) => (v || '').trim().toLowerCase();
const hashed = (v?: string | null) => { const n = norm(v); return n ? sha(n) : undefined; };
const compact = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;

export async function sendMetaPurchase(orderId: string, fb?: { p?: string; c?: string; a?: string; at?: number; ip?: string; ua?: string }) {
  const pixel = (process.env.META_PIXEL_ID || '').trim(), token = (process.env.META_CAPI_ACCESS_TOKEN || '').trim();
  if (!/^\d{8,20}$/.test(pixel) || !token) return;
  try {
    const { data } = await db.from('orders')
      .select('order_number,total_kobo,city,state,paid_at,customers(full_name,email,phone_e164),order_items(size)')
      .eq('id', orderId).maybeSingle();
    const o: any = data;
    if (!o) return;
    const c = o.customers || {};
    const [first, ...rest] = String(c.full_name || '').trim().split(/\s+/);
    const phone = String(c.phone_e164 || '').replace(/\D/g, '');
    const paid = o.paid_at ? Math.floor(new Date(o.paid_at).getTime() / 1000) : 0;
    const now = Math.floor(Date.now() / 1000);
    const qty = (o.order_items || []).length || 1;
    const site = (process.env.SITE_URL || '').replace(/\/+$/, '');
    const eventTime = paid && now - paid < 6 * 86400 ? paid : now;
    const body: any = {
      access_token: token,
      data: [{
        event_name: 'Purchase',
        event_time: eventTime,   // Meta rejects events older than 7 days
        event_id: o.order_number,
        action_source: 'website',
        event_source_url: `${site}/order/status`,
        user_data: compact({
          em: hashed(c.email), ph: phone ? sha(phone) : undefined,
          fn: hashed(first), ln: hashed(rest.join(' ')),
          ct: hashed(String(o.city || '').replace(/\s+/g, '')), st: hashed(String(o.state || '').replace(/\s+/g, '')), country: sha('ng'),
          fbp: fb?.p, fbc: fb?.c, client_ip_address: fb?.ip, client_user_agent: fb?.ua,
          external_id: sha(String(o.order_number)),
        }),
        custom_data: { value: Math.round(o.total_kobo) / 100, currency: 'NGN', content_ids: ['loft-joggers'], content_type: 'product', num_items: qty, contents: [{ id: 'loft-joggers', quantity: qty }], order_id: o.order_number },
      }],
    };
    if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE.trim();
    const ver = /^v\d+\.\d+$/.test(process.env.META_GRAPH_VERSION || '') ? process.env.META_GRAPH_VERSION : 'v25.0';
    const r = await fetch(`https://graph.facebook.com/${ver}/${pixel}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(3500) });
    if (!r.ok) { console.error(`Meta Conversions API rejected Purchase for ${o.order_number} (${r.status}):`, (await r.text().catch(() => '')).slice(0, 300)); return; }

    // Custom attribution passback (optional). Needs META_CUSTOM_ATTRIBUTION=1 and a Meta ad id captured from the ad link (?ad_id={{ad.id}}).
    // Must reach Meta within 48 hours of the Purchase, so it is sent right after it. Official event name is AppendAttribution.
    if (process.env.META_CUSTOM_ATTRIBUTION === '1' && fb?.a && fb?.at) {
      const share = Math.min(1, Math.max(0, Number(process.env.META_ATTRIBUTION_SHARE ?? 1) || 1));
      const value = Math.round(o.total_kobo) / 100;
      const ev = (process.env.META_APPEND_EVENT_NAME || 'AppendAttribution').trim();
      const ap: any = {
        access_token: token,
        data: [{
          event_name: ev, event_time: now, event_id: `loft-attr:${o.order_number}:${fb.a}`,
          action_source: 'website', event_source_url: `${site}/order/status`,
          attribution_data: { ad_id: fb.a, touchpoint_ts: fb.at, attribution_share: share, attribution_value: Math.round(value * share * 100) / 100 },
          original_event_data: { event_name: 'Purchase', event_time: eventTime, order_id: o.order_number },
          custom_data: { currency: 'NGN' },
          user_data: body.data[0].user_data,
        }],
      };
      if (body.test_event_code) ap.test_event_code = body.test_event_code;
      const r2 = await fetch(`https://graph.facebook.com/${ver}/${pixel}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ap), signal: AbortSignal.timeout(3500) });
      if (!r2.ok) console.error(`Meta ${ev} rejected for ${o.order_number} (${r2.status}):`, (await r2.text().catch(() => '')).slice(0, 300));
    }
  } catch (e: any) {
    console.error('Meta Conversions API error:', e?.message || e);
  }
}
