import Link from "next/link";
import Image from "next/image";

export function PublicFooter() {
  return (
    <footer style={{ background: "#050606", color: "#A3ADAD", fontSize: 14, lineHeight: 1.6 }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "56px 24px 40px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: "40px 48px" }}>
        {/* Brand */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Image src="/img/logo-blanco.png" alt="GOCS Milsim" width={120} height={40} style={{ objectFit: "contain", objectPosition: "left" }} />
          <p style={{ margin: 0, maxWidth: "26em" }}>Grupo Operacional Comando Sur. Unidad hispana de simulación militar en Arma Reforger. Comunidad milsim en español.</p>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Image src="/img/arma-reforger.png" alt="Jugamos en Arma Reforger" width={18} height={18} style={{ opacity: 0.7 }} />
            <span style={{ fontSize: 13, opacity: 0.7 }}>Jugamos en Arma Reforger · Bohemia Interactive</span>
          </div>
        </div>

        {/* Nav */}
        <div>
          <p style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#E8E4DA" }}>Navegación</p>
          <nav style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { href: "/", label: "Inicio" },
              { href: "/blog", label: "Blog" },
              { href: "/organigrama", label: "Organigrama" },
              { href: "/registro", label: "Postularme" },
              { href: "/login", label: "Ingresar" },
            ].map((l) => (
              <Link key={l.href} href={l.href} style={{ color: "#A3ADAD", textDecoration: "none", fontSize: 14 }}>{l.label}</Link>
            ))}
          </nav>
        </div>

        {/* Categories */}
        <div>
          <p style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#E8E4DA" }}>Blog</p>
          <nav style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {["Fundamentos", "Arma Reforger", "Táctica", "La unidad"].map((c) => (
              <Link key={c} href={`/blog/categoria/${c.toLowerCase().replace(/ /g, "-").replace(/á/g, "a").replace(/é/g, "e").replace(/í/g, "i").replace(/ó/g, "o").replace(/ú/g, "u")}`} style={{ color: "#A3ADAD", textDecoration: "none", fontSize: 14 }}>{c}</Link>
            ))}
          </nav>
        </div>

        {/* Discord */}
        <div>
          <p style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#E8E4DA" }}>Comunidad</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <a href="https://discord.gg/kzbSFvC3te" style={{ color: "#A3ADAD", textDecoration: "none", fontSize: 14 }}>Servidor de Discord</a>
            <a href="https://www.youtube.com/@milsimprolat" style={{ color: "#A3ADAD", textDecoration: "none", fontSize: 14 }}>Canal de YouTube</a>
          </div>
        </div>
      </div>

      {/* Legal */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "20px 24px", maxWidth: 1320, margin: "0 auto" }}>
        <p style={{ margin: "0 0 8px", fontSize: 12, lineHeight: 1.6 }}>
          <strong style={{ color: "#E8E4DA" }}>Aviso de ficción:</strong> El Grupo Operacional Comando Sur es una comunidad de simulación militar. Las misiones, rangos, insignias y procedimientos representados en este sitio son ficticios y pertenecen al contexto del videojuego Arma Reforger. No constituyen entrenamiento, afiliación ni relación alguna con ninguna fuerza armada o cuerpo de seguridad real.
        </p>
        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
          <strong style={{ color: "#E8E4DA" }}>Aviso de marca:</strong> Arma Reforger es una marca registrada de Bohemia Interactive a.s. Este sitio no está afiliado, patrocinado ni autorizado por Bohemia Interactive. Los logotipos y nombres de Arma Reforger se usan únicamente con fines informativos.
        </p>
        <p style={{ margin: "12px 0 0", fontSize: 12 }}>&copy; {new Date().getFullYear()} G.O.C.S. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
