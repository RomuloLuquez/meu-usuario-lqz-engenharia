-- Teste de Empreiteiros: contratos, itens, boletins e linhas (Fase 4). Transação DESFEITA.
-- Rodar pelo MCP (execute_sql), sem o rollback do fim, e depois conferir que nada ficou.
-- Contas: gerente (2); usuário da APTO302 com Empreiteiros (3); usuário da APTO302 sem (4);
-- usuário da APTO302 só com Relatórios (5); cliente da APTO302 (6). Ids do seed: md5('lqz:<id>')::uuid.
-- Exemplo: ce1 gesso Global 30.000 com boletim de 12.000; ce2 drywall por escopo (ie3 tabica 50 m,
-- 25 medidos); ce3 e ce4 em Elaboração; ce5 e ce8 (EMLR) em aprovação; ce6 concluído.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
create temp table novo (id uuid) on commit drop;
grant all on novo to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-c000-00000000000' || n)::uuid, 'emp' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 6) n;
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-c000-000000000002';
update public.profiles set status = 'ativo', module_permissions = '{"empreiteiros": true}' where id = '00000000-0000-4000-c000-000000000003';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-c000-000000000004';
update public.profiles set status = 'ativo', module_permissions = '{"relatorios": true}' where id = '00000000-0000-4000-c000-000000000005';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-c000-000000000006';
insert into public.membros (obra_id, profile_id)
  select md5('lqz:o-apto302')::uuid, ('00000000-0000-4000-c000-00000000000' || n)::uuid from generate_series(3, 6) n;

set local role authenticated;

-- Usuário com Empreiteiros: só vê
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário com Empreiteiros vê contratos/itens/boletins/linhas',
  (select coalesce(string_agg(distinct o.codigo, ','), '—') from public.empreiteiro_contratos c join public.obras o on o.id = c.obra_id) || ' ' ||
  (select count(*) from public.empreiteiro_contratos) || '/' || (select count(*) from public.empreiteiro_itens) || '/' ||
  (select count(*) from public.empreiteiro_boletins) || '/' || (select count(*) from public.empreiteiro_boletim_linhas);
do $$ begin
  insert into public.empreiteiro_contratos (obra_id, fornecedor_id, descricao) values (md5('lqz:o-apto302')::uuid, md5('lqz:f-gesso')::uuid, 'Teste');
  insert into resultado values ('usuário cria contrato', 'PASSOU');
exception when others then insert into resultado values ('usuário cria contrato', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.empreiteiro_contratos set situacao = 'Enviado p/ Aprovação' where id = md5('lqz:ce3')::uuid returning 1)
insert into resultado select 'usuário envia contrato', count(*)::text || ' linha' from u;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce1')::uuid, privado.hoje(), 1000, null);
  insert into resultado values ('usuário lança boletim', 'PASSOU');
exception when others then insert into resultado values ('usuário lança boletim', 'RECUSADO: ' || sqlerrm); end $$;

-- Sem o módulo, só Relatórios, cliente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000004","role":"authenticated"}', true);
insert into resultado select 'usuário sem Empreiteiros vê contratos/boletins',
  (select count(*) from public.empreiteiro_contratos) || '/' || (select count(*) from public.empreiteiro_boletins);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000005","role":"authenticated"}', true);
insert into resultado select 'usuário só com Relatórios vê contratos (para o BI)', count(*)::text from public.empreiteiro_contratos;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000006","role":"authenticated"}', true);
insert into resultado select 'cliente vê contratos/itens/boletins/linhas',
  (select count(*) from public.empreiteiro_contratos) || '/' || (select count(*) from public.empreiteiro_itens) || '/' ||
  (select count(*) from public.empreiteiro_boletins) || '/' || (select count(*) from public.empreiteiro_boletim_linhas);

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-000000000002","role":"authenticated"}', true);
with c as (insert into public.empreiteiro_contratos (obra_id, fornecedor_id, descricao)
  values (md5('lqz:o-apto302')::uuid, md5('lqz:f-gesso')::uuid, 'Contrato de teste') returning id)
insert into novo select id from c;
insert into resultado select 'gerente cria contrato', situacao from public.empreiteiro_contratos where id = (select id from novo);
do $$ begin
  insert into public.empreiteiro_contratos (obra_id, fornecedor_id, descricao, situacao) values (md5('lqz:o-apto302')::uuid, md5('lqz:f-gesso')::uuid, 'X', 'Aprovado / Ativo');
  insert into resultado values ('gerente cria contrato já ativo', 'PASSOU');
exception when others then insert into resultado values ('gerente cria contrato já ativo', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.empreiteiro_contratos set descricao = 'Pintura interna e externa' where id = md5('lqz:ce3')::uuid returning 1)
insert into resultado select 'gerente edita contrato em Elaboração', count(*)::text || ' linha' from u;
do $$ begin
  update public.empreiteiro_contratos set descricao = 'Outra coisa' where id = md5('lqz:ce1')::uuid;
  insert into resultado values ('gerente edita contrato ativo', 'PASSOU');
exception when others then insert into resultado values ('gerente edita contrato ativo', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.empreiteiro_contratos set situacao = 'Aprovado / Ativo' where id = md5('lqz:ce3')::uuid;
  insert into resultado values ('gerente pula coluna (Elaboração → Ativo)', 'PASSOU');
exception when others then insert into resultado values ('gerente pula coluna (Elaboração → Ativo)', 'RECUSADO: ' || sqlerrm); end $$;
update public.empreiteiro_contratos set situacao = 'Enviado p/ Aprovação' where id = (select id from novo);
do $$ begin
  update public.empreiteiro_contratos set situacao = 'Aprovado / Ativo' where id = (select id from novo);
  insert into resultado values ('gerente ativa sem valor', 'PASSOU');
exception when others then insert into resultado values ('gerente ativa sem valor', 'RECUSADO: ' || sqlerrm); end $$;
select public.ativar_contrato_empreiteiro(md5('lqz:ce5')::uuid, 'Global', 10000, null);
insert into resultado select 'gerente ativa ce5 Global 10.000', situacao || ' · ' || valor_global from public.empreiteiro_contratos where id = md5('lqz:ce5')::uuid;
select public.ativar_contrato_empreiteiro(md5('lqz:ce8')::uuid, 'Por escopo', null,
  '[{"descricao":"Placas","unidade":"m²","quantidade":100,"preco_unitario":50},{"descricao":"Arremates","unidade":"m","quantidade":20,"preco_unitario":15}]');
insert into resultado select 'gerente ativa ce8 (EMLR) por escopo',
  (select situacao from public.empreiteiro_contratos where id = md5('lqz:ce8')::uuid) || ' · ' ||
  (select count(*) || ' itens' from public.empreiteiro_itens where contrato_id = md5('lqz:ce8')::uuid);
do $$ begin
  perform public.ativar_contrato_empreiteiro(md5('lqz:ce4')::uuid, 'Global', 5000, null);
  insert into resultado values ('gerente ativa contrato em Elaboração', 'PASSOU');
exception when others then insert into resultado values ('gerente ativa contrato em Elaboração', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.empreiteiro_itens set quantidade = 999 where id = md5('lqz:ie1')::uuid;
  insert into resultado values ('gerente muda item de contrato ativo', 'PASSOU');
exception when others then insert into resultado values ('gerente muda item de contrato ativo', 'RECUSADO: ' || sqlerrm); end $$;
insert into resultado select 'gerente lança boletim de 12.000 no gesso: nº',
  public.lancar_boletim_empreiteiro(md5('lqz:ce1')::uuid, privado.hoje(), 12000, null)::text;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce1')::uuid, privado.hoje(), 7000, null);
  insert into resultado values ('boletim de 7.000 no gesso (saldo 6.000)', 'PASSOU');
exception when others then insert into resultado values ('boletim de 7.000 no gesso (saldo 6.000)', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce1')::uuid, privado.hoje() + 1, 100, null);
  insert into resultado values ('boletim com data de amanhã', 'PASSOU');
exception when others then insert into resultado values ('boletim com data de amanhã', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.empreiteiro_contratos set situacao = 'Concluído' where id = md5('lqz:ce1')::uuid;
  insert into resultado values ('concluir o gesso com 80% medido', 'PASSOU');
exception when others then insert into resultado values ('concluir o gesso com 80% medido', 'RECUSADO: ' || sqlerrm); end $$;
select public.lancar_boletim_empreiteiro(md5('lqz:ce1')::uuid, privado.hoje(), 6000, null);
with u as (update public.empreiteiro_contratos set situacao = 'Concluído' where id = md5('lqz:ce1')::uuid returning 1)
insert into resultado select 'concluir o gesso com 100% medido', count(*)::text || ' linha' from u;
insert into resultado select 'boletim por escopo: 25 m de tabica, nº',
  public.lancar_boletim_empreiteiro(md5('lqz:ce2')::uuid, privado.hoje(), null, ('[{"item_id":"' || md5('lqz:ie3') || '","quantidade":25}]')::jsonb)::text;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce2')::uuid, privado.hoje(), null, ('[{"item_id":"' || md5('lqz:ie3') || '","quantidade":1}]')::jsonb);
  insert into resultado values ('mais 1 m de tabica (já 100%)', 'PASSOU');
exception when others then insert into resultado values ('mais 1 m de tabica (já 100%)', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce2')::uuid, privado.hoje(), null, '[]');
  set constraints all immediate;
  insert into resultado values ('boletim por escopo sem nenhum item', 'PASSOU');
exception when others then insert into resultado values ('boletim por escopo sem nenhum item', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce2')::uuid, privado.hoje(), null, ('[{"item_id":"' || md5('lqz:ie4') || '","quantidade":1}]')::jsonb);
  insert into resultado values ('boletim com item de outro contrato', 'PASSOU');
exception when others then insert into resultado values ('boletim com item de outro contrato', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.empreiteiro_boletim_linhas (obra_id, boletim_id, item_id, quantidade) values (md5('lqz:o-apto302')::uuid, md5('lqz:be2')::uuid, md5('lqz:ie1')::uuid, 1);
  insert into resultado values ('linha nova num boletim antigo', 'PASSOU');
exception when others then insert into resultado values ('linha nova num boletim antigo', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.empreiteiro_boletins set valor = 1 where id = md5('lqz:be1')::uuid;
  insert into resultado values ('gerente edita boletim', 'PASSOU');
exception when others then insert into resultado values ('gerente edita boletim', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  perform public.lancar_boletim_empreiteiro(md5('lqz:ce6')::uuid, privado.hoje(), 100, null);
  insert into resultado values ('boletim em contrato concluído', 'PASSOU');
exception when others then insert into resultado values ('boletim em contrato concluído', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.empreiteiro_contratos set situacao = 'Enviado p/ Aprovação' where id = md5('lqz:ce2')::uuid;
  insert into resultado values ('voltar o drywall (com boletim) para aprovação', 'PASSOU');
exception when others then insert into resultado values ('voltar o drywall (com boletim) para aprovação', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.empreiteiro_contratos set obra_id = md5('lqz:o-emlr')::uuid where id = md5('lqz:ce4')::uuid;
  insert into resultado values ('levar contrato para a EMLR', 'PASSOU');
exception when others then insert into resultado values ('levar contrato para a EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  delete from public.empreiteiro_contratos where id = md5('lqz:ce2')::uuid;
  insert into resultado values ('apagar contrato com boletim', 'PASSOU');
exception when others then insert into resultado values ('apagar contrato com boletim', 'RECUSADO: ' || sqlerrm); end $$;
with u as (delete from public.empreiteiro_contratos where id = md5('lqz:ce4')::uuid returning 1)
insert into resultado select 'apagar contrato sem boletim', count(*)::text || ' linha' from u;

select * from resultado;
rollback;
