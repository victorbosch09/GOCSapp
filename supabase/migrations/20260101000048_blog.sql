-- Blog posts table
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  slug        text not null unique,
  summary     text,
  body        text,              -- Markdown
  category    text not null check (category in ('Fundamentos','Arma Reforger','Táctica','La unidad')),
  cover_url   text,
  cover_alt   text,
  author      text not null default 'GOCS',
  seo_title   text,
  seo_desc    text,
  status      text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- Auto-set published_at when status flips to published
create or replace function public.set_published_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'published' and (old.status is distinct from 'published') and new.published_at is null then
    new.published_at := now();
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace trigger trg_posts_published_at
  before insert or update on public.posts
  for each row execute procedure public.set_published_at();

-- RLS
alter table public.posts enable row level security;

-- Public: read published posts with past/present date
create policy "public_read_published" on public.posts
  for select using (status = 'published' and published_at <= now());

-- Command staff: full access
create policy "staff_all" on public.posts
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and is_command_staff = true)
  );

-- Storage bucket for blog images (public read)
insert into storage.buckets (id, name, public)
  values ('blog-images', 'blog-images', true)
  on conflict (id) do nothing;

create policy "public_read_blog_images" on storage.objects
  for select using (bucket_id = 'blog-images');

create policy "staff_upload_blog_images" on storage.objects
  for insert with check (
    bucket_id = 'blog-images'
    and exists (select 1 from public.profiles where id = auth.uid() and is_command_staff = true)
  );

create policy "staff_delete_blog_images" on storage.objects
  for delete using (
    bucket_id = 'blog-images'
    and exists (select 1 from public.profiles where id = auth.uid() and is_command_staff = true)
  );

-- Seed: initial article from design
insert into public.posts (title, slug, summary, body, category, cover_url, cover_alt, author, seo_title, seo_desc, status)
values (
  'Qué es el milsim y por qué engancha',
  'que-es-el-milsim',
  'El milsim no es un género más. Es simulación militar aplicada al videojuego, con comunicación real, roles, procedimientos y consecuencias. Te explicamos qué significa y por qué cada vez más jugadores lo eligen.',
  E'## Qué significa milsim\n\nMilsim es la contracción de *military simulation*. No hace referencia a un género de videojuego específico, sino a una forma de jugar que toma prestados los procedimientos, la jerarquía y la comunicación de las fuerzas militares reales.\n\nPuede practicarse en Arma Reforger, en DCS, en Squad o en airsoft. Lo que lo define no es el motor gráfico sino la actitud: cada acción tiene una consecuencia, cada rol una función y cada misión un propósito más allá del marcador.\n\n## En qué se diferencia de un shooter\n\nEn un shooter convencional el objetivo es eliminar al enemigo y el jugador actúa solo aunque esté en equipo. El milsim invierte esa lógica.\n\n**Una acción brillante que rompe el equipo vale menos que una acción promedio ejecutada en sincronía.**\n\nEl explorador que descubre la posición enemiga debe reportarla. El médico que atiende al caído lo hace mientras el resto mantiene fuego de supresión. El conductor del convoy no improvisa la ruta: sigue el plan de movimiento y comunica cada novedad. Nada de esto ocurre de forma automática en el juego, ocurre porque el equipo lo ha acordado y lo practica.\n\n## En qué juegos se practica\n\nArma Reforger es hoy el estándar del milsim moderno. Disponible en PC, PS5 y Xbox, con un motor de simulación que modela balística, heridas, radio y logística de forma realista. El Workshop de la comunidad lo amplía semana a semana.\n\nOtros títulos: Squad, Hell Let Loose, DCS World, Escape from Tarkov y Ground Branch. Cada uno cubre un espectro distinto, del infantería al piloto de caza, del operador urbano al superviviente aislado.\n\n## Lo que el milsim no es\n\nNo es el ejército. Nadie se pone en riesgo real, nadie recibe órdenes que no haya aceptado y nadie pierde nada que importe fuera de la partida. Los procedimientos se toman porque hacen el juego más interesante y más exigente, no porque sea obligatorio seguirlos.\n\nTampoco es un simulador de vuelo con cabina física ni requiere hardware especial. Un mando de consola o teclado y ratón es suficiente para comenzar.\n\n## Cómo empezar\n\nLa barrera más común no es técnica sino cultural: entrar en una unidad organizada cuando no se tienen los procedimientos claros. Por eso el GOCS tiene módulos de instrucción para aspirantes. Cuatro sesiones, conceptos básicos, sin examen previo.\n\n---\n\n*Probado con una unidad que entrena.*',
  'Fundamentos',
  null,
  'Soldados del GOCS en formación nocturna en Arma Reforger',
  'GOCS',
  'Qué es el milsim y por qué engancha | GOCS Milsim',
  'El milsim no es un género. Es simulación militar aplicada al videojuego. Te explicamos qué significa, en qué juegos se practica y cómo empezar desde cero.',
  'draft'
),
(
  'Milsim en PS5 y Xbox: qué necesitas para empezar',
  'milsim-ps5-xbox',
  'Arma Reforger ya está en consolas. Te explicamos qué necesitas, cómo configurarlo y qué esperar de tus primeras sesiones en PS5 y Xbox.',
  null,
  'Arma Reforger',
  null, null, 'GOCS',
  'Milsim en PS5 y Xbox: guía para empezar | GOCS',
  'Arma Reforger en consolas: configuración, controles y primeros pasos para jugadores de PS5 y Xbox que quieren empezar en el milsim.',
  'draft'
),
(
  'CQB en binomio: cómo entrar a una habitación',
  'cqb-en-binomio',
  'El combate en espacios cerrados es la situación más peligrosa del milsim. Te explicamos la técnica básica de entrada en binomio que usamos en el GOCS.',
  null,
  'Táctica',
  null, null, 'GOCS',
  'CQB en binomio: técnica de entrada a habitaciones | GOCS',
  'Aprende la técnica básica de CQB en binomio para Arma Reforger: ángulos, comunicación, roles y errores comunes al limpiar espacios cerrados.',
  'draft'
),
(
  'ACE en Arma Reforger: el sistema médico explicado',
  'ace-sistema-medico-arma-reforger',
  'El sistema médico de Arma Reforger cambia todo: torniquetes, morfina, vendajes y vendajes de presión. Guía completa para no perder a tu binomio.',
  null,
  'Arma Reforger',
  null, null, 'GOCS',
  'Sistema médico de Arma Reforger explicado | GOCS',
  'Guía completa del sistema médico de Arma Reforger: torniquetes, morfina, vendajes y cómo atender heridas bajo fuego en el milsim.',
  'draft'
),
(
  'Cómo hablar por radio sin saturar el canal',
  'radio-milsim-comunicacion',
  'La radio en milsim es una herramienta táctica, no un chat de voz. Te explicamos el protocolo básico para comunicarte con claridad bajo fuego.',
  null,
  'Táctica',
  null, null, 'GOCS',
  'Cómo hablar por radio en milsim sin saturar el canal | GOCS',
  'Protocolo de radio básico para milsim: qué decir, cómo decirlo y cuándo callarse. Mejora tu comunicación táctica en Arma Reforger.',
  'draft'
),
(
  'Leer el mapa cuando el juego no te dice dónde estás',
  'leer-mapa-milsim-arma-reforger',
  'Sin minimapa, sin waypoints automáticos. En milsim la orientación es una habilidad. Te enseñamos a leer un mapa topográfico en Arma Reforger.',
  null,
  'Fundamentos',
  null, null, 'GOCS',
  'Cómo leer el mapa en Arma Reforger y milsim | GOCS',
  'Aprende a orientarte en Arma Reforger sin minimapa: coordenadas de grilla, puntos de referencia y cómo comunicar posiciones al equipo.',
  'draft'
),
(
  'Cómo es tu primera semana en el GOCS',
  'primera-semana-en-gocs',
  'Del formulario al primer contrato: así funciona el proceso de integración en el Grupo Operacional Comando Sur.',
  null,
  'La unidad',
  null, null, 'GOCS',
  'Tu primera semana en el GOCS: proceso de ingreso | GOCS',
  'Del formulario al primer contrato en el GOCS. Así funciona el proceso de integración, los módulos de instrucción y qué esperar en tu primera misión.',
  'draft'
);
