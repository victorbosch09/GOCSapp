-- =============================================================
-- KPI / Training Metrics module — first trimester 2027
-- =============================================================

-- ---- KPI catalogue ----
create table if not exists public.kpis (
  id           uuid primary key default gen_random_uuid(),
  code         text unique not null,
  name         text not null,
  grupo        text not null check (grupo in ('Fundamentos','Habilidades','Aparte')),
  metodo       text not null,
  descripcion  text,
  consejo      text,
  activo       boolean not null default true,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

-- ---- KPI criteria (questions / criteria per KPI) ----
create table if not exists public.kpi_criterios (
  id         uuid primary key default gen_random_uuid(),
  kpi_id     uuid not null references public.kpis(id) on delete cascade,
  orden      int not null,
  texto      text not null,
  created_at timestamptz not null default now(),
  unique (kpi_id, orden)
);

-- ---- Training sessions ----
create type if not exists public.sesion_estado as enum
  ('programada','abierta','en_revision','publicada','cancelada');

create table if not exists public.sesiones_entrenamiento (
  id            uuid primary key default gen_random_uuid(),
  numero        int unique not null,
  fecha         date not null,
  tema          text not null,
  tipo          text not null check (tipo in ('Evaluación','Entrenamiento')),
  ejercicio     text,
  modalidad     text,
  tiempo_meta   int,  -- seconds
  nivel_fuego   int,
  modulos       int[],
  estado        public.sesion_estado not null default 'programada',
  created_at    timestamptz not null default now()
);

-- ---- KPIs measured in each session ----
create table if not exists public.sesion_kpis (
  sesion_id uuid not null references public.sesiones_entrenamiento(id) on delete cascade,
  kpi_id    uuid not null references public.kpis(id) on delete cascade,
  primary key (sesion_id, kpi_id)
);

-- ---- Participants per session ----
create table if not exists public.sesion_participantes (
  id         uuid primary key default gen_random_uuid(),
  sesion_id  uuid not null references public.sesiones_entrenamiento(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  equipo     text,
  asistio    boolean not null default false,
  lidero     boolean not null default false,
  unique (sesion_id, profile_id)
);

-- ---- Evaluation records ----
create table if not exists public.evaluaciones (
  id            uuid primary key default gen_random_uuid(),
  sesion_id     uuid not null references public.sesiones_entrenamiento(id) on delete cascade,
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  kpi_id        uuid not null references public.kpis(id) on delete cascade,
  datos_crudos  jsonb not null default '{}',
  nota          int check (nota >= 0 and nota <= 100),
  evaluador_id  uuid references public.profiles(id),
  observacion   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (sesion_id, profile_id, kpi_id)
);

-- ---- Audit log for published evaluations ----
create table if not exists public.historial_evaluaciones (
  id            uuid primary key default gen_random_uuid(),
  evaluacion_id uuid not null references public.evaluaciones(id) on delete cascade,
  cambiado_por  uuid not null references public.profiles(id),
  valor_anterior int,
  valor_nuevo   int,
  motivo        text,
  cambiado_en   timestamptz not null default now()
);

-- ---- Module certifications ----
create table if not exists public.certificaciones_modulo (
  id               uuid primary key default gen_random_uuid(),
  profile_id       uuid not null references public.profiles(id) on delete cascade,
  modulo           int not null check (modulo between 1 and 12),
  nota_teorica     numeric(4,1),
  practica_aprobada boolean not null default false,
  fecha            date,
  unique (profile_id, modulo)
);

-- ---- RLS ----
alter table public.kpis                    enable row level security;
alter table public.kpi_criterios           enable row level security;
alter table public.sesiones_entrenamiento  enable row level security;
alter table public.sesion_kpis             enable row level security;
alter table public.sesion_participantes    enable row level security;
alter table public.evaluaciones            enable row level security;
alter table public.historial_evaluaciones  enable row level security;
alter table public.certificaciones_modulo  enable row level security;

-- Everyone logged-in reads the KPI catalogue
create policy "kpis_select" on public.kpis for select to authenticated using (true);
create policy "kpi_criterios_select" on public.kpi_criterios for select to authenticated using (true);

-- Everyone sees sessions (even unpublished, to show calendar)
create policy "sesiones_select" on public.sesiones_entrenamiento for select to authenticated using (true);
create policy "sesion_kpis_select" on public.sesion_kpis for select to authenticated using (true);

-- Command staff can manage sessions
create policy "sesiones_command_all" on public.sesiones_entrenamiento for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));

create policy "sesion_kpis_command_all" on public.sesion_kpis for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));

-- Participants: soldiers see their own row; command sees all
create policy "sesion_participantes_own" on public.sesion_participantes for select to authenticated
  using (profile_id = auth.uid());
create policy "sesion_participantes_command" on public.sesion_participantes for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));

-- Evaluations: soldiers see their own published evaluations only
create policy "evaluaciones_own_published" on public.evaluaciones for select to authenticated
  using (
    profile_id = auth.uid()
    and (select estado from public.sesiones_entrenamiento where id = sesion_id) = 'publicada'
  );
-- Instructors and command see all
create policy "evaluaciones_staff" on public.evaluaciones for all to authenticated
  using ((select is_command_staff or is_instructor from public.profiles where id = auth.uid()))
  with check ((select is_command_staff or is_instructor from public.profiles where id = auth.uid()));

-- Historial: command only
create policy "historial_command" on public.historial_evaluaciones for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));

-- Certifications: own row for soldiers, command sees all
create policy "certificaciones_own" on public.certificaciones_modulo for select to authenticated
  using (profile_id = auth.uid());
create policy "certificaciones_command" on public.certificaciones_modulo for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));

-- KPI catalogue: command can edit
create policy "kpis_command_all" on public.kpis for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));
create policy "kpi_criterios_command_all" on public.kpi_criterios for all to authenticated
  using ((select is_command_staff from public.profiles where id = auth.uid()))
  with check ((select is_command_staff from public.profiles where id = auth.uid()));

-- =============================================================
-- Seed: 16 KPIs
-- =============================================================
insert into public.kpis (code, name, grupo, metodo, descripcion, consejo, sort_order) values
  ('comunicacion',      'Comunicación',         'Fundamentos', 'cinco_intentos',
   'El evaluador te observa cinco veces. Suma cuando dices a quién llamas, quién eres y el dato completo.',
   'Practica el formato en voz alta: dirección, distancia y descripción.', 10),
  ('decision',          'Decisión',             'Fundamentos', 'cinco_intentos',
   'Suma cuando haces lo correcto sin orden en 10 segundos o menos.',
   'Estudia la tabla de situaciones del reglamento.', 20),
  ('disciplina_tiro',   'Disciplina de tiro',   'Fundamentos', 'cinco_intentos',
   'Suma cuando disparas a un enemigo confirmado, en tu sector y sin compañeros delante. El fuego amigo da nota 0.',
   'Antes de disparar, mira quién está entre tú y el blanco.', 30),
  ('control_bajo_fuego','Control bajo fuego',   'Fundamentos', 'cinco_intentos',
   'Suma cuando cubres tu sector, sigues con tu binomio y cumples la última orden, las tres a la vez. Se observa en los minutos 2, 4, 6, 8 y 10.',
   'Cuando empiece el fuego, ubica primero a tu binomio.', 40),
  ('trc',               'TRC',                  'Fundamentos', 'cronometro',
   'Tiempo de reacción al contacto en segundos. Se promedian tres contactos sorpresa. Nota = 100 − 20 × (segundos − 3), mínimo 0.',
   'Entrena el reflejo: cobertura, sector, reportar.', 50),
  ('punteria',          'Puntería',             'Habilidades', 'conteo',
   'Diez blancos con tiempo límite. Cada acierto vale 10 puntos, menos los civiles batidos. Solo ejercicios individuales.',
   'Respira y controla el gatillo.', 60),
  ('shooting_drill',    'Shooting Drill',       'Habilidades', 'tiempo',
   'Nota = tiempo_meta / tiempo_final × 100 (máx 100). Cada error suma 5 s. Línea de tiro violada = 0.',
   'La cobertura antes que la velocidad.', 70),
  ('cqb',               'CQB',                  'Habilidades', 'cinco_preguntas',
   'Combate en espacios cerrados. Cinco preguntas sí/no sobre la última repetición.',
   'Esquina limpia antes de avanzar.', 80),
  ('mout',              'MOUT',                 'Habilidades', 'cinco_preguntas',
   'Combate en zona urbana. Cinco preguntas sí/no sobre la última repetición.',
   'Nunca el centro de la calle.', 90),
  ('saltos_repliegues', 'Saltos y repliegues',  'Habilidades', 'cinco_preguntas',
   'Movimiento táctico con binomio. Cinco preguntas sí/no.',
   'Elige cobertura antes de moverte.', 100),
  ('asalto',            'Asalto',               'Habilidades', 'cinco_preguntas',
   'Avance bajo fuego de apoyo. Cinco preguntas sí/no.',
   'No frenes el asalto; sigue a tu binomio.', 110),
  ('defensa',           'Defensa',              'Habilidades', 'cinco_preguntas',
   'Posición defensiva. Cinco preguntas sí/no.',
   'Ocupa tu sector y dispara solo en él.', 120),
  ('primeros_auxilios', 'Primeros auxilios',    'Habilidades', 'cinco_preguntas',
   'Atención al herido bajo fuego. Cinco preguntas sí/no.',
   'Primero fuego, luego al herido.', 130),
  ('conocimiento_tecnico','Conocimiento técnico','Aparte',     'examen',
   'Porcentaje de respuestas correctas en el examen teórico.',
   'Repasa el reglamento antes de cada sesión.', 140),
  ('liderazgo',         'Liderazgo',            'Aparte',      'cinco_intentos',
   'Solo se evalúa si lideraste ese día. Suma cuando das una orden con quién, qué y dónde en 10 s o menos.',
   'Una frase: Rojo, cubre la casa del norte.', 150),
  ('asistencia',        'Asistencia',           'Aparte',      'automatico',
   'Sesiones asistidas entre sesiones realizadas desde tu fecha de ingreso, por 100.',
   'Conecta 15 minutos antes de la H.', 160)
on conflict (code) do nothing;

-- =============================================================
-- Seed: criteria per skill KPI
-- =============================================================
insert into public.kpi_criterios (kpi_id, orden, texto)
select k.id, c.orden, c.texto
from public.kpis k
join (values
  ('cqb', 1, 'No se detuvo en la puerta'),
  ('cqb', 2, 'Limpió su esquina'),
  ('cqb', 3, 'Respetó su sector'),
  ('cqb', 4, 'Usó las voces'),
  ('cqb', 5, 'Identificó antes de disparar'),
  ('mout', 1, 'Evitó el centro de la calle'),
  ('mout', 2, 'Revisó ventanas y azoteas'),
  ('mout', 3, 'Cubrió su sector'),
  ('mout', 4, 'Cruzó rápido las aberturas'),
  ('mout', 5, 'Guardó distancia'),
  ('saltos_repliegues', 1, 'Eligió cobertura antes de moverse'),
  ('saltos_repliegues', 2, 'Esperó a su binomio'),
  ('saltos_repliegues', 3, 'Saltó en 5 segundos o menos'),
  ('saltos_repliegues', 4, 'Cubrió al llegar'),
  ('saltos_repliegues', 5, 'Terminó junto a su binomio'),
  ('asalto', 1, 'Avanzó con fuego de apoyo'),
  ('asalto', 2, 'Cumplió su rol'),
  ('asalto', 3, 'Obedeció el cambio o alto del fuego'),
  ('asalto', 4, 'No frenó el asalto'),
  ('asalto', 5, 'Aseguró su sector al final'),
  ('defensa', 1, 'Ocupó su sector'),
  ('defensa', 2, 'Disparó solo en él'),
  ('defensa', 3, 'Reportó la amenaza'),
  ('defensa', 4, 'Cambió de posición'),
  ('defensa', 5, 'Se replegó solo con orden'),
  ('primeros_auxilios', 1, 'Respondió al fuego antes de ir por el herido'),
  ('primeros_auxilios', 2, 'Lo movió a cobertura'),
  ('primeros_auxilios', 3, 'Detuvo primero la hemorragia grave'),
  ('primeros_auxilios', 4, 'Reportó su color'),
  ('primeros_auxilios', 5, 'No dejó su sector sin avisar')
) as c(kpi_code, orden, texto) on k.code = c.kpi_code
on conflict (kpi_id, orden) do nothing;

-- =============================================================
-- Seed: 13 training sessions (2027 Q1)
-- =============================================================
insert into public.sesiones_entrenamiento
  (numero, fecha, tema, tipo, ejercicio, modalidad, tiempo_meta, nivel_fuego, modulos, estado)
values
  (1,  '2027-01-05', 'Primera evaluación',                    'Evaluación',    'Prueba base',              'individual', 60,  3, null,     'programada'),
  (2,  '2027-01-12', 'Comunicación y heridos',                'Entrenamiento', 'Abanico con compañero',    'individual', 45,  1, null,     'programada'),
  (3,  '2027-01-19', 'El binomio que nunca se detiene',       'Entrenamiento', 'Muevo, cubro',             'pareja',     75,  1, null,     'programada'),
  (4,  '2027-01-26', 'Formaciones, cruces y perímetro',       'Entrenamiento', 'Cuña viva',                'equipo',     150, 2, null,     'programada'),
  (5,  '2027-02-02', 'CQB: entrar sin detenerse',             'Entrenamiento', 'Umbral',                   'individual', 45,  2, null,     'programada'),
  (6,  '2027-02-09', 'Decisión y herramientas',               'Entrenamiento', 'Caja de herramientas',     'individual', 90,  2, null,     'programada'),
  (7,  '2027-02-16', 'Dos plantas y rescate de un VIP',       'Entrenamiento', 'Pasillo y escalera',       'pareja',     60,  3, '{9}',    'programada'),
  (8,  '2027-02-23', 'Segunda evaluación',                    'Evaluación',    'Prueba base',              'individual', 60,  3, null,     'programada'),
  (9,  '2027-03-02', 'La calle y el puesto de control',       'Entrenamiento', 'Vertical',                 'equipo',     100, 3, '{9}',    'programada'),
  (10, '2027-03-09', 'Reconocimiento y ruptura de contacto',  'Entrenamiento', 'Ruptura',                  'equipo',     120, 4, '{10}',   'programada'),
  (11, '2027-03-16', 'Asalto con apoyo aéreo',                'Entrenamiento', 'Relevo de fuego',          'equipo',     120, 4, '{11}',   'programada'),
  (12, '2027-03-23', 'Defensa y extracción',                  'Entrenamiento', 'Tres líneas',              'equipo',     120, 5, '{11,12}','programada'),
  (13, '2027-03-30', 'Evaluación final',                      'Evaluación',    'Prueba base',              'individual', 60,  3, null,     'programada')
on conflict (numero) do nothing;

-- =============================================================
-- Link KPIs to sessions (always: control_bajo_fuego, shooting_drill, asistencia, liderazgo)
-- Additional per session per PDF spec
-- =============================================================
do $$
declare
  base_kpis text[] := array['control_bajo_fuego','shooting_drill','asistencia','liderazgo'];
  s1  uuid; s2  uuid; s3  uuid; s4  uuid; s5  uuid; s6  uuid; s7  uuid;
  s8  uuid; s9  uuid; s10 uuid; s11 uuid; s12 uuid; s13 uuid;
  k_kpi uuid;
  kpi_code text;
begin
  select id into s1  from public.sesiones_entrenamiento where numero=1;
  select id into s2  from public.sesiones_entrenamiento where numero=2;
  select id into s3  from public.sesiones_entrenamiento where numero=3;
  select id into s4  from public.sesiones_entrenamiento where numero=4;
  select id into s5  from public.sesiones_entrenamiento where numero=5;
  select id into s6  from public.sesiones_entrenamiento where numero=6;
  select id into s7  from public.sesiones_entrenamiento where numero=7;
  select id into s8  from public.sesiones_entrenamiento where numero=8;
  select id into s9  from public.sesiones_entrenamiento where numero=9;
  select id into s10 from public.sesiones_entrenamiento where numero=10;
  select id into s11 from public.sesiones_entrenamiento where numero=11;
  select id into s12 from public.sesiones_entrenamiento where numero=12;
  select id into s13 from public.sesiones_entrenamiento where numero=13;

  -- Insert base KPIs for all sessions
  for kpi_code in select unnest(base_kpis) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s1,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s2,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s3,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s4,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s5,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s6,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s7,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s8,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s9,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s10,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s11,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s12,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s13,k_kpi) on conflict do nothing;
  end loop;

  -- Session-specific additional KPIs
  for kpi_code in select unnest(array['punteria','comunicacion','decision','disciplina_tiro','trc']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s1,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s8,k_kpi) on conflict do nothing;
    insert into public.sesion_kpis values (s13,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['punteria','primeros_auxilios','comunicacion']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s2,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['saltos_repliegues','disciplina_tiro']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s3,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['saltos_repliegues','decision']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s4,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['punteria','cqb','disciplina_tiro']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s5,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['punteria','primeros_auxilios','decision']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s6,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['cqb','comunicacion']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s7,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['mout','disciplina_tiro']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s9,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['saltos_repliegues','comunicacion']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s10,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['asalto','decision']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s11,k_kpi) on conflict do nothing;
  end loop;

  for kpi_code in select unnest(array['defensa','comunicacion']) loop
    select id into k_kpi from public.kpis where code = kpi_code;
    insert into public.sesion_kpis values (s12,k_kpi) on conflict do nothing;
  end loop;
end $$;
