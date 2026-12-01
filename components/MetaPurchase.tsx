'use client';
import { useEffect } from 'react';
// Tells Meta (Facebook/Instagram ads) that a purchase happened, once per order, after Paystack has confirmed the payment.
// The page address contains the payment reference, so it is hidden from the pixel for a moment while the event is sent.
const PIXEL_ID = '450990217177052';
export default function MetaPurchase({ orderNumber, value, quantity }: { orderNumber: string; value: number; quantity: number }) {
  useEffect(() => {
    try {
      if (!/(^|\.)loftailors\.com$/.test(location.hostname)) return;
      const key = 'loft_fb_purchase_' + orderNumber;
      if (localStorage.getItem(key)) return;
      const w = window as any;
      const original = location.pathname + location.search + location.hash;
      const send = () => {
        try {
          history.replaceState(null, '', location.pathname);
          w.fbq('init', PIXEL_ID);
          w.fbq('track', 'Purchase', { value, currency: 'NGN', content_ids: ['loft-joggers'], content_type: 'product', num_items: quantity, contents: [{ id: 'loft-joggers', quantity }] }, { eventID: orderNumber });
          localStorage.setItem(key, '1');
        } catch {}
        setTimeout(() => { try { history.replaceState(null, '', original); } catch {} }, 2000);
      };
      if (w.fbq) { send(); return; }
      const f: any = (w.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
      if (!w._fbq) w._fbq = f;
      f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      const s = document.createElement('script');
      s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      s.onload = send;
      document.head.appendChild(s);
    } catch {}
  }, [orderNumber, value, quantity]);
  return null;
}
