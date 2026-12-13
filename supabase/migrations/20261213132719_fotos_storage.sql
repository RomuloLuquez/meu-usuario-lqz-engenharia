-- Fotos de verdade (Fase 4b). Bucket privado "fotos" e as regras do quadro "Quem pode o quê":
--   ver: quem vê a linha em public.fotos (o Cliente, só as liberadas a ele);
--   enviar: Admin mestre, Gerente e Usuário com o módulo Diário, na obra que veem; nasce escondida do cliente;
--   editar legenda: os mesmos; liberar ou esconder para o cliente: só Admin mestre e Gerente;
--   apagar: só Admin mestre e Gerente.
-- Caminho do arquivo: <obra_id>/<AAAA-MM>/<id>.jpg (a pasta começa pela obra).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- A obra dona de um caminho do bucket (a primeira pasta). Caminho torto devolve null.
create or replace function privado.obra_da_pasta(p_caminho text)
returns uuid language sql immutable set search_path = '' as $$
  select case when split_part(p_caminho, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_caminho, '/', 1)::uuid end
$$;
grant execute on function privado.obra_da_pasta(text) to authenticated;

-- Quem envia foto nesta obra (mesma regra para a linha e para o arquivo).
create or replace function privado.envio_foto(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.tenho_modulo('diario', true)
    and privado.meu_papel() in ('admin_master', 'gerente', 'usuario'), false)
$$;
revoke all on function privado.envio_foto(uuid) from public;
grant execute on function privado.envio_foto(uuid) to authenticated;

-- Linha da foto -------------------------------------------------------------
create policy "fotos: criar" on public.fotos for insert to authenticated
  with check ((select privado.envio_foto(obra_id)) and created_by = (select auth.uid())
    and visivel_cliente = false and privado.obra_da_pasta(caminho) = obra_id);

create policy "fotos: editar" on public.fotos for update to authenticated
  using ((select privado.envio_foto(obra_id)))
  with check ((select privado.envio_foto(obra_id)));

create policy "fotos: apagar" on public.fotos for delete to authenticated
  using ((select privado.vejo_obra(obra_id)) and (select privado.meu_papel()) in ('admin_master', 'gerente'));

-- O Usuário edita a legenda, mas liberar ao cliente é da gestão; e ninguém muda obra, diário,
-- caminho ou autor de uma foto já enviada (mudar a obra a faria aparecer em outra obra).
create or replace function privado.travar_foto()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.obra_id is distinct from old.obra_id or new.diario_id is distinct from old.diario_id
     or new.caminho is distinct from old.caminho or new.created_by is distinct from old.created_by then
    raise exception 'A foto não muda de obra, de diário nem de arquivo.' using errcode = '42501';
  end if;
  if new.visivel_cliente is distinct from old.visivel_cliente
     and coalesce(privado.meu_papel(), '') not in ('admin_master', 'gerente') then
    raise exception 'Só o Admin mestre e o Gerente liberam foto para o cliente.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger fotos_travar before update on public.fotos for each row execute function privado.travar_foto();

-- Arquivo no bucket -----------------------------------------------------------
-- Ler: quem enxerga a linha da foto (a RLS de public.fotos vale dentro da consulta).
create policy "fotos (arquivo): ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and exists (select 1 from public.fotos f where f.caminho = name));

create policy "fotos (arquivo): enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select privado.envio_foto(privado.obra_da_pasta(name))));

-- Apagar: a gestão; ou quem enviou, enquanto a foto ainda não tem linha (envio que falhou no meio).
create policy "fotos (arquivo): apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (
    ((select privado.vejo_obra(privado.obra_da_pasta(name))) and (select privado.meu_papel()) in ('admin_master', 'gerente'))
    or (owner_id = (select auth.uid())::text and not exists (select 1 from public.fotos f where f.caminho = name))));
