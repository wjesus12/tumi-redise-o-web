-- NOCTIS · Instalación completa de la base de datos (generado por herramientas/unir-sql.mjs)
-- Copia TODO este archivo, pégalo en Supabase → SQL Editor → New query y pulsa "Run".

-- ════════════ 01-esquema.sql ════════════
-- ═══════════════════════════════════════════════════════════════
--  NOCTIS · Esquema Supabase (PostgreSQL)
--  Ejecuta este archivo completo en: Supabase → SQL Editor → New query
--  Después ejecuta 02-semilla.sql (productos y cupones).
-- ═══════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Ajustes generales (campaña Black Friday, adelanto) ──
create table if not exists ajustes (
  clave text primary key,
  valor jsonb not null
);
insert into ajustes (clave, valor) values
  ('black_friday', '{"inicio":"2026-11-26T00:00:00-05:00","fin":"2026-11-30T23:59:59-05:00"}'),
  ('adelanto', '20'),
  ('adelanto_multiple', '40'),
  ('adelanto_provincia', '25'),
  ('adelanto_multiple_provincia', '50')
on conflict (clave) do nothing;

-- ── Productos ──
create table if not exists productos (
  id text primary key,
  nombre text not null,
  linea text not null,
  categoria text not null check (categoria in ('deportivo', 'formal', 'accesorio')),
  movimiento text not null,
  ref text default '',
  precio numeric(10,2) not null check (precio > 0),
  bf int not null default 0 check (bf between 0 and 90),
  stock int not null default 5,
  etiquetas text[] not null default '{}',
  outfits text[] not null default '{}',
  descripcion text default '',
  imagen text default '',
  imagenes text[] not null default '{}',
  specs jsonb,
  visual jsonb,
  activo boolean not null default true,
  orden int not null default 0,
  actualizado timestamptz not null default now()
);

-- Si la tabla ya existía: permitir accesorios en el catálogo
alter table productos drop constraint if exists productos_categoria_check;
alter table productos add constraint productos_categoria_check check (categoria in ('deportivo', 'formal', 'accesorio'));

-- ── Cupones ──
create table if not exists cupones (
  codigo text primary key,
  porcentaje int not null check (porcentaje between 1 and 90),
  minimo numeric(10,2) not null default 0,
  descripcion text default '',
  activo boolean not null default true,
  usos int not null default 0,
  max_usos int,
  vence timestamptz,
  creado timestamptz not null default now()
);

-- ── Clientes (CRM) ──
create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text not null unique,
  dni text,
  email text,
  departamento text,
  provincia text,
  distrito text,
  acepta_marketing boolean default true,
  etiquetas text[] not null default '{}',
  notas text default '',
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- ── Pedidos ──
create sequence if not exists pedidos_numero start 1001;
create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('AT-' || nextval('pedidos_numero')),
  cliente_id uuid references clientes(id) on delete set null,
  items jsonb not null,
  cupon text,
  regular numeric(10,2) not null,
  descuento_bf numeric(10,2) not null default 0,
  subtotal numeric(10,2) not null,
  descuento_cupon numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  adelanto numeric(10,2) not null,
  saldo numeric(10,2) not null,
  entrega jsonb,
  notas text default '',
  estado text not null default 'nuevo'
    check (estado in ('nuevo', 'separado', 'enviado', 'en_agencia', 'entregado', 'cancelado')),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index if not exists pedidos_creado_idx on pedidos (creado desc);
create index if not exists pedidos_cliente_idx on pedidos (cliente_id);

-- ── Administradores (usuarios de Supabase Auth con acceso al panel) ──
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado timestamptz not null default now()
);

create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ── Vista CRM: clientes con métricas ──
create or replace view vista_clientes with (security_invoker = true) as
select c.*,
  count(p.id) filter (where p.estado <> 'cancelado') as pedidos,
  coalesce(sum(p.total) filter (where p.estado <> 'cancelado'), 0) as total_comprado,
  max(p.creado) as ultimo_pedido
from clientes c
left join pedidos p on p.cliente_id = c.id
group by c.id;

-- ═══════════════ Seguridad (RLS) ═══════════════
alter table ajustes enable row level security;
alter table productos enable row level security;
alter table cupones enable row level security;
alter table clientes enable row level security;
alter table pedidos enable row level security;
alter table admins enable row level security;

drop policy if exists "productos visibles" on productos;
create policy "productos visibles" on productos for select using (activo or es_admin());
drop policy if exists "productos admin" on productos;
create policy "productos admin" on productos for all using (es_admin()) with check (es_admin());

drop policy if exists "ajustes lectura" on ajustes;
create policy "ajustes lectura" on ajustes for select using (true);
drop policy if exists "ajustes admin" on ajustes;
create policy "ajustes admin" on ajustes for all using (es_admin()) with check (es_admin());

drop policy if exists "cupones admin" on cupones;
create policy "cupones admin" on cupones for all using (es_admin()) with check (es_admin());
drop policy if exists "clientes admin" on clientes;
create policy "clientes admin" on clientes for all using (es_admin()) with check (es_admin());
drop policy if exists "pedidos admin" on pedidos;
create policy "pedidos admin" on pedidos for all using (es_admin()) with check (es_admin());
drop policy if exists "admins lectura propia" on admins;
create policy "admins lectura propia" on admins for select using (user_id = auth.uid());

-- ═══════════════ Funciones públicas (RPC) ═══════════════

-- ¿Está activo el Black Friday?
create or replace function bf_activo() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select now() between (valor->>'inicio')::timestamptz and (valor->>'fin')::timestamptz
       from ajustes where clave = 'black_friday'), false);
$$;

-- Validar cupón contra un subtotal
create or replace function validar_cupon(p_codigo text, p_subtotal numeric)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c cupones;
begin
  select * into c from cupones where codigo = upper(trim(p_codigo));
  if not found or not c.activo or (c.vence is not null and c.vence < now())
     or (c.max_usos is not null and c.usos >= c.max_usos) then
    return jsonb_build_object('valido', false, 'mensaje', 'Este cupón no existe o ya no está vigente.');
  end if;
  if p_subtotal < c.minimo then
    return jsonb_build_object('valido', false,
      'mensaje', format('Este cupón aplica desde S/ %s. Te faltan S/ %s.', c.minimo, c.minimo - p_subtotal));
  end if;
  return jsonb_build_object('valido', true, 'codigo', c.codigo, 'porcentaje', c.porcentaje, 'minimo', c.minimo,
    'mensaje', format('¡Listo! %s%% extra aplicado.', c.porcentaje));
end $$;

-- Crear pedido: recalcula precios en el servidor (no confía en el navegador)
create or replace function crear_pedido(p_cliente jsonb, p_items jsonb, p_cupon text, p_entrega jsonb, p_notas text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_tel text := regexp_replace(coalesce(p_cliente->>'telefono', ''), '\D', '', 'g');
  v_cliente uuid;
  v_bf boolean := bf_activo();
  v_regular numeric := 0;
  v_subtotal numeric := 0;
  v_desc_cupon numeric := 0;
  v_total numeric;
  v_adelanto numeric := coalesce((select (valor #>> '{}')::numeric from ajustes where clave = 'adelanto'), 20);
  v_adelanto_multiple numeric := coalesce((select (valor #>> '{}')::numeric from ajustes where clave = 'adelanto_multiple'), 40);
  v_provincia boolean := coalesce(p_entrega->>'zona', 'lima') = 'provincia';
  v_unidades int := 0;
  v_items jsonb := '[]'::jsonb;
  v_cupon cupones;
  it jsonb;
  pr productos;
  v_cant int;
  v_unit numeric;
  v_pedido pedidos;
begin
  if length(v_tel) < 9 or length(coalesce(p_cliente->>'nombre', '')) < 3 then
    raise exception 'Datos del cliente incompletos';
  end if;
  if jsonb_array_length(coalesce(p_items, '[]')) = 0 or jsonb_array_length(p_items) > 20 then
    raise exception 'Pedido vacío o demasiado grande';
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    select * into pr from productos where id = it->>'id' and activo;
    if not found then raise exception 'Producto no disponible: %', it->>'id'; end if;
    v_cant := greatest(1, least(5, coalesce((it->>'cantidad')::int, 1)));
    if pr.categoria <> 'accesorio' then v_unidades := v_unidades + v_cant; end if; -- el adelanto se cuenta por relojes
    v_unit := case when v_bf and pr.bf > 0 then round(pr.precio * (1 - pr.bf / 100.0)) else pr.precio end;
    v_regular := v_regular + pr.precio * v_cant;
    v_subtotal := v_subtotal + v_unit * v_cant;
    v_items := v_items || jsonb_build_object('id', pr.id, 'nombre', pr.nombre, 'linea', pr.linea, 'cantidad', v_cant, 'precio_unit', v_unit);
  end loop;

  if p_cupon is not null and p_cupon <> '' then
    select * into v_cupon from cupones where codigo = upper(trim(p_cupon)) and activo
      and (vence is null or vence > now()) and (max_usos is null or usos < max_usos);
    if found and v_subtotal >= v_cupon.minimo then
      v_desc_cupon := round(v_subtotal * v_cupon.porcentaje / 100.0);
      update cupones set usos = usos + 1 where codigo = v_cupon.codigo;
    else
      v_cupon := null;
    end if;
  end if;

  v_total := greatest(0, v_subtotal - v_desc_cupon);
  -- S/ 20 por 1 reloj · S/ 40 desde 2 relojes
  -- Lima Metropolitana: 20 / 40 · Provincia: 25 / 50
  if v_provincia then
    v_adelanto := coalesce((select (valor #>> '{}')::numeric from ajustes where clave = 'adelanto_provincia'), 25);
    v_adelanto_multiple := coalesce((select (valor #>> '{}')::numeric from ajustes where clave = 'adelanto_multiple_provincia'), 50);
  end if;
  if v_unidades >= 2 then v_adelanto := v_adelanto_multiple; end if;
  v_adelanto := least(v_adelanto, v_total);

  insert into clientes (nombre, telefono, dni, email, departamento, provincia, distrito, acepta_marketing)
  values (p_cliente->>'nombre', v_tel, p_cliente->>'dni', nullif(p_cliente->>'email', ''), p_cliente->>'departamento',
          p_cliente->>'provincia', p_cliente->>'distrito', coalesce((p_cliente->>'acepta_marketing')::boolean, true))
  on conflict (telefono) do update set
    nombre = excluded.nombre, dni = coalesce(excluded.dni, clientes.dni), email = coalesce(excluded.email, clientes.email),
    departamento = excluded.departamento, provincia = excluded.provincia, distrito = excluded.distrito,
    acepta_marketing = excluded.acepta_marketing, actualizado = now()
  returning id into v_cliente;

  insert into pedidos (cliente_id, items, cupon, regular, descuento_bf, subtotal, descuento_cupon, total, adelanto, saldo, entrega, notas)
  values (v_cliente, v_items, v_cupon.codigo, v_regular, v_regular - v_subtotal, v_subtotal, v_desc_cupon, v_total,
          v_adelanto, v_total - v_adelanto, p_entrega, left(coalesce(p_notas, ''), 500))
  returning * into v_pedido;

  return jsonb_build_object('codigo', v_pedido.codigo, 'items', v_items, 'cupon', v_pedido.cupon,
    'regular', v_regular, 'descuento_bf', v_pedido.descuento_bf, 'subtotal', v_subtotal, 'descuento_cupon', v_desc_cupon,
    'total', v_total, 'adelanto', v_adelanto, 'saldo', v_pedido.saldo, 'entrega', p_entrega, 'notas', v_pedido.notas);
end $$;

revoke all on function crear_pedido(jsonb, jsonb, text, jsonb, text) from public;
grant execute on function crear_pedido(jsonb, jsonb, text, jsonb, text) to anon, authenticated;
grant execute on function validar_cupon(text, numeric) to anon, authenticated;
grant execute on function bf_activo() to anon, authenticated;
grant execute on function es_admin() to anon, authenticated;

-- Mantener "actualizado"
create or replace function tocar_actualizado() returns trigger language plpgsql as $$
begin new.actualizado := now(); return new; end $$;
drop trigger if exists t_pedidos_act on pedidos;
create trigger t_pedidos_act before update on pedidos for each row execute function tocar_actualizado();
drop trigger if exists t_productos_act on productos;
create trigger t_productos_act before update on productos for each row execute function tocar_actualizado();


-- ════════════ 03-resenas.sql ════════════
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


-- ════════════ 04-comprobantes.sql ════════════
-- ═══════════════════════════════════════════════════════════
--  NOCTIS · Comprobantes de pago (Yape / depósito / transferencia) y aviso por WhatsApp
-- ═══════════════════════════════════════════════════════════

-- Código de pedido con el prefijo de la marca
alter table pedidos alter column codigo set default ('NX-' || nextval('pedidos_numero'));

-- Comprobante subido por el cliente y control del aviso automático al dueño
alter table pedidos add column if not exists comprobante text;           -- ruta del archivo en Storage
alter table pedidos add column if not exists comprobante_subido timestamptz;
alter table pedidos add column if not exists aviso_enviado boolean not null default false;

-- Carpeta privada de comprobantes: solo JPG, PNG o PDF de hasta 5 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Cualquier cliente puede SUBIR su comprobante; solo los administradores pueden verlo o borrarlo
drop policy if exists "comprobantes subir" on storage.objects;
create policy "comprobantes subir" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprobantes');
drop policy if exists "comprobantes ver admin" on storage.objects;
create policy "comprobantes ver admin" on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and public.es_admin());
drop policy if exists "comprobantes borrar admin" on storage.objects;
create policy "comprobantes borrar admin" on storage.objects for delete to authenticated
  using (bucket_id = 'comprobantes' and public.es_admin());

-- El cliente asocia su comprobante a su pedido (solo una vez y dentro de las 3 horas de creado)
create or replace function adjuntar_comprobante(p_codigo text, p_ruta text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_ruta is null or split_part(p_ruta, '/', 1) <> p_codigo then return false; end if;
  update pedidos set comprobante = p_ruta, comprobante_subido = now(), actualizado = now()
   where codigo = p_codigo and comprobante is null and creado > now() - interval '3 hours';
  return found;
end $$;

-- Datos para el aviso de WhatsApp al dueño: se entregan UNA sola vez por pedido y solo si ya tiene comprobante
create or replace function datos_aviso(p_codigo text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v pedidos; c clientes;
begin
  update pedidos set aviso_enviado = true
   where codigo = p_codigo and comprobante is not null and not aviso_enviado
   returning * into v;
  if not found then return null; end if;
  select * into c from clientes where id = v.cliente_id;
  return jsonb_build_object('codigo', v.codigo, 'cliente', c.nombre, 'telefono', c.telefono,
    'items', v.items, 'adelanto', v.adelanto, 'total', v.total, 'zona', coalesce(v.entrega->>'zona', 'lima'),
    'sede', v.entrega->>'sede');
end $$;

grant execute on function adjuntar_comprobante(text, text) to anon, authenticated;
grant execute on function datos_aviso(text) to anon, authenticated;

-- Permisos de acceso a las tablas (RLS sigue decidiendo qué fila puede ver cada quien)
grant usage on schema public to anon, authenticated;
grant select on productos, ajustes to anon, authenticated;
grant select, insert on resenas to anon, authenticated;
grant all on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;


-- ════════════ 02-semilla.sql ════════════
-- Generado por herramientas/generar-semilla.mjs — no editar a mano
insert into productos (id, nombre, linea, categoria, movimiento, ref, precio, bf, stock, etiquetas, outfits, descripcion, imagen, imagenes, specs, visual, orden) values
('pro-diver-28003', 'Pro Diver Impact 28003 Azul', 'Pro Diver', 'deportivo', 'Cuarzo', '28003', 289, 25, 1, array['mas-vendido']::text[], array['casual','deportivo','aventura']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera azul, caja de 50 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-28003.webp', array['img/catalogo/pro-diver-28003.webp','img/probador/pro-diver-28003.webp']::text[], '{"Caja":"50 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Azul","Calibre":"IM-Q-168","Referencia":"28003"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"buceo","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":50}'::jsonb, 0),
('bolt-50601', 'Bolt Girdex 50601 Blanco / Acero', 'Bolt', 'deportivo', 'Cuarzo', '50601', 359, 35, 1, array['mas-vendido']::text[], array['elegante','semiformal','casual']::text[], 'El icónico cable trenzado de la línea Bolt: una escultura de acero para quien no pasa desapercibido. Esfera plateado, caja de 52 mm y resistencia al agua de 100 m.', 'img/catalogo/bolt-50601.webp', array['img/catalogo/bolt-50601.webp','img/probador/bolt-50601.webp']::text[], '{"Caja":"52 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Acero inoxidable, silicone","Esfera":"Plateado","Calibre":"IM-Q-334","Referencia":"50601"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"cable","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":52}'::jsonb, 1),
('pro-diver-23426', 'Pro Diver SCUBA Deepgrid 23426 Oro / Negro', 'Pro Diver', 'deportivo', 'Cuarzo', '23426', 395, 25, 1, array['mas-vendido']::text[], array['casual','deportivo','aventura','elegante']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera azul, caja de 50 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-23426.webp', array['img/catalogo/pro-diver-23426.webp','img/probador/pro-diver-23426.webp']::text[], '{"Caja":"50 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Acero inoxidable, silicone","Esfera":"Azul","Calibre":"IM-Q-011","Referencia":"23426"}'::jsonb, '{"caja":"oro","esfera":"#123a7a","bisel":"buceo","biselColor":"#0b0b0d","indices":"oro","correa":"silicona","correaColor":"#141414","crono":false,"tam":50}'::jsonb, 2),
('pro-diver-35129', 'Pro Diver Heritage 35129 Acero', 'Pro Diver', 'deportivo', 'Cuarzo', '35129', 279, 25, 1, array['mas-vendido']::text[], array['casual','deportivo','aventura']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera negro, caja de 43 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-35129.webp', array['img/catalogo/pro-diver-35129.webp','img/probador/pro-diver-35129.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-019","Referencia":"35129"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"buceo","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 3),
('speedway-46849', 'Speedway Multifunction 46849 Oro', 'Speedway', 'deportivo', 'Cuarzo', '46849', 289, 25, 1, array['mas-vendido']::text[], array['deportivo','casual','semiformal','elegante']::text[], 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad. Esfera negro, caja de 42 mm y resistencia al agua de 30 m.', 'img/catalogo/speedway-46849.webp', array['img/catalogo/speedway-46849.webp','img/probador/speedway-46849.webp']::text[], '{"Caja":"42 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-333","Referencia":"46849"}'::jsonb, '{"caja":"oro","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":42}'::jsonb, 4),
('racing-69710', 'Racing Nitro Gen 69710 Negro', 'Racing', 'deportivo', 'Cuarzo', '69710', 289, 20, 1, array['mas-vendido']::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 43.2 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69710.webp', array['img/catalogo/racing-69710.webp','img/probador/racing-69710.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69710"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 5),
('s1-rally-70804', 'S1 Rally Axotrack 70804 Negro', 'S1 Rally', 'deportivo', 'Cuarzo', '70804', 349, 20, 2, array['mas-vendido']::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera negro, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-70804.webp', array['img/catalogo/s1-rally-70804.webp','img/probador/s1-rally-70804.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Resin","Resistencia al agua":"30 m","Correa":"Silica gel","Esfera":"Negro","Calibre":"IM-Q-348","Referencia":"70804"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 6),
('pro-diver-47165', 'Pro Diver Shark 47165 Azul', 'Pro Diver', 'deportivo', 'Cuarzo', '47165', 279, 30, 2, array['mas-vendido']::text[], array['casual','deportivo','aventura']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera negro, caja de 43 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-47165.webp', array['img/catalogo/pro-diver-47165.webp','img/probador/pro-diver-47165.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Negro","Calibre":"IM-Q-019","Referencia":"47165"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"buceo","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 7),
('bolt-69797', 'Bolt Valkir 69797 Acero', 'Bolt', 'deportivo', 'Cuarzo', '69797', 359, 40, 1, array[]::text[], array['elegante','semiformal','casual']::text[], 'El icónico cable trenzado de la línea Bolt: una escultura de acero para quien no pasa desapercibido. Esfera plateado, caja de 52 mm y resistencia al agua de 30 m.', 'img/catalogo/bolt-69797.webp', array['img/catalogo/bolt-69797.webp']::text[], '{"Caja":"52 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Plateado","Calibre":"IM-Q-064","Referencia":"69797"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"cable","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":52}'::jsonb, 8),
('speedway-50807', 'Speedway Montecarlo 50807 Blanco', 'Speedway', 'deportivo', 'Cuarzo', '50807', 329, 30, 1, array[]::text[], array['deportivo','casual','semiformal']::text[], 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad. Esfera negro, rojo, verde, caja de 40 mm y resistencia al agua de 100 m.', 'img/catalogo/speedway-50807.webp', array['img/catalogo/speedway-50807.webp','img/probador/speedway-50807.webp']::text[], '{"Caja":"40 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"100 m","Correa":"Leather, nylon","Esfera":"Negro, Rojo, Verde","Calibre":"IM-Q-064","Referencia":"50807"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"cuero","correaColor":"#3a2416","crono":false,"tam":40}'::jsonb, 9),
('racing-70724', 'Racing 70724 Azul', 'Racing', 'deportivo', 'Cuarzo', '70724', 289, 30, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera azul, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/racing-70724.webp', array['img/catalogo/racing-70724.webp','img/probador/racing-70724.webp']::text[], '{"Caja":"40 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Silica gel","Esfera":"Azul","Calibre":"IM-Q-350","Referencia":"70724"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 10),
('s1-rally-49980', 'S1 Rally Kinesia 49980 Verde militar', 'S1 Rally', 'deportivo', 'Cuarzo', '49980', 369, 35, 2, array[]::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera verde, transparent, caja de 47 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-49980.webp', array['img/catalogo/s1-rally-49980.webp']::text[], '{"Caja":"47 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Silicona","Esfera":"Verde, transparent","Calibre":"IM-Q-304","Referencia":"49980"}'::jsonb, '{"caja":"acero","esfera":"#2f4a2a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":47}'::jsonb, 11),
('speedway-49361', 'Speedway GearShift 49361 Acero', 'Speedway', 'deportivo', 'Cuarzo', '49361', 329, 15, 1, array[]::text[], array['deportivo','casual','semiformal']::text[], 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad. Esfera negro, caja de 44 mm y resistencia al agua de 50 m.', 'img/catalogo/speedway-49361.webp', array['img/catalogo/speedway-49361.webp','img/probador/speedway-49361.webp']::text[], '{"Caja":"44 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-064","Referencia":"49361"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 12),
('racing-47548', 'Racing Triacer 47548 Acero', 'Racing', 'deportivo', 'Cuarzo', '47548', 329, 40, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera azul, caja de 44 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-47548.webp', array['img/catalogo/racing-47548.webp','img/probador/racing-47548.webp']::text[], '{"Caja":"44 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-Q-339","Referencia":"47548"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 13),
('aviator-44614', 'Aviator Skyshock 44614 Negro', 'Aviator', 'deportivo', 'Cuarzo', '44614', 295, 30, 1, array[]::text[], array['casual','deportivo','aventura','elegante']::text[], 'Inspirado en la aviación: lectura clara, carácter piloto y robustez para el día a día. Esfera rojo, oro, caja de 50 mm y resistencia al agua de 100 m.', 'img/catalogo/aviator-44614.webp', array['img/catalogo/aviator-44614.webp','img/probador/aviator-44614.webp']::text[], '{"Caja":"50 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Rojo, Oro","Calibre":"IM-Q-168","Referencia":"44614"}'::jsonb, '{"caja":"oro","esfera":"#8b1520","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"oro","correa":"silicona","correaColor":"#141414","crono":false,"tam":50}'::jsonb, 14),
('speedway-70087', 'Speedway Multifunction 70087 Plateado', 'Speedway', 'deportivo', 'Cuarzo', '70087', 289, 30, 1, array[]::text[], array['deportivo','casual','semiformal']::text[], 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad. Esfera azul, caja de 42 mm y resistencia al agua de 30 m.', 'img/catalogo/speedway-70087.webp', array['img/catalogo/speedway-70087.webp','img/probador/speedway-70087.webp']::text[], '{"Caja":"42 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-Q-315","Referencia":"70087"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":42}'::jsonb, 15),
('racing-69707', 'Racing Night Fall 69707 Azul oscuro / Gris', 'Racing', 'deportivo', 'Cuarzo', '69707', 289, 35, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 43.2 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69707.webp', array['img/catalogo/racing-69707.webp','img/probador/racing-69707.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69707"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 16),
('racing-69739', 'Racing Gaugex 69739 Azul oscuro / Gris', 'Racing', 'deportivo', 'Cuarzo', '69739', 289, 15, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 44.3 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69739.webp', array['img/catalogo/racing-69739.webp','img/probador/racing-69739.webp']::text[], '{"Caja":"44 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69739"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 17),
('racing-69775', 'Racing Corallix 69775 Azul', 'Racing', 'deportivo', 'Cuarzo', '69775', 269, 40, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera antique matte, caja de 39.5 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69775.webp', array['img/catalogo/racing-69775.webp','img/probador/racing-69775.webp']::text[], '{"Caja":"40 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Antique matte","Calibre":"IM-Q-304","Referencia":"69775"}'::jsonb, '{"caja":"acero","esfera":"#111316","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 18),
('racing-69738', 'Racing Gaugex 69738 Blanco', 'Racing', 'deportivo', 'Cuarzo', '69738', 289, 25, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 44.3 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69738.webp', array['img/catalogo/racing-69738.webp','img/probador/racing-69738.webp']::text[], '{"Caja":"44 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69738"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 19),
('racing-69736', 'Racing Gaugex 69736 Negro', 'Racing', 'deportivo', 'Cuarzo', '69736', 289, 30, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 44.3 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69736.webp', array['img/catalogo/racing-69736.webp','img/probador/racing-69736.webp']::text[], '{"Caja":"44 mm · acero con IP negro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69736"}'::jsonb, '{"caja":"negro","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 20),
('racing-69676', 'Racing Vaulthan 69676 Rojo', 'Racing', 'deportivo', 'Cuarzo', '69676', 289, 25, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 43.5 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69676.webp', array['img/catalogo/racing-69676.webp','img/probador/racing-69676.webp']::text[], '{"Caja":"44 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69676"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 21),
('racing-48709', 'Racing Cyclone 48709 Azul', 'Racing', 'deportivo', 'Cuarzo', '48709', 349, 20, 1, array[]::text[], array['deportivo','casual','aventura','elegante']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera azul, gris, caja de 48.5 mm y resistencia al agua de 30 m.', 'img/catalogo/racing-48709.webp', array['img/catalogo/racing-48709.webp','img/probador/racing-48709.webp']::text[], '{"Caja":"48 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"30 m","Correa":"Silicona","Esfera":"Azul, Gris","Calibre":"IM-Q-340","Referencia":"48709"}'::jsonb, '{"caja":"oro","esfera":"#123a7a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"oro","correa":"silicona","correaColor":"#141414","crono":false,"tam":48}'::jsonb, 22),
('pro-diver-47222', 'Pro Diver Neptune 47222 Negro', 'Pro Diver', 'deportivo', 'Cuarzo', '47222', 289, 35, 1, array[]::text[], array['casual','deportivo','aventura']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera azul, caja de 48 mm y resistencia al agua de 30 m.', 'img/catalogo/pro-diver-47222.webp', array['img/catalogo/pro-diver-47222.webp','img/probador/pro-diver-47222.webp']::text[], '{"Caja":"48 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Silicona","Esfera":"Azul","Calibre":"IM-Q-202","Referencia":"47222"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"buceo","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":48}'::jsonb, 23),
('pro-diver-30112', 'Pro Diver Impact 30112 Negro', 'Pro Diver', 'deportivo', 'Cuarzo', '30112', 289, 15, 1, array[]::text[], array['casual','deportivo','aventura']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera gris, caja de 50 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-30112.webp', array['img/catalogo/pro-diver-30112.webp','img/probador/pro-diver-30112.webp']::text[], '{"Caja":"50 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Gris","Calibre":"IM-Q-168","Referencia":"30112"}'::jsonb, '{"caja":"acero","esfera":"#3a3d42","bisel":"buceo","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":50}'::jsonb, 24),
('s1-rally-70843', 'S1 Rally Gaugetrack 70843 Plateado', 'S1 Rally', 'deportivo', 'Cuarzo', '70843', 349, 40, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera negro, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-70843.webp', array['img/catalogo/s1-rally-70843.webp','img/probador/s1-rally-70843.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-348","Referencia":"70843"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 25),
('racing-69667', 'Racing Vaulthan 69667 Negro', 'Racing', 'deportivo', 'Cuarzo', '69667', 289, 25, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 43.5 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69667.webp', array['img/catalogo/racing-69667.webp','img/probador/racing-69667.webp']::text[], '{"Caja":"44 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69667"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 26),
('racing-69658', 'Racing Vaulthan 69658 Negro', 'Racing', 'deportivo', 'Cuarzo', '69658', 289, 30, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Diseño de competición con colores de pista: deportivo, liviano y con actitud. Esfera plateado, caja de 43.5 mm y resistencia al agua de 50 m.', 'img/catalogo/racing-69658.webp', array['img/catalogo/racing-69658.webp','img/probador/racing-69658.webp']::text[], '{"Caja":"44 mm · acero con IP negro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Silicona","Esfera":"Plateado","Calibre":"IM-Q-304","Referencia":"69658"}'::jsonb, '{"caja":"negro","esfera":"#d9dde2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":44}'::jsonb, 27),
('s1-rally-70826', 'S1 Rally Triviere 70826 Verde', 'S1 Rally', 'deportivo', 'Cuarzo', '70826', 349, 35, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera verde, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-70826.webp', array['img/catalogo/s1-rally-70826.webp','img/probador/s1-rally-70826.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Resin","Resistencia al agua":"30 m","Correa":"Silica gel","Esfera":"Verde","Calibre":"IM-Q-348","Referencia":"70826"}'::jsonb, '{"caja":"acero","esfera":"#2f4a2a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 28),
('s1-rally-70827', 'S1 Rally Triviere 70827 Blanco', 'S1 Rally', 'deportivo', 'Cuarzo', '70827', 349, 40, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera blanco, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-70827.webp', array['img/catalogo/s1-rally-70827.webp','img/probador/s1-rally-70827.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Resin","Resistencia al agua":"30 m","Correa":"Silica gel","Esfera":"Blanco","Calibre":"IM-Q-348","Referencia":"70827"}'::jsonb, '{"caja":"acero","esfera":"#eeeae2","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 29),
('s1-rally-70822', 'S1 Rally Triviere 70822 Negro', 'S1 Rally', 'deportivo', 'Cuarzo', '70822', 349, 25, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera negro, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-70822.webp', array['img/catalogo/s1-rally-70822.webp','img/probador/s1-rally-70822.webp']::text[], '{"Caja":"43 mm · acero con IP negro","Movimiento":"Cuarzo japonés","Cristal":"Resin","Resistencia al agua":"30 m","Correa":"Silica gel","Esfera":"Negro","Calibre":"IM-Q-348","Referencia":"70822"}'::jsonb, '{"caja":"negro","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 30),
('speedway-50987', 'Speedway Dominus 50987 Acero', 'Speedway', 'deportivo', 'Cuarzo', '50987', 289, 20, 1, array[]::text[], array['deportivo','casual','semiformal']::text[], 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad. Esfera gradient, verde, dark verde, caja de 42 mm y resistencia al agua de 30 m.', 'img/catalogo/speedway-50987.webp', array['img/catalogo/speedway-50987.webp','img/probador/speedway-50987.webp']::text[], '{"Caja":"42 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Gradient, Verde, dark Verde","Calibre":"IM-Q-202","Referencia":"50987"}'::jsonb, '{"caja":"acero","esfera":"#2f4a2a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":42}'::jsonb, 31),
('s1-rally-69982', 'S1 Rally 69982 Negro', 'S1 Rally', 'deportivo', 'Cuarzo', '69982', 349, 35, 1, array[]::text[], array['deportivo','casual','aventura']::text[], 'Espíritu de rally: caja escultórica, actitud deportiva y diseño que se roba las miradas. Esfera negro, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/s1-rally-69982.webp', array['img/catalogo/s1-rally-69982.webp','img/probador/s1-rally-69982.webp']::text[], '{"Caja":"43 mm · acero con IP negro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-308","Referencia":"69982"}'::jsonb, '{"caja":"negro","esfera":"#0d0d10","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 32),
('pro-diver-10664', 'Pro Diver 10664 Acero', 'Pro Diver', 'deportivo', 'Cuarzo', '10664', 269, 15, 1, array[]::text[], array['casual','deportivo','aventura']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera azul, caja de 37.5 mm y resistencia al agua de 200 m.', 'img/catalogo/pro-diver-10664.webp', array['img/catalogo/pro-diver-10664.webp','img/probador/pro-diver-10664.webp']::text[], '{"Caja":"38 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"200 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-Q-354","Referencia":"10664"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"buceo","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":38}'::jsonb, 33),
('aviator-48856', 'Aviator Nomad 48856 Negro', 'Aviator', 'deportivo', 'Cuarzo', '48856', 295, 40, 1, array[]::text[], array['casual','deportivo','aventura']::text[], 'Inspirado en la aviación: lectura clara, carácter piloto y robustez para el día a día. Esfera light azul, caja de 45 mm y resistencia al agua de 100 m.', 'img/catalogo/aviator-48856.webp', array['img/catalogo/aviator-48856.webp','img/probador/aviator-48856.webp']::text[], '{"Caja":"45 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Light Azul","Calibre":"IM-Q-339","Referencia":"48856"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":45}'::jsonb, 34),
('aviator-49077', 'Aviator Nomad 49077 Negro', 'Aviator', 'deportivo', 'Cuarzo', '49077', 295, 25, 1, array[]::text[], array['casual','deportivo','aventura','elegante']::text[], 'Inspirado en la aviación: lectura clara, carácter piloto y robustez para el día a día. Esfera verde, caja de 45 mm y resistencia al agua de 100 m.', 'img/catalogo/aviator-49077.webp', array['img/catalogo/aviator-49077.webp','img/probador/aviator-49077.webp']::text[], '{"Caja":"45 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Verde","Calibre":"IM-Q-339","Referencia":"49077"}'::jsonb, '{"caja":"oro","esfera":"#2f4a2a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"oro","correa":"silicona","correaColor":"#141414","crono":false,"tam":45}'::jsonb, 35),
('pro-diver-47168', 'Pro Diver Shark 47168 Negro', 'Pro Diver', 'deportivo', 'Cuarzo', '47168', 289, 30, 1, array[]::text[], array['casual','deportivo','aventura','elegante']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera negro, caja de 43 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-47168.webp', array['img/catalogo/pro-diver-47168.webp','img/probador/pro-diver-47168.webp']::text[], '{"Caja":"43 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Negro","Calibre":"IM-Q-019","Referencia":"47168"}'::jsonb, '{"caja":"oro","esfera":"#0d0d10","bisel":"buceo","biselColor":"#0b0b0d","indices":"oro","correa":"silicona","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 36),
('speedway-48913', 'Speedway Multifunction 48913 Acero', 'Speedway', 'deportivo', 'Cuarzo', '48913', 289, 25, 2, array[]::text[], array['deportivo','casual','semiformal']::text[], 'Inspirado en las pistas: taquímetro, subesferas y espíritu de alta velocidad. Esfera light azul, caja de 42 mm y resistencia al agua de 30 m.', 'img/catalogo/speedway-48913.webp', array['img/catalogo/speedway-48913.webp','img/probador/speedway-48913.webp']::text[], '{"Caja":"42 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Light Azul","Calibre":"IM-Q-333","Referencia":"48913"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"taquimetro","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":42}'::jsonb, 37),
('pro-diver-47171', 'Pro Diver Shark 47171 Gris', 'Pro Diver', 'deportivo', 'Cuarzo', '47171', 289, 30, 1, array[]::text[], array['casual','deportivo','aventura','elegante']::text[], 'El buceador que hizo legendaria a Invicta: bisel giratorio, lectura nítida y presencia absoluta en la muñeca. Esfera charcoal, caja de 43 mm y resistencia al agua de 100 m.', 'img/catalogo/pro-diver-47171.webp', array['img/catalogo/pro-diver-47171.webp','img/probador/pro-diver-47171.webp']::text[], '{"Caja":"43 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Charcoal","Calibre":"IM-Q-019","Referencia":"47171"}'::jsonb, '{"caja":"oro","esfera":"#111316","bisel":"buceo","biselColor":"#0b0b0d","indices":"oro","correa":"silicona","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 38),
('specialty-70772', 'Specialty Orbeon 70772 Bicolor', 'Specialty', 'formal', 'Automático', '70772', 449, 30, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera azul, caja de 41.3 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-70772.webp', array['img/catalogo/specialty-70772.webp','img/probador/specialty-70772.webp']::text[], '{"Caja":"41 mm · acero inoxidable","Movimiento":"Automático (sin pila)","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-A-177","Referencia":"70772"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":41}'::jsonb, 39),
('objet-d-art-69452', 'Objet D Art Excelsior 69452 Plateado', 'Objet D Art', 'formal', 'Automático', '69452', 449, 20, 1, array[]::text[], array['elegante','formal','semiformal']::text[], 'Esfera esqueleto que deja ver el corazón mecánico: una pieza de arte en tu muñeca. Esfera negro, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/objet-d-art-69452.webp', array['img/catalogo/objet-d-art-69452.webp','img/probador/objet-d-art-69452.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Automático (sin pila)","Cristal":"Not Applicable","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-A-120","Referencia":"69452"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 40),
('objet-d-art-49500', 'Objet D Art Excelsior 49500 Plateado', 'Objet D Art', 'formal', 'Automático', '49500', 449, 15, 1, array[]::text[], array['elegante','formal','semiformal']::text[], 'Esfera esqueleto que deja ver el corazón mecánico: una pieza de arte en tu muñeca. Esfera negro, caja de 43 mm y resistencia al agua de 30 m.', 'img/catalogo/objet-d-art-49500.webp', array['img/catalogo/objet-d-art-49500.webp','img/probador/objet-d-art-49500.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Automático (sin pila)","Cristal":"Not Applicable","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-A-120","Referencia":"49500"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 41),
('specialty-70919', 'Specialty Sferix 70919 Oro', 'Specialty', 'formal', 'Cuarzo', '70919', 269, 25, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera plateado, caja de 41 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-70919.webp', array['img/catalogo/specialty-70919.webp','img/probador/specialty-70919.webp']::text[], '{"Caja":"41 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Plateado","Calibre":"IM-Q-348","Referencia":"70919"}'::jsonb, '{"caja":"acero","esfera":"#d9dde2","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":41}'::jsonb, 42),
('specialty-70923', 'Specialty Sferix 70923 Oro', 'Specialty', 'formal', 'Cuarzo', '70923', 269, 20, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera azul, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-70923.webp', array['img/catalogo/specialty-70923.webp','img/probador/specialty-70923.webp']::text[], '{"Caja":"40 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-Q-348","Referencia":"70923"}'::jsonb, '{"caja":"oro","esfera":"#123a7a","bisel":"liso","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 43),
('specialty-43934', 'Specialty Horafonte 43934 Acero', 'Specialty', 'formal', 'Cuarzo', '43934', 269, 30, 2, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera negro, caja de 40 mm y resistencia al agua de 50 m.', 'img/catalogo/specialty-43934.webp', array['img/catalogo/specialty-43934.webp','img/probador/specialty-43934.webp']::text[], '{"Caja":"40 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-341","Referencia":"43934"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 44),
('specialty-49673', 'Specialty 49673 Acero', 'Specialty', 'formal', 'Cuarzo', '49673', 289, 25, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera azul, caja de 43 mm y resistencia al agua de 50 m.', 'img/catalogo/specialty-49673.webp', array['img/catalogo/specialty-49673.webp','img/probador/specialty-49673.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-Q-226","Referencia":"49673"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 45),
('specialty-47478', 'Specialty Oxford 47478 Acero', 'Specialty', 'formal', 'Cuarzo', '47478', 289, 30, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera negro, caja de 43 mm y resistencia al agua de 50 m.', 'img/catalogo/specialty-47478.webp', array['img/catalogo/specialty-47478.webp','img/probador/specialty-47478.webp']::text[], '{"Caja":"43 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-065","Referencia":"47478"}'::jsonb, '{"caja":"acero","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":43}'::jsonb, 46),
('specialty-70895', 'Specialty Tarmik 70895 Plateado', 'Specialty', 'formal', 'Cuarzo', '70895', 249, 15, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera azul, caja de 46 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-70895.webp', array['img/catalogo/specialty-70895.webp','img/probador/specialty-70895.webp']::text[], '{"Caja":"46 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Azul","Calibre":"IM-Q-351","Referencia":"70895"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":46}'::jsonb, 47),
('angel-50111', 'Angel Ephemera 50111 Oro rosa', 'Angel', 'formal', 'Cuarzo', '50111', 269, 30, 1, array[]::text[], array['elegante','semiformal','casual']::text[], 'Brillo y delicadeza en tono joya: elegante, versátil y perfecto para regalar. Esfera oro rosa, caja de 38 mm y resistencia al agua de 50 m. Modelo unisex de 38 mm.', 'img/catalogo/angel-50111.webp', array['img/catalogo/angel-50111.webp','img/probador/angel-50111.webp']::text[], '{"Caja":"38 mm · acero con baño oro rosa","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Oro rosa","Calibre":"IM-Q-333","Referencia":"50111"}'::jsonb, '{"caja":"rosa","esfera":"#d9c48f","bisel":"liso","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":38}'::jsonb, 48),
('angel-50109', 'Angel Ephemera 50109 Oro', 'Angel', 'formal', 'Cuarzo', '50109', 269, 25, 1, array[]::text[], array['elegante','semiformal','casual']::text[], 'Brillo y delicadeza en tono joya: elegante, versátil y perfecto para regalar. Esfera oro, caja de 38 mm y resistencia al agua de 50 m. Modelo unisex de 38 mm.', 'img/catalogo/angel-50109.webp', array['img/catalogo/angel-50109.webp','img/probador/angel-50109.webp']::text[], '{"Caja":"38 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Mineral","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Oro","Calibre":"IM-Q-333","Referencia":"50109"}'::jsonb, '{"caja":"oro","esfera":"#d9c48f","bisel":"liso","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":38}'::jsonb, 49),
('specialty-69722', 'Specialty Velario 69722 Oro', 'Specialty', 'formal', 'Cuarzo', '69722', 269, 30, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera verde, caja de 40 mm y resistencia al agua de 50 m.', 'img/catalogo/specialty-69722.webp', array['img/catalogo/specialty-69722.webp','img/probador/specialty-69722.webp']::text[], '{"Caja":"40 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"50 m","Correa":"Acero inoxidable","Esfera":"Verde","Calibre":"IM-Q-289","Referencia":"69722"}'::jsonb, '{"caja":"oro","esfera":"#2f4a2a","bisel":"liso","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 50),
('specialty-70053', 'Specialty I by Invicta 70053 Negro', 'Specialty', 'formal', 'Cuarzo', '70053', 269, 25, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera negro, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-70053.webp', array['img/catalogo/specialty-70053.webp','img/probador/specialty-70053.webp']::text[], '{"Caja":"40 mm · acero con IP negro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-313","Referencia":"70053"}'::jsonb, '{"caja":"negro","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 51),
('specialty-70890', 'Specialty Tarmik 70890 Negro', 'Specialty', 'formal', 'Cuarzo', '70890', 249, 30, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera negro, caja de 46 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-70890.webp', array['img/catalogo/specialty-70890.webp','img/probador/specialty-70890.webp']::text[], '{"Caja":"46 mm · acero con IP negro","Movimiento":"Cuarzo japonés","Cristal":"Glass","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-351","Referencia":"70890"}'::jsonb, '{"caja":"negro","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":46}'::jsonb, 52),
('specialty-69013', 'Specialty I by Invicta 69013 Acero', 'Specialty', 'formal', 'Cuarzo', '69013', 269, 20, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera blanco, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-69013.webp', array['img/catalogo/specialty-69013.webp','img/probador/specialty-69013.webp']::text[], '{"Caja":"40 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Blanco","Calibre":"IM-Q-289","Referencia":"69013"}'::jsonb, '{"caja":"acero","esfera":"#eeeae2","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 53),
('specialty-69004', 'Specialty I by Invicta 69004 Oro', 'Specialty', 'formal', 'Cuarzo', '69004', 269, 35, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera verde, oro, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-69004.webp', array['img/catalogo/specialty-69004.webp','img/probador/specialty-69004.webp']::text[], '{"Caja":"40 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Verde, Oro","Calibre":"IM-Q-289","Referencia":"69004"}'::jsonb, '{"caja":"oro","esfera":"#2f4a2a","bisel":"liso","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 54),
('specialty-69864', 'Specialty I by Invicta 69864 Oro / Acero', 'Specialty', 'formal', 'Cuarzo', '69864', 269, 15, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera negro, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-69864.webp', array['img/catalogo/specialty-69864.webp','img/probador/specialty-69864.webp']::text[], '{"Caja":"40 mm · acero con baño de oro","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Negro","Calibre":"IM-Q-313","Referencia":"69864"}'::jsonb, '{"caja":"oro","esfera":"#0d0d10","bisel":"liso","biselColor":"#0b0b0d","indices":"oro","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 55),
('specialty-12847', 'Specialty Compass 12847 Azul', 'Specialty', 'formal', 'Cuarzo', '12847', 289, 40, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera azul, blanco, caja de 45 mm y resistencia al agua de 100 m.', 'img/catalogo/specialty-12847.webp', array['img/catalogo/specialty-12847.webp','img/probador/specialty-12847.webp']::text[], '{"Caja":"45 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"100 m","Correa":"Silicona","Esfera":"Azul, Blanco","Calibre":"IM-Q-202","Referencia":"12847"}'::jsonb, '{"caja":"acero","esfera":"#123a7a","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"silicona","correaColor":"#141414","crono":false,"tam":45}'::jsonb, 56),
('specialty-69016', 'Specialty I by Invicta 69016 Acero', 'Specialty', 'formal', 'Cuarzo', '69016', 269, 25, 1, array[]::text[], array['formal','elegante','semiformal']::text[], 'Elegancia clásica para el traje y las grandes ocasiones, sin perder carácter. Esfera verde, caja de 40 mm y resistencia al agua de 30 m.', 'img/catalogo/specialty-69016.webp', array['img/catalogo/specialty-69016.webp','img/probador/specialty-69016.webp']::text[], '{"Caja":"40 mm · acero inoxidable","Movimiento":"Cuarzo japonés","Cristal":"Flame Fusion","Resistencia al agua":"30 m","Correa":"Acero inoxidable","Esfera":"Verde","Calibre":"IM-Q-289","Referencia":"69016"}'::jsonb, '{"caja":"acero","esfera":"#2f4a2a","bisel":"liso","biselColor":"#0b0b0d","indices":"acero","correa":"brazalete","correaColor":"#141414","crono":false,"tam":40}'::jsonb, 57),
('estuche-dc8rt-skcblk', 'Estuche Dive Impact 8 relojes · Racing Team', 'Accesorio', 'accesorio', '', 'DC8RT-SKCBLK', 299, 0, 1, array[]::text[], array[]::text[], 'Maletín rígido Invicta Racing Team para 8 relojes: resistente a golpes y agua, con asa y cierres de seguridad. Ideal para coleccionistas y viajes.', 'img/accesorios/estuche-dc8rt-skcblk.webp', array[]::text[], '{}'::jsonb, '{}'::jsonb, 58),
('estuche-dc8blk', 'Estuche Dive Impact 8 relojes · Negro', 'Accesorio', 'accesorio', '', 'DC8BLK', 259, 0, 1, array[]::text[], array[]::text[], 'El clásico maletín Invicta negro para 8 relojes, con interior acolchado y espuma protectora. Guarda tu colección con estilo.', 'img/accesorios/estuche-dc8blk.webp', array[]::text[], '{}'::jsonb, '{}'::jsonb, 59),
('winder-ipm546', 'Winder 1 reloj · Negro', 'Accesorio', 'accesorio', '', 'IPM546', 169, 0, 1, array[]::text[], array[]::text[], 'Rotor que mantiene en marcha tu reloj automático cuando no lo usas: siempre a la hora y listo para salir.', 'img/accesorios/winder-ipm546.webp', array[]::text[], '{}'::jsonb, '{}'::jsonb, 60)
on conflict (id) do update set nombre = excluded.nombre, linea = excluded.linea, categoria = excluded.categoria,
  movimiento = excluded.movimiento, ref = excluded.ref, precio = excluded.precio, bf = excluded.bf, stock = excluded.stock, etiquetas = excluded.etiquetas,
  outfits = excluded.outfits, descripcion = excluded.descripcion, imagen = excluded.imagen, imagenes = excluded.imagenes,
  specs = excluded.specs, visual = excluded.visual, orden = excluded.orden;

insert into cupones (codigo, porcentaje, minimo, descripcion) values
('BIENVENIDA10', 10, 0, '10% extra en tu primera compra'),
('TIEMPO15', 15, 600, '15% extra desde S/ 600'),
('LUJO20', 20, 1000, '20% extra desde S/ 1,000')
on conflict (codigo) do nothing;
