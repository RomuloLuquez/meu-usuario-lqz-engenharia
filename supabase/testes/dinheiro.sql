-- Teste de Pagamentos, notas, vínculos e contrato (Fase 4 · Dinheiro). Transação DESFEITA: nada fica gravado.
-- Rodar pelo MCP (execute_sql), sem o rollback do fim, e depois conferir que nada ficou.
-- Contas: gerente (2), usuário da APTO302 sem dinheiro (3), usuário da APTO302 com Pagamentos ligado (4),
-- pendente da APTO302 (5), cliente da APTO302 (6). Ids do seed: md5('lqz:<id do exemplo>')::uuid.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-d000-00000000000' || n)::uuid, 'dinheiro' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 6) n;
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-d000-000000000002';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-d000-000000000003';
update public.profiles set status = 'ativo', module_permissions = '{"pagamentos": true}' where id = '00000000-0000-4000-d000-000000000004';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-d000-000000000006';
insert into public.membros (obra_id, profile_id)
  select md5('lqz:o-apto302')::uuid, ('00000000-0000-4000-d000-00000000000' || n)::uuid from generate_series(3, 6) n;

set local role authenticated;

-- Usuário sem módulo de dinheiro
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário sem dinheiro vê pag/notas/vínc/contrato',
  (select count(*) from public.pagamentos) || '/' || (select count(*) from public.notas_fiscais) || '/' ||
  (select count(*) from public.pagamento_notas) || '/' || (select count(*) from public.obras_contratos);
do $$ begin
  insert into public.pagamentos (obra_id, data_pagamento, valor, forma, categoria, comprovante_caminho, created_by)
    values (md5('lqz:o-apto302')::uuid, '2026-12-13', 10, 'PIX', 'Material', 'x.jpg', auth.uid());
  insert into resultado values ('usuário sem dinheiro lança pagamento', 'PASSOU');
exception when others then insert into resultado values ('usuário sem dinheiro lança pagamento', 'RECUSADO: ' || sqlerrm); end $$;

-- Usuário com Pagamentos ligado
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000004","role":"authenticated"}', true);
insert into resultado select 'usuário com dinheiro: pagamentos que vê', coalesce(string_agg(distinct o.codigo, ', '), '—') || ' (' || count(*) || ')'
  from public.pagamentos p join public.obras o on o.id = p.obra_id;
insert into resultado select 'usuário com dinheiro: contratos que vê', count(*)::text from public.obras_contratos;
insert into resultado select 'usuário: nomes de fornecedores', count(*)::text from public.nomes_dos_fornecedores();
do $$ begin
  insert into public.pagamentos (obra_id, data_pagamento, valor, forma, categoria, comprovante_caminho, created_by)
    values (md5('lqz:o-apto302')::uuid, '2026-12-13', 10, 'PIX', 'Material', 'x.jpg', auth.uid());
  insert into resultado values ('usuário lança pagamento na APTO302', 'PASSOU');
exception when others then insert into resultado values ('usuário lança pagamento na APTO302', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pagamentos (obra_id, data_pagamento, valor, forma, categoria, comprovante_caminho, created_by)
    values (md5('lqz:o-emlr')::uuid, '2026-12-13', 10, 'PIX', 'Material', 'x.jpg', auth.uid());
  insert into resultado values ('usuário lança pagamento na EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário lança pagamento na EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pagamento_notas (obra_id, pagamento_id, nota_id, valor, created_by)
    values (md5('lqz:o-apto302')::uuid, md5('lqz:p1')::uuid, md5('lqz:n1')::uuid, 1, auth.uid());
  insert into resultado values ('usuário vincula R$ 1,00 (p1 x n1)', 'PASSOU');
exception when others then insert into resultado values ('usuário vincula R$ 1,00 (p1 x n1)', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pagamento_notas (obra_id, pagamento_id, nota_id, valor, created_by)
    values (md5('lqz:o-apto302')::uuid, md5('lqz:p3')::uuid, md5('lqz:n1')::uuid, 999999, auth.uid());
  insert into resultado values ('usuário vincula mais que o valor', 'PASSOU');
exception when others then insert into resultado values ('usuário vincula mais que o valor', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pagamento_notas (obra_id, pagamento_id, nota_id, valor, created_by)
    values (md5('lqz:o-apto302')::uuid, md5('lqz:p3')::uuid, md5('lqz:n3')::uuid, 1, auth.uid());
  insert into resultado values ('usuário vincula pagamento da APTO302 a nota da EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário vincula pagamento da APTO302 a nota da EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pagamentos set valor = 100 where id = md5('lqz:p2')::uuid;
  insert into resultado values ('usuário baixa valor abaixo do vinculado', 'PASSOU');
exception when others then insert into resultado values ('usuário baixa valor abaixo do vinculado', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pagamentos set dispensa_motivo = 'teste' where id = md5('lqz:p3')::uuid;
  insert into resultado values ('usuário marca Dispensa nota', 'PASSOU');
exception when others then insert into resultado values ('usuário marca Dispensa nota', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pagamentos set obra_id = md5('lqz:o-emlr')::uuid where id = md5('lqz:p3')::uuid;
  insert into resultado values ('usuário leva pagamento para a EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário leva pagamento para a EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pagamento_notas set valor = 2 where pagamento_id = md5('lqz:p1')::uuid;
  insert into resultado values ('usuário muda valor de vínculo', 'PASSOU');
exception when others then insert into resultado values ('usuário muda valor de vínculo', 'RECUSADO: ' || sqlerrm); end $$;
with u as (delete from public.pagamentos where id = md5('lqz:p3')::uuid returning 1)
insert into resultado select 'usuário apaga pagamento', count(*)::text || ' linha' from u;
with u as (update public.obras_contratos set valor_contrato = 1 returning 1)
insert into resultado select 'usuário muda contrato', count(*)::text || ' linha' from u;
with u as (delete from public.pagamento_notas where pagamento_id = md5('lqz:p1')::uuid returning 1)
insert into resultado select 'usuário desfaz o vínculo que fez', count(*)::text || ' linha' from u;

-- Pendente e Cliente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000005","role":"authenticated"}', true);
insert into resultado select 'pendente vê pagamentos', count(*)::text from public.pagamentos;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000006","role":"authenticated"}', true);
insert into resultado select 'cliente vê pag/notas/contrato/nomes',
  (select count(*) from public.pagamentos) || '/' || (select count(*) from public.notas_fiscais) || '/' ||
  (select count(*) from public.obras_contratos) || '/' || (select count(*) from public.nomes_dos_fornecedores());

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000002","role":"authenticated"}', true);
insert into resultado select 'gerente vê pagamentos', count(*)::text from public.pagamentos;
do $$ begin
  update public.pagamentos set dispensa_motivo = 'Taxa sem nota' where id = md5('lqz:p3')::uuid;
  insert into resultado values ('gerente marca Dispensa nota', 'PASSOU');
exception when others then insert into resultado values ('gerente marca Dispensa nota', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pagamento_notas (obra_id, pagamento_id, nota_id, valor, created_by)
    values (md5('lqz:o-apto302')::uuid, md5('lqz:p3')::uuid, md5('lqz:n1')::uuid, 1, auth.uid());
  insert into resultado values ('vincular pagamento dispensado', 'PASSOU');
exception when others then insert into resultado values ('vincular pagamento dispensado', 'RECUSADO: ' || sqlerrm); end $$;
with u as (delete from public.pagamentos where id = md5('lqz:p4')::uuid returning 1)
insert into resultado select 'gerente apaga pagamento com vínculo', count(*)::text || ' linha' from u;
with u as (delete from public.pagamentos where id = md5('lqz:p7')::uuid returning 1)
insert into resultado select 'gerente apaga pagamento sem vínculo', count(*)::text || ' linha' from u;
with u as (update public.obras_contratos set valor_contrato = valor_contrato where obra_id = md5('lqz:o-emlr')::uuid returning 1)
insert into resultado select 'gerente edita contrato', count(*)::text || ' linha' from u;

select * from resultado;
rollback;
