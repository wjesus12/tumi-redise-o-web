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
