import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/newsreader/500.css";
import "@/core/themes.css";
import "@/core/app.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "RUWAY Retail · Centro de control con IA",
  description: "Inteligencia de negocios y automatización para retail: ventas omnicanal, inventario, clientes y alertas con IA. Demo con datos ficticios.",
  icons: { icon: "/favicon.svg" },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#eef1f6" };

// aplica el estilo guardado antes de pintar (evita parpadeo)
const boot = `(function(){try{var d=document.documentElement;var s=localStorage.getItem('ruway-style');var m=localStorage.getItem('ruway-mode');d.dataset.style=s||'cristal';d.dataset.mode=m||'light';}catch(e){document.documentElement.dataset.style='cristal';document.documentElement.dataset.mode='light';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-style="cristal" data-mode="light" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: boot }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
