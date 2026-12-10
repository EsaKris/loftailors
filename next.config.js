const fs = require('fs');
const dev = process.env.NODE_ENV !== 'production';

// ── Site address, used for the canonical-host redirect ──
let site = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
if (!site && process.env.VERCEL_PROJECT_PRODUCTION_URL) site = 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
let host = ''; try { host = new URL(site).host; } catch {}
const live = !!host && !/^(localhost|127\.|0\.0\.0\.0)/.test(host);
const altHost = live ? (host.startsWith('www.') ? host.slice(4) : 'www.' + host) : '';
const previewOnly = !!process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production';

// ── Content-Security-Policy ──
// Storefront (static page): scripts may only run if they are our own file or match the SHA-256 written by scripts/prebuild.mjs.
let hashes = []; try { hashes = JSON.parse(fs.readFileSync('.csp-hashes.json', 'utf8')).scriptHashes || []; } catch {}
const common = [
  "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'",
  "font-src 'self' https://fonts.gstatic.com", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "manifest-src 'self'", "frame-src 'none'", "worker-src 'none'",
];
const prodOnly = dev ? [] : ['upgrade-insecure-requests'];
// Meta Pixel and Google Analytics (tracking) are allowed on the public storefront and the order-confirmation page only, never on admin or login pages.
const FB_SCRIPT = 'https://connect.facebook.net', FB_NET = 'https://www.facebook.com';
const GA_SCRIPT = 'https://*.googletagmanager.com';
const GA_NET = 'https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com';
const imgSrc = (extra = '') => `img-src 'self' data: blob:${extra}`;
const storeCsp = [...common, imgSrc(` ${FB_NET} ${GA_NET}`), `script-src 'self' ${hashes.length ? hashes.join(' ') : "'unsafe-inline'"} ${FB_SCRIPT} ${GA_SCRIPT}`, `connect-src 'self' ${FB_NET} ${FB_SCRIPT} ${GA_NET}`, ...prodOnly].join('; ');
// Admin / login / order pages are built by Next.js, which injects its own inline bootstrap scripts, so 'unsafe-inline' is needed here.
// Everything else (framing, plugins, outside connections, form targets) is still locked down. Only the order page may talk to Meta and Google.
let supabaseOrigin = '';
try { supabaseOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').origin; } catch {}
const appPolicy = (tracking) => [...common, imgSrc(tracking ? ` ${FB_NET} ${GA_NET}` : ''),
  `script-src 'self' 'unsafe-inline'${tracking ? ` ${FB_SCRIPT} ${GA_SCRIPT}` : ''}${dev ? " 'unsafe-eval'" : ''}`,
  `connect-src 'self'${supabaseOrigin ? ' ' + supabaseOrigin : ''}${tracking ? ` ${FB_NET} ${FB_SCRIPT} ${GA_NET}` : ''}${dev ? ' ws: wss:' : ''}`, ...prodOnly].join('; ');
const appCsp = appPolicy(false), orderCsp = appPolicy(true);

// ── TEMPORARY setup mode (off by default) ──
// Meta's event setup tool injects its own script into the page and may use a frame, so a strict policy makes it say "pixel not detected".
// Set META_SETUP_MODE=1 in Vercel, redeploy, run the tool, then DELETE the variable and redeploy again. Only the public storefront is relaxed; admin/login/order stay locked.
const setupMode = process.env.META_SETUP_MODE === '1';
const FB_ALL = 'https://*.facebook.com https://*.facebook.net https://*.fbcdn.net';
const storeCspFinal = !setupMode ? storeCsp : storeCsp
  .replace("frame-ancestors 'none'", `frame-ancestors ${FB_ALL}`)
  .replace("frame-src 'none'", `frame-src ${FB_ALL}`)
  .replace(/script-src ([^;]*)/, `script-src $1 ${FB_ALL}`)
  .replace(/connect-src ([^;]*)/, `connect-src $1 ${FB_ALL}`)
  .replace(/img-src ([^;]*)/, `img-src $1 ${FB_ALL}`)
  .replace(/style-src ([^;]*)/, `style-src $1 ${FB_ALL}`);

const baseSecurity = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  ...(setupMode ? [] : [{ key: 'X-Frame-Options', value: 'DENY' }]),   // setup mode: framing is limited to Meta by the CSP instead
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), magnetometer=(), gyroscope=(), accelerometer=(), interest-cohort=(), browsing-topics=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  ...(dev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
  ...(previewOnly ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
];
const noindex = { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' };
const noStore = { key: 'Cache-Control', value: 'private, no-store, max-age=0' };
// Cross-Origin-Opener-Policy is NOT sent on the public storefront: Meta's event setup tool opens the site as a popup and needs window.opener to talk to it.
const coop = { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' };
const csp = (v) => ({ key: 'Content-Security-Policy', value: v });

module.exports = {
  poweredByHeader: false,           // do not advertise the framework
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  compress: true,
  // "/" is the storefront page that scripts/prebuild.mjs writes to public/index.html
  async rewrites() { return [{ source: '/', destination: '/index.html' }]; },
  async redirects() {
    return [
      // One address per page: /index.html duplicates "/", so send it there permanently.
      { source: '/index.html', destination: '/', permanent: true },
      // www and non-www must not both exist (duplicate content). Everything goes to the address in SITE_URL.
      ...(altHost ? [{ source: '/:path*', has: [{ type: 'host', value: altHost }], destination: `${site}/:path*`, permanent: true }] : []),
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: baseSecurity },
      // Public storefront
      { source: '/', headers: [csp(storeCspFinal)] },
      { source: '/index.html', headers: [csp(storeCspFinal)] },
      // Private app pages and APIs: never indexed, never cached by browsers/CDNs
      ...['/admin/:path*', '/login', '/forgot-password', '/reset-password', '/unsubscribe'].map(source => ({ source, headers: [csp(appCsp), noindex, noStore, coop] })),
      { source: '/order/:path*', headers: [csp(orderCsp), noindex, noStore] },
      { source: '/order/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },   // order URLs carry the payment reference
      { source: '/api/:path*', headers: [noindex] },
      { source: '/api/admin/:path*', headers: [noStore] },
      { source: '/api/checkout', headers: [noStore] },
      { source: '/api/paystack/:path*', headers: [noStore] },
      // Static files
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
      { source: '/manifest.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json' }] },
      { source: '/.well-known/security.txt', headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }] },
    ];
  },
};
