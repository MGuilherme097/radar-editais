import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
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
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
