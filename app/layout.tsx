import type { Metadata } from "next";
import { Geist, Geist_Mono, Oswald, Sofia_Sans_Extra_Condensed, IBM_Plex_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmProvider } from "@/components/ui/confirm-provider";
import { PushManagerScript } from "@/components/pwa/push-manager";
import "./globals.css";
import "./portal.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const oswald = Oswald({ variable: "--font-oswald", subsets: ["latin"], weight: ["400","500","600","700"] });
// Public site fonts
const sofia = Sofia_Sans_Extra_Condensed({ variable: "--font-sofia", subsets: ["latin"], weight: ["800","900"], display: "swap" });
const ibm = IBM_Plex_Sans({ variable: "--font-ibm", subsets: ["latin"], weight: ["400","500","600"], display: "swap" });

export const metadata: Metadata = {
  title: "G.O.C.S. — Grupo Operacional Comando Sur",
  description:
    "Portal de operaciones del Grupo Operacional Comando Sur (G.O.C.S.) — rangos, economía interna, tienda de equipamiento y contratos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`dark ${geistSans.variable} ${geistMono.variable} ${oswald.variable} ${sofia.variable} ${ibm.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ConfirmProvider>{children}</ConfirmProvider>
        <Toaster richColors position="top-right" theme="dark" />
        <PushManagerScript />
      </body>
    </html>
  );
}
