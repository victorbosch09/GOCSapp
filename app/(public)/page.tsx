import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DiscordWidget } from "@/components/public/discord-widget";
import { VideoPlayer } from "@/components/public/video-player";
import { LatestVideos } from "@/components/public/latest-videos";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "GOCS Milsim | Clan de milsim en español en Arma Reforger",
  description: "Unidad hispana de simulación militar en Arma Reforger. Entrena con instructores, juega en PC, PS5 o Xbox y postúlate.",
  alternates: { canonical: "https://www.gocsmilsim.com" },
  openGraph: { url: "https://www.gocsmilsim.com", title: "GOCS Milsim | Clan de milsim en español en Arma Reforger", description: "Unidad hispana de simulación militar en Arma Reforger. Entrena con instructores, juega en PC, PS5 o Xbox y postúlate." },
};

const FEATURED_VIDEOS = [
  { id: "anGBqECQa-k", title: "Nos infiltramos en una base del narco en México", duration: "6:23", thumb: "/img/cqb-escalera.jpg", large: true },
  { id: "nJBneiSAOPA", title: "Qué es el milsim y este canal", duration: "6:51", thumb: "/img/cqb-pista.jpg", sub: "Empieza por aquí" },
  { id: "xhJiBIREM24", title: "Misión oficial en contra del narco en México", duration: "2:40:52", thumb: "/img/nvg-contacto.jpg", sub: "Contrato completo" },
  { id: "CXKRSvT-oGM", title: "Módulos 2 a 5 para aspirantes", duration: "56:43", thumb: "/img/formacion.jpg", sub: "Instrucción" },
  { id: "jm9dAdVXPMY", title: "Entrenamiento realista de MOUT", duration: "45:15", thumb: "/img/fabrica.jpg", sub: "Combate urbano" },
];

const ELEMENTS = [
  { name: "Echo", role: "Exploración avanzada", img: "/img/bosque.jpg" },
  { name: "Bravo", role: "Asalto directo", img: "/img/patrulla.jpg" },
  { name: "Sierra", role: "Apoyo y logística", img: "/img/formacion-noche.jpg" },
  { name: "Reaper", role: "Maniobra y flanqueo", img: "/img/nvg-muelle.jpg" },
];

const GALLERY = [
  { src: "/img/helicoptero.jpg", alt: "Helicóptero de inserción sobre terreno montañoso" },
  { src: "/img/mapas.jpg", alt: "Operadores revisando el mapa antes de una misión" },
  { src: "/img/hangar.jpg", alt: "Briefing en hangar antes de una operación nocturna" },
  { src: "/img/tiro.jpg", alt: "Operador en posición de tiro cubriendo el flanco" },
  { src: "/img/fila-cqb.jpg", alt: "Fila táctica de operadores preparándose para el CQB" },
  { src: "/img/observador.jpg", alt: "Observador en posición elevada con visión del objetivo" },
];

const FAQ = [
  { q: "¿Necesito experiencia militar o en simulación?", a: "No. Los módulos de instrucción están diseñados para jugadores sin experiencia previa en milsim. Te enseñamos los procedimientos desde cero." },
  { q: "¿En qué plataformas puedo jugar?", a: "Arma Reforger está disponible en PC, PS5 y Xbox Series X/S. Puedes postularte desde cualquier plataforma." },
  { q: "¿Cuándo son los entrenamientos?", a: "Los entrenamientos regulares son los martes, jueves y domingos. El calendario exacto se confirma en Discord al inicio de cada semana." },
  { q: "¿Qué pasa si no puedo asistir a un entrenamiento?", a: "Se comunica con anticipación. Entendemos los compromisos reales. Lo que sí esperamos es responsabilidad y aviso previo cuando no puedes estar." },
  { q: "¿Cuánto tiempo tarda el proceso de ingreso?", a: "Desde que envías el formulario hasta que eres operador activo son aproximadamente dos a tres semanas, que incluyen la entrevista y los cuatro módulos de instrucción básica." },
];

async function getLatestPost() {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("posts")
      .select("title,slug,summary,category,cover_url,cover_alt,published_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(3);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function LandingPage() {
  const blogPosts = await getLatestPost();

  return (
    <div style={{ background: "#0B1011", color: "#E8E4DA", fontFamily: "var(--font-ibm,'Helvetica Neue',Arial,sans-serif)", fontSize: 17, lineHeight: 1.6, overflowX: "hidden" }}>

      {/* ── HERO ── */}
      <section id="inicio" style={{ position: "relative", minHeight: 726, display: "flex", alignItems: "flex-end", background: "#0B1011", paddingTop: 68 }}>
        <Image src="/img/portada.jpg" alt="Operadores del GOCS formados de noche antes de una operación, captura de Arma Reforger" fill priority style={{ objectFit: "cover", objectPosition: "24% 50%", maskImage: "linear-gradient(90deg, transparent 6%, #000 44%)", WebkitMaskImage: "linear-gradient(90deg, transparent 6%, #000 44%)" }} sizes="100vw" />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "46%", background: "linear-gradient(0deg, #0B1011 4%, rgba(11,16,17,0) 100%)" }} aria-hidden />
        <div style={{ position: "relative", width: "100%", maxWidth: 1368, margin: "0 auto", padding: "72px 24px 64px", boxSizing: "border-box" }}>
          <div style={{ maxWidth: 600, display: "flex", flexDirection: "column", gap: 26 }}>
            <h1 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(68px,10.4vw,150px)", lineHeight: 0.84, textTransform: "uppercase", letterSpacing: "-0.005em" }}>
              En tierra<br />de nadie,<br />el GOCS<br />es la ley
            </h1>
            <p style={{ margin: 0, fontSize: 20, lineHeight: 1.5, maxWidth: "31em" }}>Somos una unidad hispana de simulación militar en Arma Reforger. Entrenas con instructores, entras con tu equipo y cumples el contrato.</p>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
              <Link href="/registro" style={{ background: "#C4161F", color: "#FFFFFF", textDecoration: "none", fontWeight: 600, fontSize: 18, padding: "15px 30px" }}>Postularme al GOCS</Link>
              <a href="https://discord.gg/kzbSFvC3te" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", fontWeight: 500, fontSize: 18, padding: "15px 18px", background: "rgba(11,16,17,.72)", color: "#E8E4DA" }}>
                <span aria-hidden style={{ width: 10, height: 10, borderRadius: "50%", background: "#A8D8DA", display: "inline-block", flexShrink: 0 }} />
                Discord del GOCS
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── FILOSOFÍA ── */}
      <section id="unidad" style={{ padding: "clamp(60px,5.2vw,76px) 24px" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(460px,100%),1fr))", gap: "40px 88px", alignItems: "end" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(48px,5.6vw,82px)", lineHeight: 0.94 }}>
            Aquí el que hace quince bajas corriendo solo no es el mejor operador.
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: "34em" }}>
            <p style={{ margin: 0, fontSize: 19 }}>El mejor es el que mantuvo su sector, reportó a tiempo el contacto que salvó al flanco y arrastró a un herido bajo fuego. En milsim la unidad cumple la misión o no la cumple.</p>
            <p style={{ margin: 0, color: "#A3ADAD" }}>Somos serios en el campo y desfachatados fuera de él. No nos creemos soldados: tomamos prestados sus procedimientos porque funcionan y porque así se juega mejor.</p>
          </div>
        </div>
      </section>

      <div style={{ position: "relative", width: "100%", height: "clamp(260px,39vw,720px)", marginBottom: "clamp(60px,5.2vw,76px)" }}>
        <Image src="/img/equipo.jpg" alt="Ocho operadores del GOCS y un perro de trabajo frente a un muro de concreto" fill style={{ objectFit: "cover", objectPosition: "50% 78%" }} sizes="100vw" />
      </div>

      {/* ── ASÍ SE VIVE UN CONTRATO ── */}
      <section aria-labelledby="noche" style={{ padding: "0 24px clamp(60px,5.2vw,76px)" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "flex", flexDirection: "column", gap: 36 }}>
          <h2 id="noche" style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(42px,4.4vw,64px)", lineHeight: 0.95 }}>Así se vive un contrato</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(270px,100%),1fr))", gap: "36px 12px" }}>
            {[
              { img: "/img/briefing.jpg", pos: "62% 50%", title: "Briefing", text: "La hora anunciada es la del briefing, no la de conectarse. Llegas con mods, audio y radio listos, y sales sabiendo qué te toca." },
              { img: "/img/puente.jpg", pos: "22% 50%", title: "Inserción", text: "En convoy, en helicóptero o a pie. Desde aquí se habla por radio y cada binomio cuida su ángulo." },
              { img: "/img/contacto.jpg", pos: "58% 50%", title: "Contacto", text: "Alguien abre fuego y nadie improvisa. Se fija, se maniobra, se atiende al herido y se cumple el objetivo." },
              { img: "/img/formacion-noche.jpg", pos: "62% 50%", title: "Debriefing", text: "Qué salió bien, qué no y quién lo reconoce. Lo que pasó queda en la historia de la unidad y pesa en el siguiente contrato." },
            ].map((c) => (
              <div key={c.title} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ position: "relative", width: "100%", height: 325 }}>
                  <Image src={c.img} alt="" fill style={{ objectFit: "cover", objectPosition: c.pos }} sizes="(max-width:860px) 100vw, 25vw" />
                </div>
                <h3 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 34, lineHeight: 1 }}>{c.title}</h3>
                <p style={{ margin: 0, paddingRight: 20, color: "#A3ADAD", fontSize: 16 }}>{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── VIDEOS ── */}
      <section id="videos" style={{ background: "#131A1C", padding: "clamp(56px,4.8vw,70px) 24px" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "flex", flexDirection: "column", gap: 40 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "20px 48px" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(48px,5.6vw,82px)", lineHeight: 0.94 }}>Míranos operar</h2>
            <p style={{ margin: 0, maxWidth: "30em", color: "#A3ADAD" }}>Las misiones, los módulos y los entrenamientos del clan se publican en Milsim Pro, con videos nuevos cada semana. <a href="https://www.youtube.com/@milsimprolat" style={{ fontWeight: 600, textUnderlineOffset: 5, whiteSpace: "nowrap", color: "#E8E4DA" }}>Ver el canal</a></p>
          </div>

          {/* Featured grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(480px,100%),1fr))", gap: 40 }}>
            {/* Large featured */}
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <VideoPlayer videoId={FEATURED_VIDEOS[0].id} title={FEATURED_VIDEOS[0].title} thumbSrc={FEATURED_VIDEOS[0].thumb} duration={FEATURED_VIDEOS[0].duration} large />
              <span style={{ fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 40, lineHeight: 1, color: "#E8E4DA" }}>{FEATURED_VIDEOS[0].title}</span>
            </div>

            {/* Side list */}
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}>
              {FEATURED_VIDEOS.slice(1).map((v) => (
                <div key={v.id} style={{ display: "flex", gap: 18, alignItems: "center" }}>
                  <div style={{ flex: "0 0 38%", position: "relative", aspectRatio: "16/9", overflow: "hidden" }}>
                    <VideoPlayer videoId={v.id} title={v.title} thumbSrc={v.thumb} duration={v.duration} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 19, lineHeight: 1.3, color: "#E8E4DA" }}>{v.title}</span>
                    <span style={{ color: "#A3ADAD", fontSize: 15 }}>{v.sub}, {v.duration}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Latest from channel */}
          <LatestVideos />
        </div>
      </section>

      {/* ── DISCORD ── */}
      <section id="discord" style={{ background: "#B3141C", color: "#FFFFFF", padding: "clamp(56px,4.8vw,70px) 24px" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(460px,100%),1fr))", gap: "56px 88px", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-start" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 22 }}>
              <span style={{ fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(140px,19vw,280px)", lineHeight: 0.74, letterSpacing: "-0.02em" }} aria-hidden>DC</span>
              <span style={{ fontWeight: 600, fontSize: 20, lineHeight: 1.25, maxWidth: "7em" }}>Discord es el cuartel</span>
            </div>
            <h2 style={{ margin: "12px 0 0", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(44px,4.6vw,66px)", lineHeight: 0.95 }}>Discord es nuestro cuartel</h2>
            <p style={{ margin: 0, fontSize: 19, maxWidth: "31em" }}>Ahí se publican las misiones, se confirma asistencia y se hacen los briefings por voz. Pasa, preséntate y pregunta lo que quieras.</p>
            <a href="https://discord.gg/kzbSFvC3te" style={{ background: "#0B1011", color: "#FFFFFF", textDecoration: "none", fontWeight: 600, fontSize: 18, padding: "15px 30px", display: "inline-block" }}>Entrar al Discord</a>
          </div>
          <DiscordWidget />
        </div>
      </section>

      {/* ── CUATRO ELEMENTOS ── */}
      <section aria-labelledby="elementos" style={{ padding: "clamp(60px,5.2vw,76px) 24px" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "flex", flexDirection: "column", gap: 48 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(460px,100%),1fr))", gap: "20px 88px", alignItems: "end" }}>
            <h2 id="elementos" style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(48px,5.6vw,82px)", lineHeight: 0.94 }}>Cuatro elementos, una sola unidad</h2>
            <p style={{ margin: 0, color: "#A3ADAD", maxWidth: "30em" }}>El GOCS opera en cuatro escuadras especializadas. Cada una tiene su rol táctico, su cultura interna y sus operadores. Cuando se unen, el contrato se cumple.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(260px,100%),1fr))", gap: 24 }}>
            {ELEMENTS.map((el) => (
              <div key={el.name} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ position: "relative", width: "100%", aspectRatio: "4/3", overflow: "hidden" }}>
                  <Image src={el.img} alt={`Escuadra ${el.name}`} fill style={{ objectFit: "cover" }} sizes="(max-width:860px) 100vw, 25vw" />
                </div>
                <h3 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: 48, lineHeight: 1, textTransform: "uppercase" }}>{el.name}</h3>
                <p style={{ margin: 0, color: "#A3ADAD", fontSize: 15 }}>{el.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── GALERÍA ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(360px,100%),1fr))", gap: 4, marginBottom: "clamp(60px,5.2vw,76px)" }}>
        {GALLERY.map((g) => (
          <div key={g.src} style={{ position: "relative", aspectRatio: "16/9", overflow: "hidden" }}>
            <Image src={g.src} alt={g.alt} fill style={{ objectFit: "cover" }} sizes="(max-width:860px) 100vw, 33vw" loading="lazy" />
          </div>
        ))}
      </div>

      {/* ── CÓMO ENTRAR ── */}
      <section id="ingreso" style={{ padding: "0 24px clamp(60px,5.2vw,76px)" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(460px,100%),1fr))", gap: "40px 88px", alignItems: "start" }}>
          {/* Steps */}
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(48px,5.6vw,82px)", lineHeight: 0.94 }}>De aspirante a operador</h2>
            {[
              { n: 1, t: "Postúlate", d: "Rellena el formulario. Nombre de juego, plataforma, disponibilidad y por qué quieres unirte." },
              { n: 2, t: "Entrevista por Discord", d: "Un instructor te contacta en 48 horas. Breve charla de voz para conocernos." },
              { n: 3, t: "Módulos de instrucción", d: "Cuatro sesiones de entrenamiento básico. Comunicación, formaciones, radio y CQB." },
              { n: 4, t: "Primer contrato", d: "Superas los módulos y participas en tu primera operación como operador activo del GOCS." },
            ].map((s) => (
              <div key={s.n} style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
                <span style={{ fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: 56, lineHeight: 0.9, color: "#C4161F", flexShrink: 0 }}>{s.n}</span>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontWeight: 600, fontSize: 20 }}>{s.t}</h3>
                  <p style={{ margin: 0, color: "#A3ADAD" }}>{s.d}</p>
                </div>
              </div>
            ))}
            <Link href="/registro" style={{ background: "#C4161F", color: "#FFFFFF", textDecoration: "none", fontWeight: 600, fontSize: 18, padding: "15px 30px", display: "inline-block", alignSelf: "flex-start" }}>Postularme ahora</Link>
          </div>

          {/* FAQ */}
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            <h3 style={{ margin: "0 0 20px", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 36, lineHeight: 1 }}>Antes de que preguntes</h3>
            {FAQ.map((f, i) => (
              <details key={i} style={{ borderTop: "1px solid rgba(255,255,255,0.1)", padding: "16px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 17, color: "#E8E4DA", listStyle: "none", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
                  {f.q}
                  <span aria-hidden style={{ fontSize: 24, lineHeight: 1, flexShrink: 0, color: "#A3ADAD" }}>+</span>
                </summary>
                <p style={{ margin: "12px 0 0", color: "#A3ADAD", paddingRight: 24 }}>{f.a}</p>
              </details>
            ))}
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 20, marginTop: 4 }}>
              <a href="https://discord.gg/kzbSFvC3te" style={{ color: "#A8D8DA", fontWeight: 500 }}>¿Tienes otra pregunta? Entra al Discord.</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── BLOG ── */}
      {blogPosts.length > 0 && (
        <section style={{ background: "#DBD6CA", color: "#101113", padding: "clamp(56px,4.8vw,70px) 24px" }}>
          <div style={{ maxWidth: 1320, margin: "0 auto", display: "flex", flexDirection: "column", gap: 40 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px 32px" }}>
              <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(42px,4.8vw,70px)", lineHeight: 0.94, color: "#101113" }}>Milsim en español</h2>
              <Link href="/blog" style={{ color: "#9E141B", fontWeight: 600, fontSize: 15, textDecoration: "none" }}>Ver todos los artículos</Link>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(300px,100%),1fr))", gap: 32 }}>
              {blogPosts.map((p: any) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} style={{ textDecoration: "none", color: "#101113", display: "flex", flexDirection: "column", gap: 14 }}>
                  {p.cover_url && (
                    <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", overflow: "hidden" }}>
                      <Image src={p.cover_url} alt={p.cover_alt ?? ""} fill style={{ objectFit: "cover" }} sizes="(max-width:860px) 100vw, 33vw" loading="lazy" />
                    </div>
                  )}
                  <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9E141B" }}>{p.category}</span>
                  <h3 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 32, lineHeight: 1, color: "#101113" }}>{p.title}</h3>
                  {p.summary && <p style={{ margin: 0, fontSize: 15, color: "#444", lineHeight: 1.5 }}>{p.summary}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CIERRE CTA ── */}
      <section style={{ position: "relative", minHeight: 420, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Image src="/img/formacion.jpg" alt="" fill style={{ objectFit: "cover", objectPosition: "50% 30%" }} sizes="100vw" />
        <div style={{ position: "absolute", inset: 0, background: "rgba(11,16,17,0.75)" }} aria-hidden />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 24, alignItems: "center", padding: "80px 24px", maxWidth: 640 }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(52px,7vw,96px)", lineHeight: 0.9, textTransform: "uppercase" }}>Falta un operador en la formación</h2>
          <p style={{ margin: 0, fontSize: 18, color: "#A3ADAD" }}>El GOCS entrena los martes, jueves y domingos. El calendario de 2027 ya está en curso.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center" }}>
            <Link href="/registro" style={{ background: "#C4161F", color: "#FFFFFF", textDecoration: "none", fontWeight: 600, fontSize: 18, padding: "15px 32px" }}>Postularme al GOCS</Link>
            <a href="https://discord.gg/kzbSFvC3te" style={{ background: "rgba(255,255,255,0.08)", color: "#E8E4DA", textDecoration: "none", fontWeight: 600, fontSize: 18, padding: "15px 32px", border: "1px solid rgba(255,255,255,0.15)" }}>Entrar al Discord</a>
          </div>
        </div>
      </section>

      {/* ── JSON-LD ── */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "GOCS Milsim",
        "url": "https://www.gocsmilsim.com",
        "logo": "https://www.gocsmilsim.com/img/parche.png",
        "description": "Unidad hispana de simulación militar en Arma Reforger",
        "sameAs": ["https://discord.gg/kzbSFvC3te", "https://www.youtube.com/@milsimprolat"],
        "foundingDate": "2024",
        "areaServed": "Latin America",
        "inLanguage": "es",
      }) }} />
    </div>
  );
}
