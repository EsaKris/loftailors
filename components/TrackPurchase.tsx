'use client';
import { useEffect } from 'react';
// Reports a confirmed payment to Meta and Google Analytics, once per order.
// All pixel / analytics code lives in /tracking.js (built from META_PIXEL_ID and GA_MEASUREMENT_ID). Nothing else installs a pixel.
export default function TrackPurchase({ orderNumber, value, quantity }: { orderNumber: string; value: number; quantity: number }) {
  useEffect(() => {
    const key = 'loft_fb_purchase_' + orderNumber;
    const w = window as any;
    const send = () => {
      try {
        if (localStorage.getItem(key)) return;
        w.loftTrack('purchase', { orderId: orderNumber, value, qty: quantity });
        localStorage.setItem(key, '1');
      } catch {}
    };
    if (w.loftTrack) { send(); return; }
    const s = document.createElement('script');
    s.src = '/tracking.js'; s.async = true; s.onload = send;
    document.head.appendChild(s);
  }, [orderNumber, value, quantity]);
  return null;
}
