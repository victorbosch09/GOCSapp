import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/perfil", "/tienda", "/equipo", "/calendario", "/entrenamiento"] },
    ],
    sitemap: "https://www.gocsmilsim.com/sitemap.xml",
    host: "https://www.gocsmilsim.com",
  };
}
