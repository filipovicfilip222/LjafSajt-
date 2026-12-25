import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ADRESA, MREZE } from "@/data/sajt";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--archivo",
  display: "swap",
});

const naslov = "Ljaf | Veljko Karanović, strimer";
const opis =
  "Zvanični sajt Veljka Karanovića Ljafa. CS2 i WoW uživo na Kicku, plus YouTube, Instagram, TikTok, Discord i X na jednom mestu.";

export const metadata: Metadata = {
  metadataBase: new URL(ADRESA),
  title: naslov,
  description: opis,
  authors: [{ name: "Veljko Karanović Ljaf" }],
  alternates: { canonical: "/" },
  openGraph: {
    title: naslov,
    description: opis,
    type: "website",
    locale: "sr_RS",
    url: "/",
    siteName: "Ljaf",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Ljafov znak: crni pik sa licem" }],
  },
  twitter: { card: "summary_large_image", site: "@ljaaaf", title: naslov, description: opis, images: ["/og.jpg"] },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#cfcfcb", viewportFit: "cover" };

/* Pre prvog crtanja: bez 3D-a ako korisnik štedi podatke ili pregledač ne ume; ako traži
   manje pokreta, isti miran raspored, a pik postane 3D kad se učita. Na sporoj vezi tekst i dugme posle 2,4 s ne čekaju 3D:
   kontura se skloni na svoje mesto i crta dalje. Bez JS-a sajt je i dalje ceo. */
const PRE = `(function(d){var c=d.documentElement.classList;c.add("js");try{var n=navigator.connection;var x=(n&&n.saveData)||!window.DecompressionStream||!window.WebGL2RenderingContext,m=matchMedia("(prefers-reduced-motion: reduce)").matches;if(x||m)c.add("bez3d");if(m&&!x)c.add("mirno");if(sessionStorage.getItem("ljaf"))c.add("vidjeno")}catch(e){}
setTimeout(function(){if(c.contains("spremno")||c.contains("bez3d"))return;var s=d.querySelector(".kadar .slot"),k=d.querySelector(".kadar"),l=d.querySelector(".loader");if(!s||!l)return;var r=s.getBoundingClientRect(),b=k.getBoundingClientRect(),t=l.style;t.setProperty("--lx",r.left+r.width/2+"px");t.setProperty("--ly",r.top-b.top+r.height/2+"px");t.setProperty("--lh",r.height+"px");c.add("sporo")},2400)})(document)`;

export default function Layout({ children }: { children: React.ReactNode }) {
  const osoba = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Veljko Karanović",
    alternateName: "Ljaf",
    url: ADRESA,
    image: `${ADRESA}/icon-512.png`,
    jobTitle: "Strimer",
    sameAs: MREZE.filter((m) => m.ikona !== "discord").map((m) => m.url),
  };
  return (
    <html lang="sr-Latn" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE }} />
        <link rel="preload" href="/pik.bin" as="fetch" crossOrigin="anonymous" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(osoba) }} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
