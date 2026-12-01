-- Reseñas de clientes (ejecutar una vez en Supabase → SQL Editor).
-- Los clientes solo pueden ENVIAR reseñas; se publican cuando tú pones aprobada = true
-- (Supabase → Table Editor → resenas, o desde el panel admin).
create table if not exists resenas (
  id bigint generated always as identity primary key,
  producto_id text references productos(id) on delete set null, -- opcional: reloj que compró
  nombre text not null check (char_length(nombre) between 2 and 40),
  estrellas int not null check (estrellas between 1 and 5),
  comentario text not null check (char_length(comentario) between 10 and 500),
  aprobada boolean not null default false,
  creado timestamptz not null default now()
);
alter table resenas enable row level security;
drop policy if exists "resenas publicas aprobadas" on resenas;
create policy "resenas publicas aprobadas" on resenas for select using (aprobada = true);
drop policy if exists "cualquiera envia resena pendiente" on resenas;
create policy "cualquiera envia resena pendiente" on resenas for insert with check (aprobada = false);
drop policy if exists "resenas admin" on resenas;
create policy "resenas admin" on resenas for all using (es_admin()) with check (es_admin());

-- Si ya habías creado la tabla antes, permite reseñas generales (sin reloj):
alter table resenas alter column producto_id drop not null;
