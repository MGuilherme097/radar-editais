import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Figtree, Geist_Mono } from "next/font/google";
import { SCRIPT_TEMA } from "@/lib/tema";
import "./globals.css";

// Substituta gratuita da AmsiPro, a fonte do site do Instituto (ver globals.css).
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Radar de Editais | Instituto Ânima",
  description:
    "Prospecção de editais, chamadas públicas e oportunidades de captação para investimento social.",
};

// viewport-fit=cover: libera a área segura do iPhone para o menu do rodapé.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Layout raiz mínimo: o topo e o menu ficam em (painel)/layout.tsx, para o one page sair limpo.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: o script abaixo põe data-tema no <html> antes do React (de propósito).
    <html lang="pt-BR" suppressHydrationWarning className={`${figtree.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
