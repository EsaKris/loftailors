import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.loftailors.com'),

  title: {
    default: 'LOFT | Lilies of the Field Tailors',
    template: '%s | LOF Tailors',
  },

  description:
    'LOFT (Lilies of the Field Tailors) is a Nigerian tailoring and apparel brand based in Makurdi, Benue State. Discover bespoke tailoring, custom clothing, ready-to-wear fashion, alterations and garment manufacturing.',

  applicationName: 'LOF Tailors',

  authors: [
    { name: 'LOF - Lilies of the Field Tailors' },
  ],

  keywords: [
    'LOFT',
    'LOFT Tailors',
    'LOF Tailors',
    'LOF Apparel',
    'Lilies of the Field Tailors',
    'Tailors in Makurdi',
    'Tailoring in Benue State',
    'Bespoke tailoring Nigeria',
    'Custom clothing Nigeria',
    'Fashion designers in Makurdi',
    'Ready-to-wear clothing Nigeria',
    'Menswear Nigeria',
    'Womenswear Nigeria',
    'Clothing alterations',
    'Garment manufacturing Nigeria',
    'Wholesale apparel Nigeria',
  ],

  alternates: {
    canonical: '/',
  },

  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: '/',
    siteName: 'LOFT - Lilies of the Field Tailors',
    title: 'LOFT | Lilies of the Field Tailors',
    description:
      'Discover LOFT, a Nigerian tailoring and apparel brand based in Makurdi, Benue State.',
    images: [
      {
        url: '/assets/img/og.jpg',
        width: 1200,
        height: 630,
        alt: 'LOFT - Lilies of the Field Tailors',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'LOFT | Lilies of the Field Tailors',
    description:
      'Bespoke tailoring, custom clothing and apparel by LOFT in Makurdi, Nigeria.',
    images: ['/assets/img/og.jpg'],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f3e9e0',
};

export default function Root({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('loft_theme')||'light'}catch(e){}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}