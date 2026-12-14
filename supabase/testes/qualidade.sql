-- Teste da Qualidade: pendências, modelos e vistorias de FVS, não conformidades, Gemba e fotos (Fase 4).
-- Transação DESFEITA. Rodar pelo MCP (execute_sql), sem o rollback do fim, e depois conferir que nada ficou.
-- Contas: gerente (2); usuário da EMLR com Qualidade (3, o padrão); usuário da EMLR sem Qualidade (4);
-- cliente da EMLR (5). Exemplo na EMLR: 6 pendências, FVS-01 concluída, FVS-02 em andamento (fr-5 e fr-7
-- sem resposta; fr-4 e fr-6 com NC), NC-001 Fechada, NC-002 Encaminhada, NC-003 Corrigida, NC-004 Aberta, 7 do Gemba.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
create temp table novo (o text, id uuid) on commit drop;
grant all on novo to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-c100-00000000000' || n)::uuid, 'qual' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 5) n;
update public.profiles set role = 'gerente', status = 'ativo', nome = 'Gerente Teste' where id = '00000000-0000-4000-c100-000000000002';
update public.profiles set status = 'ativo', nome = 'Usuária Teste' where id = '00000000-0000-4000-c100-000000000003';
update public.profiles set status = 'ativo', module_permissions = '{"qualidade": false}' where id = '00000000-0000-4000-c100-000000000004';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-c100-000000000005';
insert into public.membros (obra_id, profile_id)
  select md5('lqz:o-emlr')::uuid, ('00000000-0000-4000-c100-00000000000' || n)::uuid from generate_series(3, 5) n;

set local storage.allow_delete_query = 'true';
set local role authenticated;

-- Quem vê o quê
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c100-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário vê pendências/vistorias/NCs/gemba/modelos',
  (select coalesce(string_agg(distinct o.codigo, ','), '—') from public.pendencias p join public.obras o on o.id = p.obra_id) || ' ' ||
  (select count(*) from public.pendencias) || '/' || (select count(*) from public.fvs_vistorias) || '/' ||
  (select count(*) from public.nao_conformidades) || '/' || (select count(*) from public.gemba_observacoes) || '/' ||
  (select count(*) from public.fvs_modelos);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c100-000000000004","role":"authenticated"}', true);
insert into resultado select 'usuário sem Qualidade vê',
  (select count(*) from public.pendencias) || '/' || (select count(*) from public.fvs_vistorias) || '/' ||
  (select count(*) from public.nao_conformidades) || '/' || (select count(*) from public.gemba_observacoes) || '/' ||
  (select count(*) from public.fvs_modelos);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c100-000000000005","role":"authenticated"}', true);
insert into resultado select 'cliente vê',
  (select count(*) from public.pendencias) || '/' || (select count(*) from public.fvs_vistorias) || '/' ||
  (select count(*) from public.nao_conformidades) || '/' || (select count(*) from public.gemba_observacoes) || '/' ||
  (select count(*) from public.fvs_modelos) || ' nomes ' || (select count(*) from public.nomes_da_qualidade(md5('lqz:o-emlr')::uuid));

-- Pendências (usuário)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c100-000000000003","role":"authenticated"}', true);
with c as (insert into public.pendencias (obra_id, descricao, local, prazo, responsavel, situacao, numero)
  values (md5('lqz:o-emlr')::uuid, 'Teste', 'Pátio', privado.hoje() + 7, 'Fulano', 'Resolvido', 99) returning id)
insert into novo select 'pend', id from c;
insert into resultado select 'usuário cria pendência (pede Resolvido nº99)', numero || ' ' || situacao || ' ' ||
  (vistoriado_por_id = '00000000-0000-4000-c100-000000000003')::text from public.pendencias where id = (select id from novo where o = 'pend');
do $$ begin
  insert into public.pendencias (obra_id, descricao, local, prazo, responsavel) values (md5('lqz:o-apto302')::uuid, 'X', 'X', privado.hoje(), 'X');
  insert into resultado values ('usuário cria pendência em obra que não é dele', 'PASSOU');
exception when others then insert into resultado values ('usuário cria pendência em obra que não é dele', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pendencias (obra_id, descricao, local, prazo, responsavel, foto_url)
    values (md5('lqz:o-emlr')::uuid, 'X', 'X', privado.hoje(), 'X', md5('lqz:o-apto302')::uuid || '/a.jpg');
  insert into resultado values ('pendência com foto da pasta de outra obra', 'PASSOU');
exception when others then insert into resultado values ('pendência com foto da pasta de outra obra', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pendencias (obra_id, descricao, local, prazo, responsavel, data_vistoria)
    values (md5('lqz:o-emlr')::uuid, 'X', 'X', privado.hoje() + 9, 'X', privado.hoje() + 1);
  insert into resultado values ('pendência com vistoria no futuro', 'PASSOU');
exception when others then insert into resultado values ('pendência com vistoria no futuro', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pendencias set descricao = 'Outra' where id = (select id from novo where o = 'pend');
  insert into resultado values ('usuário edita a descrição', 'PASSOU');
exception when others then insert into resultado values ('usuário edita a descrição', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pendencias set situacao = 'Resolvido', foto_evidencia_url = md5('lqz:o-emlr')::uuid || '/b.jpg' where id = (select id from novo where o = 'pend');
  insert into resultado values ('pular de Pendente para Resolvido', 'PASSOU');
exception when others then insert into resultado values ('pular de Pendente para Resolvido', 'RECUSADO: ' || sqlerrm); end $$;
update public.pendencias set situacao = 'Em andamento' where id = (select id from novo where o = 'pend');
do $$ begin
  update public.pendencias set situacao = 'Resolvido' where id = (select id from novo where o = 'pend');
  insert into resultado values ('resolver sem foto da correção', 'PASSOU');
exception when others then insert into resultado values ('resolver sem foto da correção', 'RECUSADO: ' || sqlerrm); end $$;
update public.pendencias set situacao = 'Resolvido', foto_evidencia_url = md5('lqz:o-emlr')::uuid || '/b.jpg' where id = (select id from novo where o = 'pend');
insert into resultado select 'resolver com foto', situacao || ' ' || (data_resolucao = privado.hoje())::text
  from public.pendencias where id = (select id from novo where o = 'pend');
select public.anotar_pendencia((select id from novo where o = 'pend'), 'Primeira nota');
select public.anotar_pendencia((select id from novo where o = 'pend'), 'Segunda nota');
insert into resultado select 'duas notas, a nova em cima', regexp_replace(observacoes, '\[[^]]+\] ', '', 'g')
  from public.pendencias where id = (select id from novo where o = 'pend');
do $$ begin
  update public.pendencias set observacoes = 'apagou tudo' where id = (select id from novo where o = 'pend');
  insert into resultado values ('reescrever as notas antigas', 'PASSOU');
exception when others then insert into resultado values ('reescrever as notas antigas', 'RECUSADO: ' || sqlerrm); end $$;
with d as (delete from public.pendencias where id = (select id from novo where o = 'pend') returning 1)
insert into resultado select 'usuário apaga pendência', count(*)::text || ' linha' from d;

-- Vistoria em andamento (FVS-02) e NCs (usuário)
select public.responder_item_fvs('5369fa91-fffd-5dbe-90cd-42fcd7cb70ef', 'fr-5', 'OK');
insert into resultado select 'usuário responde fr-5 OK', respostas ->> 'fr-5' from public.fvs_vistorias where id = '5369fa91-fffd-5dbe-90cd-42fcd7cb70ef';
do $$ begin
  update public.fvs_vistorias set respostas = respostas || '{"fr-7": "NC"}'::jsonb where id = '5369fa91-fffd-5dbe-90cd-42fcd7cb70ef';
  insert into resultado values ('marcar NC sem abrir a não conformidade', 'PASSOU');
exception when others then insert into resultado values ('marcar NC sem abrir a não conformidade', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.responder_item_fvs('5369fa91-fffd-5dbe-90cd-42fcd7cb70ef', 'fr-4', 'OK');
  insert into resultado values ('trocar item com NC para OK', 'PASSOU');
exception when others then insert into resultado values ('trocar item com NC para OK', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.responder_item_fvs('5369fa91-fffd-5dbe-90cd-42fcd7cb70ef', 'zz-9', 'OK');
  insert into resultado values ('responder item que não existe', 'PASSOU');
exception when others then insert into resultado values ('responder item que não existe', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.fvs_vistorias set situacao = 'Concluída' where id = '5369fa91-fffd-5dbe-90cd-42fcd7cb70ef';
  insert into resultado values ('finalizar com fr-7 sem resposta', 'PASSOU');
exception when others then insert into resultado values ('finalizar com fr-7 sem resposta', 'RECUSADO: ' || sqlerrm); end $$;
insert into novo select 'nc', public.registrar_nc_fvs('5369fa91-fffd-5dbe-90cd-42fcd7cb70ef', 'fr-7', 'Rejunte falhado', '', 'Média', 'Fulano',
  jsonb_build_array(md5('lqz:o-emlr')::uuid || '/c.jpg'));
insert into resultado select 'usuário registra NC no fr-7', n.codigo || ' ' || n.situacao || ' por ' || (n.timeline -> 0 ->> 'por') || ' · item ' ||
  (v.respostas ->> 'fr-7') from public.nao_conformidades n join public.fvs_vistorias v on v.id = n.vistoria_id where n.id = (select id from novo where o = 'nc');
do $$ begin
  perform public.registrar_nc_fvs('5369fa91-fffd-5dbe-90cd-42fcd7cb70ef', 'fr-7', 'De novo', '', 'Baixa', 'Fulano', '[]');
  insert into resultado values ('segunda NC no mesmo item', 'PASSOU');
exception when others then insert into resultado values ('segunda NC no mesmo item', 'RECUSADO: ' || sqlerrm); end $$;
update public.fvs_vistorias set situacao = 'Concluída' where id = '5369fa91-fffd-5dbe-90cd-42fcd7cb70ef';
insert into resultado select 'finalizar com tudo respondido', situacao || ' ' || (data_conclusao = privado.hoje())::text
  from public.fvs_vistorias where id = '5369fa91-fffd-5dbe-90cd-42fcd7cb70ef';
do $$ begin
  perform public.responder_item_fvs('5369fa91-fffd-5dbe-90cd-42fcd7cb70ef', 'fr-1', 'N.A.');
  insert into resultado values ('responder depois de concluída', 'PASSOU');
exception when others then insert into resultado values ('responder depois de concluída', 'RECUSADO: ' || sqlerrm); end $$;
select public.mover_nc('53f007af-bf27-1e52-902d-e20a9a624cf1', 'Encaminhada', 'Encaminhada a Fulano');
insert into resultado select 'usuário encaminha NC-004', situacao || ' · ' || jsonb_array_length(timeline) || ' linhas · por ' || (timeline -> -1 ->> 'por')
  from public.nao_conformidades where id = '53f007af-bf27-1e52-902d-e20a9a624cf1';
do $$ begin
  perform public.mover_nc('cb742a3c-fb6f-059d-73d2-327ce8176c8b', 'Fechada', 'Aprovada e fechada');
  insert into resultado values ('usuário aprova (fecha) NC-003', 'PASSOU');
exception when others then insert into resultado values ('usuário aprova (fecha) NC-003', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.mover_nc('7b8827eb-43d4-6318-d8fe-133f50fd829c', 'Fechada', 'X');
  insert into resultado values ('pular NC-002 de Encaminhada para Fechada', 'PASSOU');
exception when others then insert into resultado values ('pular NC-002 de Encaminhada para Fechada', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.nao_conformidades set timeline = '[]' where id = '7b8827eb-43d4-6318-d8fe-133f50fd829c';
  insert into resultado values ('apagar a linha do tempo', 'PASSOU');
exception when others then insert into resultado values ('apagar a linha do tempo', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  delete from public.nao_conformidades where id = '7b8827eb-43d4-6318-d8fe-133f50fd829c';
  insert into resultado values ('apagar NC', 'PASSOU');
exception when others then insert into resultado values ('apagar NC', 'RECUSADO: ' || sqlerrm); end $$;

-- Modelos e vistoria nova (usuário)
with c as (insert into public.fvs_modelos (codigo, nome, categoria, grupos, versao)
  values ('FVS-99', 'Teste', 'Acabamento', '[{"nome":"G","itens":[{"id":"t-1","titulo":"Item"}]}]', 7) returning id)
insert into novo select 'mod', id from c;
insert into resultado select 'usuário cria modelo (pede FVS-99 v7)', codigo || ' v' || versao from public.fvs_modelos where id = (select id from novo where o = 'mod');
update public.fvs_modelos set grupos = '[{"nome":"G","itens":[{"id":"t-1","titulo":"Item"},{"id":"t-2","titulo":"Outro"}]}]' where id = (select id from novo where o = 'mod');
update public.fvs_modelos set nome = nome where id = (select id from novo where o = 'mod');
insert into resultado select 'editar o checklist sobe a versão (salvar igual não)', 'v' || versao from public.fvs_modelos where id = (select id from novo where o = 'mod');
with c as (insert into public.fvs_vistorias (obra_id, modelo_id, modelo_codigo, modelo_nome, modelo_versao, ambiente, situacao, respostas)
  values (md5('lqz:o-emlr')::uuid, (select id from novo where o = 'mod'), 'X', 'X', 0, 'Sala 1', 'Concluída', '{"t-1":"OK"}') returning id)
insert into novo select 'vist', id from c;
insert into resultado select 'vistoria nova copia o modelo', modelo_codigo || ' v' || modelo_versao || ' ' || situacao || ' ' || respostas::text || ' ' ||
  jsonb_array_length(grupos -> 0 -> 'itens') || ' itens' from public.fvs_vistorias where id = (select id from novo where o = 'vist');
with d as (delete from public.fvs_modelos where id = (select id from novo where o = 'mod') returning 1)
insert into resultado select 'usuário apaga modelo', count(*)::text || ' linha' from d;

-- Gemba (usuário)
with c as (insert into public.gemba_observacoes (obra_id, local, descricao, desperdicios, responsavel, situacao)
  values (md5('lqz:o-emlr')::uuid, 'Pátio', 'Material espalhado', '["Transporte"]', 'Fulano', 'Resolvido') returning id)
insert into novo select 'gemba', id from c;
insert into resultado select 'usuário cria observação (pede Resolvido)', situacao from public.gemba_observacoes where id = (select id from novo where o = 'gemba');
update public.gemba_observacoes set situacao = 'Resolvido' where id = (select id from novo where o = 'gemba');
insert into resultado select 'mover para Resolvido põe a data', (data_resolucao = privado.hoje())::text from public.gemba_observacoes where id = (select id from novo where o = 'gemba');
do $$ begin
  update public.gemba_observacoes set descricao = 'Outra' where id = (select id from novo where o = 'gemba');
  insert into resultado values ('editar a observação', 'PASSOU');
exception when others then insert into resultado values ('editar a observação', 'RECUSADO: ' || sqlerrm); end $$;
with d as (delete from public.gemba_observacoes where id = (select id from novo where o = 'gemba') returning 1)
insert into resultado select 'usuário apaga observação', count(*)::text || ' linha' from d;

-- Fotos no bucket (usuário da EMLR)
do $$ begin
  insert into storage.objects (bucket_id, name, owner_id) values ('qualidade', md5('lqz:o-emlr')::uuid || '/teste.jpg', '00000000-0000-4000-c100-000000000003');
  insert into resultado values ('usuário envia foto na pasta da EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário envia foto na pasta da EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into storage.objects (bucket_id, name, owner_id) values ('qualidade', md5('lqz:o-apto302')::uuid || '/teste.jpg', '00000000-0000-4000-c100-000000000003');
  insert into resultado values ('usuário envia foto na pasta da APTO302', 'PASSOU');
exception when others then insert into resultado values ('usuário envia foto na pasta da APTO302', 'RECUSADO: ' || sqlerrm); end $$;
insert into public.gemba_observacoes (obra_id, local, descricao, desperdicios, responsavel, foto_url)
  values (md5('lqz:o-emlr')::uuid, 'X', 'X', '["Espera"]', 'X', md5('lqz:o-emlr')::uuid || '/teste.jpg');
with d as (delete from storage.objects where bucket_id = 'qualidade' and name = md5('lqz:o-emlr')::uuid || '/teste.jpg' returning 1)
insert into resultado select 'dono apaga foto já usada numa observação', count(*)::text || ' linha' from d;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c100-000000000005","role":"authenticated"}', true);
insert into resultado select 'cliente vê a foto enviada', count(*)::text from storage.objects where bucket_id = 'qualidade';

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c100-000000000002","role":"authenticated"}', true);
select public.mover_nc('cb742a3c-fb6f-059d-73d2-327ce8176c8b', 'Fechada', 'Aprovada e fechada');
insert into resultado select 'gerente aprova NC-003', situacao || ' ' || (data_fechamento = privado.hoje())::text || ' por ' || (timeline -> -1 ->> 'por')
  from public.nao_conformidades where id = 'cb742a3c-fb6f-059d-73d2-327ce8176c8b';
do $$ begin
  delete from public.fvs_vistorias where id = '4b756dbb-86ec-43c1-5997-fa2466b0b42f';
  insert into resultado values ('gerente apaga vistoria concluída', 'PASSOU');
exception when others then insert into resultado values ('gerente apaga vistoria concluída', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  delete from public.fvs_modelos where id = (select id from novo where o = 'mod');
  insert into resultado values ('gerente apaga modelo usado em vistoria', 'PASSOU');
exception when others then insert into resultado values ('gerente apaga modelo usado em vistoria', 'RECUSADO: ' || sqlerrm); end $$;
with d as (delete from public.fvs_vistorias where id = (select id from novo where o = 'vist') returning 1)
insert into resultado select 'gerente apaga vistoria em andamento', count(*)::text || ' linha' from d;
with d as (delete from public.fvs_modelos where id = (select id from novo where o = 'mod') returning 1)
insert into resultado select 'gerente apaga modelo sem vistoria', count(*)::text || ' linha' from d;
with d as (delete from public.pendencias where id = (select id from novo where o = 'pend') returning 1)
insert into resultado select 'gerente apaga pendência', count(*)::text || ' linha' from d;
with d as (delete from public.gemba_observacoes where id = (select id from novo where o = 'gemba') returning 1)
insert into resultado select 'gerente apaga observação', count(*)::text || ' linha' from d;
do $$ begin
  update public.pendencias set obra_id = md5('lqz:o-apto302')::uuid where id = '9ac74b18-2d27-e388-3136-feb7bd99792d';
  insert into resultado values ('levar pendência para a APTO302', 'PASSOU');
exception when others then insert into resultado values ('levar pendência para a APTO302', 'RECUSADO: ' || sqlerrm); end $$;

select * from resultado;
rollback;
