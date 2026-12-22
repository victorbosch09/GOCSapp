import type { Metadata } from "next";
import { PublicNav } from "@/components/public/nav";
import { PublicFooter } from "@/components/public/footer";
import { PageTransition } from "@/components/public/page-transition";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: { default: "GOCS Milsim | Clan de milsim en español en Arma Reforger", template: "%s | GOCS" },
  description: "Unidad hispana de simulación militar en Arma Reforger. Entrena con instructores, juega en PC, PS5 o Xbox y postúlate.",
  metadataBase: new URL("https://www.gocsmilsim.com"),
  openGraph: {
    siteName: "GOCS Milsim",
    locale: "es_419",
    type: "website",
    images: [{ url: "/img/compartir.jpg", width: 1200, height: 630, alt: "GOCS Milsim — Clan hispano de Arma Reforger" }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <>
      <PublicNav isLoggedIn={!!user} />
      <main id="main-content" style={{ background: "#0B1011" }}>
        <PageTransition>{children}</PageTransition>
      </main>
      <PublicFooter />
    </>
  );
}
