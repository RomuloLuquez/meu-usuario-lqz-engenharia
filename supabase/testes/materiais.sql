-- Teste de Materiais: catálogo, pedidos, histórico e estoque (Fase 4). Transação DESFEITA.
-- Rodar pelo MCP (execute_sql), sem o rollback do fim, e depois conferir que nada ficou.
-- Contas: gerente (2); usuário da APTO302 (3); usuário da APTO302 com Materiais desligado (4);
-- usuário da EMLR (5); cliente da APTO302 (6). Ids do seed: md5('lqz:<id do exemplo>')::uuid.
-- Exemplo: pd8 = tubo na APTO302, recebido 10, saldo 6; pd12 = areia na EMLR, recebida 6, saldo 3,5;
-- in1 = gesso na APTO302, saldo 18.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-b000-00000000000' || n)::uuid, 'mat' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 6) n;
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-b000-000000000002';
update public.profiles set status = 'ativo' where id in ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-b000-000000000005');
update public.profiles set status = 'ativo', module_permissions = '{"materiais": false}' where id = '00000000-0000-4000-b000-000000000004';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-b000-000000000006';
insert into public.membros (obra_id, profile_id) values
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-b000-000000000003'),
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-b000-000000000004'),
  (md5('lqz:o-emlr')::uuid, '00000000-0000-4000-b000-000000000005'),
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-b000-000000000006');
create temp table novo (id uuid) on commit drop;
grant all on novo to authenticated;
-- Só para ler o saldo nas linhas do resultado (a função é fechada ao app; a transação é desfeita).
grant execute on function privado.saldo_do_insumo(uuid) to authenticated;

set local role authenticated;

-- Usuário da APTO302
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário: pedidos/insumos/catálogo que vê',
  (select coalesce(string_agg(distinct o.codigo, ','), '—') from public.pedidos p join public.obras o on o.id = p.obra_id) || ' ' ||
  (select count(*) from public.pedidos) || '/' || (select count(*) from public.insumos) || '/' || (select count(*) from public.materiais);
with c as (insert into public.pedidos (obra_id, material_id, quantidade, frente, prioridade)
  values (md5('lqz:o-apto302')::uuid, md5('lqz:mat-areia')::uuid, 2.5, 'Varanda', 'Crítico') returning id)
insert into novo select id from c;
insert into resultado select 'usuário cria pedido na APTO302: histórico', count(*)::text || ' linha' from public.pedido_historico where pedido_id = (select id from novo);
do $$ begin
  insert into public.pedidos (obra_id, material_id, quantidade) values (md5('lqz:o-emlr')::uuid, md5('lqz:mat-areia')::uuid, 1);
  insert into resultado values ('usuário cria pedido na EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário cria pedido na EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pedidos (obra_id, material_id, quantidade, situacao) values (md5('lqz:o-apto302')::uuid, md5('lqz:mat-areia')::uuid, 1, 'Comprado');
  insert into resultado values ('usuário cria pedido já Comprado', 'PASSOU');
exception when others then insert into resultado values ('usuário cria pedido já Comprado', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pedidos set situacao = 'Comprado', fornecedor_id = md5('lqz:f-pedra')::uuid, previsao_entrega = '2026-12-20' where id = md5('lqz:pd1')::uuid;
  insert into resultado values ('usuário pula coluna (Solicitar → Comprado)', 'PASSOU');
exception when others then insert into resultado values ('usuário pula coluna (Solicitar → Comprado)', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pedidos set situacao = 'No almoxarifado' where id = md5('lqz:pd6')::uuid;
  insert into resultado values ('usuário recebe sem conferir', 'PASSOU');
exception when others then insert into resultado values ('usuário recebe sem conferir', 'RECUSADO: ' || sqlerrm); end $$;
update public.pedidos set situacao = 'Entregue na frente', frente = 'Banheiro' where id = md5('lqz:pd8')::uuid;
insert into resultado select 'entregar o tubo (lote 10, saldo 6): saída automática',
  (select string_agg(quantidade::numeric(10,2)::text, ',') from public.movimentos where pedido_id = md5('lqz:pd8')::uuid and tipo = 'Saída')
  || ' · saldo ' || (select privado.saldo_do_insumo(id)::numeric(10,2) from public.insumos where id = md5('lqz:in2')::uuid);
update public.pedidos set situacao = 'Em cotação' where id = (select id from novo);
update public.pedidos set situacao = 'Comprado', fornecedor_id = md5('lqz:f-pedra')::uuid, previsao_entrega = '2026-12-20' where id = (select id from novo);
update public.pedidos set situacao = 'No almoxarifado', qtd_recebida = 2, qtd_bate_nf = false, estado_ok = true where id = (select id from novo);
insert into resultado select 'areia chega na APTO302: insumo criado, entrada e histórico',
  (select count(*) from public.insumos where obra_id = md5('lqz:o-apto302')::uuid and material_id = md5('lqz:mat-areia')::uuid) || ' insumo · entrada ' ||
  (select string_agg(quantidade::numeric(10,2)::text, ',') from public.movimentos where pedido_id = (select id from novo)) || ' · ' ||
  (select string_agg(situacao, ' → ' order by created_at) from public.pedido_historico where pedido_id = (select id from novo));
do $$ begin
  insert into public.movimentos (obra_id, insumo_id, tipo, quantidade, frente, origem) values (md5('lqz:o-apto302')::uuid, md5('lqz:in1')::uuid, 'Saída', 20, 'Sala', 'Manual');
  insert into resultado values ('baixa manual de 20 no gesso (saldo 18)', 'PASSOU');
exception when others then insert into resultado values ('baixa manual de 20 no gesso (saldo 18)', 'RECUSADO: ' || sqlerrm); end $$;
insert into public.movimentos (obra_id, insumo_id, tipo, quantidade, frente, origem) values (md5('lqz:o-apto302')::uuid, md5('lqz:in1')::uuid, 'Saída', 5, 'Sala', 'Manual');
insert into resultado select 'baixa manual de 5 no gesso: saldo', privado.saldo_do_insumo(md5('lqz:in1')::uuid)::numeric(10,2)::text;
do $$ begin
  insert into public.movimentos (obra_id, insumo_id, tipo, quantidade, origem) values (md5('lqz:o-apto302')::uuid, md5('lqz:in1')::uuid, 'Entrada', 100, 'Manual');
  insert into resultado values ('usuário lança entrada à mão', 'PASSOU');
exception when others then insert into resultado values ('usuário lança entrada à mão', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.movimentos set quantidade = 1 where insumo_id = md5('lqz:in1')::uuid;
  insert into resultado values ('usuário edita movimento', 'PASSOU');
exception when others then insert into resultado values ('usuário edita movimento', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.pedido_historico (obra_id, pedido_id, situacao) values (md5('lqz:o-apto302')::uuid, md5('lqz:pd1')::uuid, 'Comprado');
  insert into resultado values ('usuário escreve no histórico à mão', 'PASSOU');
exception when others then insert into resultado values ('usuário escreve no histórico à mão', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pedidos set obra_id = md5('lqz:o-emlr')::uuid where id = md5('lqz:pd2')::uuid;
  insert into resultado values ('usuário leva pedido para a EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário leva pedido para a EMLR', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.pedidos set frente = 'X' where id = md5('lqz:pd12')::uuid returning 1)
insert into resultado select 'usuário mexe em pedido da EMLR', count(*)::text || ' linha' from u;
with u as (delete from public.pedidos where id = md5('lqz:pd2')::uuid returning 1)
insert into resultado select 'usuário apaga pedido', count(*)::text || ' linha' from u;
with u as (update public.insumos set saldo_minimo = 12 where id = md5('lqz:in1')::uuid returning 1)
insert into resultado select 'usuário muda saldo mínimo', count(*)::text || ' linha' from u;

-- Usuário com Materiais desligado
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000004","role":"authenticated"}', true);
insert into resultado select 'Materiais desligado: pedidos/catálogo que vê',
  (select count(*) from public.pedidos) || '/' || (select count(*) from public.materiais);

-- Usuário da EMLR: entrega a areia (lote 6, saldo 3,5)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000005","role":"authenticated"}', true);
update public.pedidos set situacao = 'Entregue na frente', frente = 'Muro' where id = md5('lqz:pd12')::uuid;
insert into resultado select 'EMLR: entregar a areia tira o que sobrou',
  (select string_agg(quantidade::numeric(10,2)::text, ',') from public.movimentos where pedido_id = md5('lqz:pd12')::uuid and tipo = 'Saída')
  || ' · saldo ' || (select privado.saldo_do_insumo(md5('lqz:in4')::uuid)::numeric(10,2));

-- Cliente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000006","role":"authenticated"}', true);
insert into resultado select 'cliente vê pedidos/insumos/movimentos/catálogo',
  (select count(*) from public.pedidos) || '/' || (select count(*) from public.insumos) || '/' ||
  (select count(*) from public.movimentos) || '/' || (select count(*) from public.materiais);

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000002","role":"authenticated"}', true);
with u as (delete from public.pedidos where id = md5('lqz:pd1')::uuid returning 1)
insert into resultado select 'gerente apaga pedido sem estoque', count(*)::text || ' linha' from u;
do $$ begin
  delete from public.pedidos where id = md5('lqz:pd9')::uuid;
  insert into resultado values ('gerente apaga pedido que já mexeu no estoque', 'PASSOU');
exception when others then insert into resultado values ('gerente apaga pedido que já mexeu no estoque', 'RECUSADO: ' || sqlerrm); end $$;

-- Travas da revisão: o pedido só muda ao passar de coluna; baixa com data futura; autor fixo.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000003","role":"authenticated"}', true);
do $$ begin
  update public.pedidos set qtd_recebida = 20 where id = md5('lqz:pd7')::uuid;
  insert into resultado values ('usuário muda o recebido depois de receber', 'PASSOU');
exception when others then insert into resultado values ('usuário muda o recebido depois de receber', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pedidos set situacao = 'Em cotação', quantidade = 99 where id = md5('lqz:pd2')::uuid;
  insert into resultado values ('usuário move e muda a quantidade junto', 'PASSOU');
exception when others then insert into resultado values ('usuário move e muda a quantidade junto', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.pedidos set created_by = '00000000-0000-4000-b000-000000000003' where id = md5('lqz:pd2')::uuid;
  insert into resultado values ('usuário troca o autor do pedido', 'PASSOU');
exception when others then insert into resultado values ('usuário troca o autor do pedido', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.movimentos (obra_id, insumo_id, tipo, quantidade, data, frente, origem) values (md5('lqz:o-apto302')::uuid, md5('lqz:in1')::uuid, 'Saída', 1, privado.hoje() + 1, 'Sala', 'Manual');
  insert into resultado values ('baixa com data de amanhã', 'PASSOU');
exception when others then insert into resultado values ('baixa com data de amanhã', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.pedidos set situacao = 'Em cotação' where id = md5('lqz:pd2')::uuid returning 1)
insert into resultado select 'usuário move pedido normal (Solicitar → Em cotação)', count(*)::text || ' linha' from u;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000002","role":"authenticated"}', true);
with u as (update public.pedidos set previsao_entrega = '2026-12-30' where id = md5('lqz:pd6')::uuid returning 1)
insert into resultado select 'gerente corrige a previsão sem mover', count(*)::text || ' linha' from u;

select * from resultado;
rollback;
