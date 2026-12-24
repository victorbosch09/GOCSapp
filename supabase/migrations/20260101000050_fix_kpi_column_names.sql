-- Migration 47 created the kpis table with English column names (code, name, sort_order).
-- The application code uses Spanish names (codigo, nombre, orden).
-- This migration renames the columns if they still have the old English names.
-- It is fully idempotent: IF EXISTS guards prevent errors on a fresh schema
-- where the correct names were used from the start.

do $$
begin
  -- kpis.code → kpis.codigo
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'kpis' and column_name = 'code'
  ) then
    alter table public.kpis rename column code to codigo;
  end if;

  -- kpis.name → kpis.nombre
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'kpis' and column_name = 'name'
  ) then
    alter table public.kpis rename column name to nombre;
  end if;

  -- kpis.sort_order → kpis.orden
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'kpis' and column_name = 'sort_order'
  ) then
    alter table public.kpis rename column sort_order to orden;
  end if;

  -- kpi_criterios.kpi_id → kpi_criterios.kpi_codigo
  -- The FK used to reference kpis.id; after renaming kpis.code → kpis.codigo
  -- the FK is unchanged (it references the PK id, not code), but the column
  -- that holds the join value should be named kpi_codigo to match the app.
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'kpi_criterios' and column_name = 'kpi_id'
  ) then
    alter table public.kpi_criterios rename column kpi_id to kpi_codigo;
  end if;

  -- kpi_criterios.texto → kpi_criterios.criterio
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'kpi_criterios' and column_name = 'texto'
  ) then
    alter table public.kpi_criterios rename column texto to criterio;
  end if;

  -- Normalize kpis.grupo to lowercase ('Fundamentos' → 'fundamentos', etc.)
  if exists (
    select 1 from public.kpis where grupo = 'Fundamentos' limit 1
  ) then
    update public.kpis set grupo = lower(grupo)
    where grupo in ('Fundamentos', 'Habilidades', 'Aparte');
    alter table public.kpis drop constraint if exists kpis_grupo_check;
    alter table public.kpis add constraint kpis_grupo_check
      check (grupo in ('fundamentos', 'habilidades', 'aparte'));
  end if;
end;
$$;
