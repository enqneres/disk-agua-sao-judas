import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Disk Água — Receba pedidos de água sem comissão",
    template: "%s",
  },
  description:
    "Crie o seu app de pedidos de água e gás em minutos. Cardápio online, painel de pedidos em tempo real e teste grátis. Sem comissão por pedido.",
  applicationName: "Disk Água",
  appleWebApp: { capable: true, title: "Disk Água", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.jpg" },
};

export const viewport: Viewport = {
  themeColor: "#06266F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${jakarta.variable} ${sora.variable}`}>
      <body className="font-sans antialiased selection:bg-sky-200 selection:text-[#06266F]">
        {children}
        <RegisterSW />
        {PIXEL_ID && /^\d+$/.test(PIXEL_ID) && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
          </Script>
        )}
      </body>
    </html>
  );
}
