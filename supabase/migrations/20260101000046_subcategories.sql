-- Add subcategory column to all catalog tables for tienda filtering
alter table public.weapons      add column if not exists subcategory text;
alter table public.equipment    add column if not exists subcategory text;
alter table public.accessories  add column if not exists subcategory text;
alter table public.vehicles     add column if not exists subcategory text;
