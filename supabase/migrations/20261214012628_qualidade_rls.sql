-- Qualidade: pendências, modelos e vistorias de FVS, não conformidades, Gemba e as fotos (Fase 4).
-- Regras do quadro "Quem pode o quê" (módulo Qualidade, ligado por padrão para o Usuário):
--   ver, criar, mover, anotar, resolver (com foto), responder e finalizar vistoria, abrir, encaminhar e
--   marcar NC corrigida: Admin mestre, Gerente e Usuário com o módulo, na obra que veem.
--   apagar pendência, observação do Gemba, modelo (só sem vistoria) e vistoria (só em andamento);
--   aprovar (fechar) e reprovar NC: só a gestão. NC nunca se apaga; vistoria concluída não muda. Cliente: nada.
-- Fotos: bucket privado "qualidade", caminho <obra_id>/<id>.jpg; vê e envia quem vê a Qualidade da obra.
-- Números e códigos (pendência nº, FVS-01, NC-001) e a linha do tempo da NC são do banco.

create or replace function privado.tenho_qualidade()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.meu_papel() in ('admin_master', 'gerente', 'usuario') and privado.tenho_modulo('qualidade', true), false)
$$;
create or replace function privado.vejo_qualidade(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.vejo_obra(p_obra) and privado.tenho_qualidade(), false)
$$;
create or replace function privado.meu_nome()
returns text language sql stable security definer set search_path = '' as $$
  select nome from public.profiles where id = auth.uid()
$$;
-- 'AAAA-MM-DDTHH:MM' na hora de Brasília (o mesmo formato de momentoLocal, em src/lib/formato.js).
create or replace function privado.agora_br()
returns text language sql stable set search_path = '' as $$
  select to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI')
$$;
-- Foto guardada: vazia ou um arquivo da pasta da própria obra.
create or replace function privado.foto_da_obra(p_caminho text, p_obra uuid)
returns boolean language sql immutable set search_path = '' as $$
  select p_caminho is null or (p_caminho like p_obra::text || '/%' and p_caminho !~ '\.\.')
$$;
revoke all on function privado.tenho_qualidade(), privado.vejo_qualidade(uuid), privado.meu_nome(),
  privado.agora_br(), privado.foto_da_obra(text, uuid) from public;
-- meu_nome e agora_br: mover_nc (security invoker) os chama para escrever a linha do tempo.
grant execute on function privado.tenho_qualidade(), privado.vejo_qualidade(uuid), privado.foto_da_obra(text, uuid),
  privado.meu_nome(), privado.agora_br() to authenticated;

alter table public.pendencias alter column data_vistoria set default privado.hoje();
alter table public.fvs_vistorias alter column data set default privado.hoje();
alter table public.nao_conformidades alter column data_abertura set default privado.hoje();
alter table public.gemba_observacoes alter column data set default privado.hoje();

-- Pendências -----------------------------------------------------------------------------------------
create policy "pendencias: ver" on public.pendencias for select to authenticated
  using ((select privado.vejo_qualidade(obra_id)));
create policy "pendencias: criar" on public.pendencias for insert to authenticated
  with check ((select privado.vejo_qualidade(obra_id)) and created_by = (select auth.uid()));
create policy "pendencias: mover e anotar" on public.pendencias for update to authenticated
  using ((select privado.vejo_qualidade(obra_id))) with check ((select privado.vejo_qualidade(obra_id)));
create policy "pendencias: apagar" on public.pendencias for delete to authenticated
  using ((select privado.vejo_qualidade(obra_id)) and (select privado.sou_gestao()));

create or replace function privado.travar_pendencia()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('pendencia:' || new.obra_id));
    new.numero := coalesce((select max(numero) from public.pendencias where obra_id = new.obra_id), 0) + 1;
    new.situacao := 'Pendente';
    new.vistoriado_por_id := auth.uid();
    new.foto_evidencia_url := null;
    new.data_resolucao := null;
    if new.data_vistoria > privado.hoje() then
      raise exception 'A data da vistoria não pode ser no futuro.' using errcode = '23514';
    end if;
    if not privado.foto_da_obra(new.foto_url, new.obra_id) then
      raise exception 'A foto precisa ser desta obra.' using errcode = '23514';
    end if;
    return new;
  end if;
  if (new.obra_id, new.numero, new.created_by, new.vistoriado_por_id, new.descricao, new.local, new.pavimento,
      new.empresa_id, new.prazo, new.responsavel, new.data_vistoria, new.foto_url)
     is distinct from (old.obra_id, old.numero, old.created_by, old.vistoriado_por_id, old.descricao, old.local, old.pavimento,
      old.empresa_id, old.prazo, old.responsavel, old.data_vistoria, old.foto_url) then
    raise exception 'A pendência não se edita: ela anda pelos passos e recebe observações.' using errcode = '42501';
  end if;
  -- Observação só entra em cima: o histórico antigo fica igual, no fim.
  if new.observacoes is distinct from old.observacoes
     and (new.observacoes is null or right(new.observacoes, length(old.observacoes)) <> old.observacoes) then
    raise exception 'As observações só recebem nota nova; as antigas não mudam.' using errcode = '23514';
  end if;
  if new.situacao is not distinct from old.situacao then
    if (new.foto_evidencia_url, new.data_resolucao) is distinct from (old.foto_evidencia_url, old.data_resolucao) then
      raise exception 'A foto da correção entra ao resolver.' using errcode = '23514';
    end if;
    return new;
  end if;
  if not ((old.situacao = 'Pendente' and new.situacao = 'Em andamento') or (old.situacao = 'Em andamento' and new.situacao = 'Resolvido')) then
    raise exception 'A pendência anda um passo de cada vez: Pendente → Em andamento → Resolvido.' using errcode = '23514';
  end if;
  if new.situacao = 'Resolvido' then
    if new.foto_evidencia_url is null then
      raise exception 'Tire a foto da correção para resolver.' using errcode = '23514';
    end if;
    if not privado.foto_da_obra(new.foto_evidencia_url, new.obra_id) then
      raise exception 'A foto precisa ser desta obra.' using errcode = '23514';
    end if;
    new.data_resolucao := privado.hoje();
  elsif new.foto_evidencia_url is not null then
    raise exception 'A foto da correção entra ao resolver.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger pendencias_travar before insert or update on public.pendencias
  for each row execute function privado.travar_pendencia();

-- Nota nova, com data e hora de Brasília, em cima do histórico (sem perder nota de quem anotou junto).
create or replace function public.anotar_pendencia(p_pendencia uuid, p_texto text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce(trim(p_texto), '') = '' then
    raise exception 'Escreva a observação.' using errcode = '23514';
  end if;
  update public.pendencias
    set observacoes = '[' || to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') || '] '
      || regexp_replace(trim(p_texto), '\s*\n\s*', ' ', 'g')
      || case when trim(observacoes) <> '' then E'\n' || observacoes else '' end
    where id = p_pendencia;
  if not found then
    raise exception 'Pendência não encontrada nesta obra.' using errcode = '42501';
  end if;
end $$;

-- Modelos de FVS (cadastro compartilhado) ------------------------------------------------------------
create policy "fvs modelos: ver" on public.fvs_modelos for select to authenticated
  using ((select privado.tenho_qualidade()));
create policy "fvs modelos: criar" on public.fvs_modelos for insert to authenticated
  with check ((select privado.tenho_qualidade()) and created_by = (select auth.uid()));
create policy "fvs modelos: editar" on public.fvs_modelos for update to authenticated
  using ((select privado.tenho_qualidade())) with check ((select privado.tenho_qualidade()));
create policy "fvs modelos: apagar" on public.fvs_modelos for delete to authenticated
  using ((select privado.tenho_qualidade()) and (select privado.sou_gestao()));

create or replace function privado.travar_modelo_fvs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.fvs_vistorias where modelo_id = old.id) then
      raise exception 'Este modelo já foi usado em vistoria e não pode ser apagado.' using errcode = '23514';
    end if;
    return old;
  end if;
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('fvs_modelo'));
    new.codigo := 'FVS-' || lpad((coalesce((select max(nullif(regexp_replace(codigo, '\D', '', 'g'), '')::int)
      from public.fvs_modelos), 0) + 1)::text, 2, '0');
    new.versao := 1;
    return new;
  end if;
  if (new.codigo, new.created_by) is distinct from (old.codigo, old.created_by) then
    raise exception 'O modelo não muda de código nem de autor.' using errcode = '42501';
  end if;
  -- Editar o checklist cria versão nova; as vistorias já feitas guardam a versão que usaram.
  new.versao := case when (new.nome, new.categoria, new.grupos) is distinct from (old.nome, old.categoria, old.grupos)
    then old.versao + 1 else old.versao end;
  return new;
end $$;
create trigger fvs_modelos_travar before insert or update or delete on public.fvs_modelos
  for each row execute function privado.travar_modelo_fvs();

-- Vistorias de FVS -------------------------------------------------------------------------------------
create policy "fvs vistorias: ver" on public.fvs_vistorias for select to authenticated
  using ((select privado.vejo_qualidade(obra_id)));
create policy "fvs vistorias: criar" on public.fvs_vistorias for insert to authenticated
  with check ((select privado.vejo_qualidade(obra_id)) and created_by = (select auth.uid()));
create policy "fvs vistorias: responder" on public.fvs_vistorias for update to authenticated
  using ((select privado.vejo_qualidade(obra_id))) with check ((select privado.vejo_qualidade(obra_id)));
create policy "fvs vistorias: apagar" on public.fvs_vistorias for delete to authenticated
  using ((select privado.vejo_qualidade(obra_id)) and (select privado.sou_gestao()));

-- Os ids dos itens de uma lista de grupos ([{ nome, itens: [{ id, titulo }] }]).
create or replace function privado.itens_da_fvs(p_grupos jsonb)
returns setof jsonb language sql immutable set search_path = '' as $$
  select i from jsonb_array_elements(coalesce(p_grupos, '[]')) g, jsonb_array_elements(coalesce(g -> 'itens', '[]')) i
$$;
revoke all on function privado.itens_da_fvs(jsonb) from public;

create or replace function privado.travar_vistoria_fvs()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m public.fvs_modelos;
  chave text;
  valor text;
begin
  if tg_op = 'DELETE' then
    if old.situacao = 'Concluída' then
      raise exception 'Vistoria concluída não se apaga.' using errcode = '23514';
    end if;
    if exists (select 1 from public.nao_conformidades where vistoria_id = old.id) then
      raise exception 'Esta vistoria tem não conformidade aberta e não pode ser apagada.' using errcode = '23514';
    end if;
    return old;
  end if;
  if tg_op = 'INSERT' then
    -- A vistoria leva uma cópia do checklist do modelo, na versão de agora.
    select * into m from public.fvs_modelos where id = new.modelo_id;
    if m.id is null then
      raise exception 'Modelo de FVS não encontrado.' using errcode = '23503';
    end if;
    new.modelo_codigo := m.codigo;
    new.modelo_nome := m.nome;
    new.modelo_versao := m.versao;
    new.grupos := m.grupos;
    new.respostas := '{}';
    new.situacao := 'Em andamento';
    new.data_conclusao := null;
    new.inspetor_id := auth.uid();
    if new.data > privado.hoje() then
      raise exception 'A data da vistoria não pode ser no futuro.' using errcode = '23514';
    end if;
    return new;
  end if;
  if old.situacao = 'Concluída' then
    raise exception 'Vistoria concluída: não muda mais.' using errcode = '23514';
  end if;
  if (new.obra_id, new.modelo_id, new.modelo_codigo, new.modelo_nome, new.modelo_versao, new.grupos, new.ambiente,
      new.data, new.inspetor_id, new.created_by)
     is distinct from (old.obra_id, old.modelo_id, old.modelo_codigo, old.modelo_nome, old.modelo_versao, old.grupos, old.ambiente,
      old.data, old.inspetor_id, old.created_by) then
    raise exception 'A vistoria não se edita: só recebe as respostas.' using errcode = '42501';
  end if;
  -- Respostas: só itens da vistoria, OK ou N.A.; NC só com a não conformidade aberta; item com NC não muda.
  for chave, valor in select key, value #>> '{}' from jsonb_each(old.respostas) loop
    if valor = 'NC' and (new.respostas ->> chave) is distinct from 'NC' then
      raise exception 'Este item tem não conformidade. Trate pela lista de não conformidades.' using errcode = '23514';
    end if;
  end loop;
  for chave, valor in select key, value #>> '{}' from jsonb_each(new.respostas) loop
    if (old.respostas ->> chave) is not distinct from valor then continue; end if;
    if not exists (select 1 from privado.itens_da_fvs(new.grupos) i where i ->> 'id' = chave) then
      raise exception 'Item não pertence a esta vistoria.' using errcode = '23514';
    end if;
    if valor = 'NC' then
      if not exists (select 1 from public.nao_conformidades where vistoria_id = new.id and item_id = chave) then
        raise exception 'Para marcar NC, descreva a não conformidade.' using errcode = '23514';
      end if;
    elsif valor not in ('OK', 'N.A.') then
      raise exception 'Resposta fora da lista (OK, NC, N.A.).' using errcode = '23514';
    end if;
  end loop;
  if new.situacao is distinct from old.situacao then
    if new.situacao <> 'Concluída' then
      raise exception 'A vistoria só vai para Concluída.' using errcode = '23514';
    end if;
    if exists (select 1 from privado.itens_da_fvs(new.grupos) i where not new.respostas ? (i ->> 'id')) then
      raise exception 'Ainda há itens para verificar.' using errcode = '23514';
    end if;
    new.data_conclusao := privado.hoje();
  elsif new.data_conclusao is distinct from old.data_conclusao then
    raise exception 'A data de conclusão entra ao finalizar.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger fvs_vistorias_travar before insert or update or delete on public.fvs_vistorias
  for each row execute function privado.travar_vistoria_fvs();

-- Responde um item (OK ou N.A.) sem atropelar a resposta de outro item dada ao mesmo tempo.
create or replace function public.responder_item_fvs(p_vistoria uuid, p_item text, p_resposta text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_resposta not in ('OK', 'N.A.') then
    raise exception 'Para marcar NC, descreva a não conformidade.' using errcode = '23514';
  end if;
  update public.fvs_vistorias set respostas = respostas || jsonb_build_object(p_item, p_resposta) where id = p_vistoria;
  if not found then
    raise exception 'Vistoria não encontrada nesta obra.' using errcode = '42501';
  end if;
end $$;

-- Não conformidades -------------------------------------------------------------------------------------
revoke delete on public.nao_conformidades from authenticated;
create policy "ncs: ver" on public.nao_conformidades for select to authenticated
  using ((select privado.vejo_qualidade(obra_id)));
create policy "ncs: abrir" on public.nao_conformidades for insert to authenticated
  with check ((select privado.vejo_qualidade(obra_id)) and created_by = (select auth.uid()));
create policy "ncs: mover" on public.nao_conformidades for update to authenticated
  using ((select privado.vejo_qualidade(obra_id))) with check ((select privado.vejo_qualidade(obra_id)));

create or replace function privado.travar_nc()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v public.fvs_vistorias;
  item jsonb;
  foto text;
begin
  if tg_op = 'INSERT' then
    select * into v from public.fvs_vistorias where id = new.vistoria_id for update;
    if v.obra_id is distinct from new.obra_id then
      raise exception 'A vistoria não é desta obra.' using errcode = '23514';
    end if;
    if v.situacao = 'Concluída' then
      raise exception 'Vistoria concluída: não muda mais.' using errcode = '23514';
    end if;
    select i into item from privado.itens_da_fvs(v.grupos) i where i ->> 'id' = new.item_id;
    if item is null then
      raise exception 'Item não pertence a esta vistoria.' using errcode = '23514';
    end if;
    if exists (select 1 from public.nao_conformidades where vistoria_id = new.vistoria_id and item_id = new.item_id) then
      raise exception 'Este item já tem uma não conformidade.' using errcode = '23514';
    end if;
    for foto in select value #>> '{}' from jsonb_array_elements(coalesce(new.fotos, '[]')) loop
      if not privado.foto_da_obra(foto, new.obra_id) then
        raise exception 'A foto precisa ser desta obra.' using errcode = '23514';
      end if;
    end loop;
    perform pg_advisory_xact_lock(hashtext('nc:' || new.obra_id));
    new.codigo := 'NC-' || lpad((coalesce((select max(nullif(regexp_replace(codigo, '\D', '', 'g'), '')::int)
      from public.nao_conformidades where obra_id = new.obra_id), 0) + 1)::text, 3, '0');
    new.titulo := item ->> 'titulo';
    new.situacao := 'Aberta';
    new.data_abertura := privado.hoje();
    new.data_fechamento := null;
    new.timeline := jsonb_build_array(jsonb_build_object('situacao', 'Aberta', 'texto', 'Aberta na vistoria ' || v.modelo_codigo,
      'por', privado.meu_nome(), 'quando', privado.agora_br()));
    return new;
  end if;
  if (new.obra_id, new.codigo, new.vistoria_id, new.item_id, new.titulo, new.descricao, new.solucao, new.severidade,
      new.responsavel, new.fotos, new.data_abertura, new.created_by)
     is distinct from (old.obra_id, old.codigo, old.vistoria_id, old.item_id, old.titulo, old.descricao, old.solucao, old.severidade,
      old.responsavel, old.fotos, old.data_abertura, old.created_by) then
    raise exception 'A não conformidade não se edita: ela anda pelos passos.' using errcode = '42501';
  end if;
  if new.situacao is not distinct from old.situacao then
    if (new.timeline, new.data_fechamento) is distinct from (old.timeline, old.data_fechamento) then
      raise exception 'A linha do tempo só cresce ao mudar de passo.' using errcode = '23514';
    end if;
    return new;
  end if;
  if not ((old.situacao = 'Aberta' and new.situacao = 'Encaminhada')
       or (old.situacao = 'Encaminhada' and new.situacao = 'Corrigida')
       or (old.situacao = 'Corrigida' and new.situacao in ('Fechada', 'Encaminhada'))) then
    raise exception 'De "%" não dá para ir para "%".', old.situacao, new.situacao using errcode = '23514';
  end if;
  if old.situacao = 'Corrigida' and not privado.sou_gestao() then
    raise exception 'Só o Admin mestre e o Gerente aprovam ou reprovam a correção.' using errcode = '42501';
  end if;
  if jsonb_array_length(new.timeline) <> jsonb_array_length(old.timeline) + 1
     or new.timeline - (jsonb_array_length(new.timeline) - 1) is distinct from old.timeline
     or (new.timeline -> -1 ->> 'situacao') is distinct from new.situacao then
    raise exception 'A linha do tempo ganha uma linha por passo.' using errcode = '23514';
  end if;
  new.data_fechamento := case when new.situacao = 'Fechada' then privado.hoje() end;
  return new;
end $$;
create trigger nao_conformidades_travar before insert or update on public.nao_conformidades
  for each row execute function privado.travar_nc();

-- Marca o item como NC e abre a não conformidade, juntos. Devolve o id da NC.
create or replace function public.registrar_nc_fvs(p_vistoria uuid, p_item text, p_descricao text, p_solucao text,
  p_severidade text, p_responsavel text, p_fotos jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_obra uuid;
  v_nc uuid;
begin
  select obra_id into v_obra from public.fvs_vistorias where id = p_vistoria;
  if v_obra is null then
    raise exception 'Vistoria não encontrada nesta obra.' using errcode = '42501';
  end if;
  insert into public.nao_conformidades (obra_id, codigo, vistoria_id, item_id, titulo, descricao, solucao, severidade, responsavel, fotos)
    values (v_obra, '', p_vistoria, p_item, '', trim(p_descricao), nullif(trim(p_solucao), ''), p_severidade, trim(p_responsavel),
            coalesce(p_fotos, '[]'))
    returning id into v_nc;
  update public.fvs_vistorias set respostas = respostas || jsonb_build_object(p_item, 'NC') where id = p_vistoria;
  return v_nc;
end $$;

-- Leva a NC ao passo seguinte e escreve a linha do tempo (quem e quando vêm do banco).
create or replace function public.mover_nc(p_nc uuid, p_para text, p_texto text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.nao_conformidades
    set situacao = p_para,
        timeline = timeline || jsonb_build_array(jsonb_build_object('situacao', p_para, 'texto', trim(p_texto),
          'por', privado.meu_nome(), 'quando', privado.agora_br()))
    where id = p_nc;
  if not found then
    raise exception 'Não conformidade não encontrada nesta obra.' using errcode = '42501';
  end if;
end $$;

-- Gemba ------------------------------------------------------------------------------------------------------
create policy "gemba: ver" on public.gemba_observacoes for select to authenticated
  using ((select privado.vejo_qualidade(obra_id)));
create policy "gemba: criar" on public.gemba_observacoes for insert to authenticated
  with check ((select privado.vejo_qualidade(obra_id)) and created_by = (select auth.uid()));
create policy "gemba: mover" on public.gemba_observacoes for update to authenticated
  using ((select privado.vejo_qualidade(obra_id))) with check ((select privado.vejo_qualidade(obra_id)));
create policy "gemba: apagar" on public.gemba_observacoes for delete to authenticated
  using ((select privado.vejo_qualidade(obra_id)) and (select privado.sou_gestao()));

create or replace function privado.travar_gemba()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.situacao := 'Pendente';
    new.data_resolucao := null;
    if new.data > privado.hoje() then
      raise exception 'A data da observação não pode ser no futuro.' using errcode = '23514';
    end if;
    if not privado.foto_da_obra(new.foto_url, new.obra_id) then
      raise exception 'A foto precisa ser desta obra.' using errcode = '23514';
    end if;
    return new;
  end if;
  if (new.obra_id, new.data, new.local, new.descricao, new.causa_raiz, new.acao, new.desperdicios, new.responsavel,
      new.prazo, new.foto_url, new.created_by)
     is distinct from (old.obra_id, old.data, old.local, old.descricao, old.causa_raiz, old.acao, old.desperdicios, old.responsavel,
      old.prazo, old.foto_url, old.created_by) then
    raise exception 'A observação não se edita: ela só muda de coluna.' using errcode = '42501';
  end if;
  if new.situacao is distinct from old.situacao then
    new.data_resolucao := case when new.situacao = 'Resolvido' then privado.hoje() end;
  elsif new.data_resolucao is distinct from old.data_resolucao then
    raise exception 'A data de resolução entra ao resolver.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger gemba_observacoes_travar before insert or update on public.gemba_observacoes
  for each row execute function privado.travar_gemba();

-- Nomes de quem vistoriou, inspecionou e observou (só id e nome; nunca o resto do perfil) -------------
create or replace function public.nomes_da_qualidade(p_obra uuid)
returns table (id uuid, nome text) language sql stable security definer set search_path = '' as $$
  select p.id, p.nome from public.profiles p
  where privado.vejo_qualidade(p_obra)
    and p.id in (select vistoriado_por_id from public.pendencias where obra_id = p_obra
                 union select inspetor_id from public.fvs_vistorias where obra_id = p_obra
                 union select created_by from public.gemba_observacoes where obra_id = p_obra)
$$;

revoke all on function public.anotar_pendencia(uuid, text), public.responder_item_fvs(uuid, text, text),
  public.registrar_nc_fvs(uuid, text, text, text, text, text, jsonb), public.mover_nc(uuid, text, text),
  public.nomes_da_qualidade(uuid) from public, anon;
grant execute on function public.anotar_pendencia(uuid, text), public.responder_item_fvs(uuid, text, text),
  public.registrar_nc_fvs(uuid, text, text, text, text, text, jsonb), public.mover_nc(uuid, text, text),
  public.nomes_da_qualidade(uuid) to authenticated;

-- Fotos da Qualidade: bucket privado, pasta por obra -----------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('qualidade', 'qualidade', false, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "qualidade (arquivo): ver" on storage.objects for select to authenticated
  using (bucket_id = 'qualidade' and (select privado.vejo_qualidade(privado.obra_da_pasta(name))));
create policy "qualidade (arquivo): enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'qualidade' and (select privado.vejo_qualidade(privado.obra_da_pasta(name))));
-- Apagar: a gestão; ou quem enviou (para limpar um envio que falhou no meio).
create policy "qualidade (arquivo): apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'qualidade' and (select privado.vejo_qualidade(privado.obra_da_pasta(name)))
    and ((select privado.sou_gestao()) or owner_id = (select auth.uid())::text));
