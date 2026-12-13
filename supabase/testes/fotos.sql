-- Teste das fotos (Fase 4b): linha em public.fotos e arquivo no bucket "fotos".
-- Roda numa transação DESFEITA: nada fica gravado. Rodar pelo MCP (execute_sql).
-- Contas: admin (1), gerente (2), usuário da APTO302 (3), cliente da APTO302 (4).
-- A = APTO302, B = EMLR, pelos ids do seed (md5('lqz:o-...')): o usuário não enxerga a EMLR,
-- então buscar o id dela pela tabela obras viria vazio e não provaria nada.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-d000-00000000000' || n)::uuid, 'foto' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(1, 4) n;
update public.profiles set role = 'admin_master', status = 'ativo' where id = '00000000-0000-4000-d000-000000000001';
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-d000-000000000002';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-d000-000000000003';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-d000-000000000004';
insert into public.membros (obra_id, profile_id) values
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-d000-000000000003'),
  (md5('lqz:o-apto302')::uuid, '00000000-0000-4000-d000-000000000004');


-- Foto de uma obra presa a diário de outra: a chave (diário, obra) recusa, para qualquer um.
do $$ begin
  insert into public.fotos (obra_id, diario_id, caminho)
    select md5('lqz:o-apto302')::uuid, d.id, md5('lqz:o-apto302')::uuid || '/2026-12/y.jpg'
    from public.diarios d where d.obra_id = md5('lqz:o-emlr')::uuid limit 1;
  insert into resultado values ('foto da APTO302 em diário da EMLR', 'PASSOU');
exception when others then insert into resultado values ('foto da APTO302 em diário da EMLR', 'RECUSADO: ' || sqlerrm); end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000003","role":"authenticated"}', true);
do $$ begin
  insert into storage.objects (bucket_id, name, owner_id) values ('fotos', md5('lqz:o-apto302')::uuid || '/2026-12/teste-a.jpg', '00000000-0000-4000-d000-000000000003');
  insert into resultado values ('usuário envia arquivo na APTO302', 'PASSOU');
exception when others then insert into resultado values ('usuário envia arquivo na APTO302', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into storage.objects (bucket_id, name, owner_id) values ('fotos', md5('lqz:o-emlr')::uuid || '/2026-12/teste-b.jpg', '00000000-0000-4000-d000-000000000003');
  insert into resultado values ('usuário envia arquivo na EMLR', 'PASSOU');
exception when others then insert into resultado values ('usuário envia arquivo na EMLR', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into storage.objects (bucket_id, name, owner_id) values ('fotos', 'sem-obra/teste.jpg', '00000000-0000-4000-d000-000000000003');
  insert into resultado values ('usuário envia arquivo fora de pasta de obra', 'PASSOU');
exception when others then insert into resultado values ('usuário envia arquivo fora de pasta de obra', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.fotos (id, obra_id, diario_id, caminho, legenda)
    select '00000000-0000-4000-d100-000000000001', md5('lqz:o-apto302')::uuid, d.id, md5('lqz:o-apto302')::uuid || '/2026-12/teste-a.jpg', 'Teste'
    from public.diarios d where d.obra_id = md5('lqz:o-apto302')::uuid order by d.data desc limit 1;
  insert into resultado values ('usuário grava a linha da foto', (select count(*) from public.fotos where id = '00000000-0000-4000-d100-000000000001')::text || ' linha');
exception when others then insert into resultado values ('usuário grava a linha da foto', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.fotos (obra_id, caminho, legenda, visivel_cliente)
    values (md5('lqz:o-apto302')::uuid, md5('lqz:o-apto302')::uuid || '/2026-12/x.jpg', 'x', true);
  insert into resultado values ('foto já nasce liberada ao cliente', 'PASSOU');
exception when others then insert into resultado values ('foto já nasce liberada ao cliente', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  insert into public.fotos (obra_id, caminho, legenda)
    values (md5('lqz:o-apto302')::uuid, md5('lqz:o-emlr')::uuid || '/2026-12/x.jpg', 'x');
  insert into resultado values ('linha da APTO302 apontando arquivo da EMLR', 'PASSOU');
exception when others then insert into resultado values ('linha da APTO302 apontando arquivo da EMLR', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.fotos set legenda = 'Nova legenda' where id = '00000000-0000-4000-d100-000000000001' returning 1)
insert into resultado select 'usuário muda a legenda', count(*)::text || ' linha' from u;
do $$ begin
  update public.fotos set visivel_cliente = true where id = '00000000-0000-4000-d100-000000000001';
  insert into resultado values ('usuário libera ao cliente', 'PASSOU');
exception when others then insert into resultado values ('usuário libera ao cliente', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.fotos set obra_id = md5('lqz:o-emlr')::uuid where id = '00000000-0000-4000-d100-000000000001';
  insert into resultado values ('usuário muda a foto de obra', 'PASSOU');
exception when others then insert into resultado values ('usuário muda a foto de obra', 'RECUSADO: ' || sqlerrm); end $$;
with u as (delete from public.fotos where id = '00000000-0000-4000-d100-000000000001' returning 1)
insert into resultado select 'usuário apaga a foto', count(*)::text || ' linha' from u;
insert into resultado select 'usuário lê arquivos da EMLR', count(*)::text from storage.objects where name like md5('lqz:o-emlr')::uuid || '/%';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000004","role":"authenticated"}', true);
insert into resultado select 'cliente vê a foto nova (escondida)', count(*)::text from public.fotos where id = '00000000-0000-4000-d100-000000000001';
insert into resultado select 'cliente abre o arquivo escondido', count(*)::text from storage.objects where name like '%/teste-a.jpg';
do $$ begin
  insert into storage.objects (bucket_id, name, owner_id) values ('fotos', md5('lqz:o-apto302')::uuid || '/2026-12/cliente.jpg', '00000000-0000-4000-d000-000000000004');
  insert into resultado values ('cliente envia foto', 'PASSOU');
exception when others then insert into resultado values ('cliente envia foto', 'RECUSADO: ' || sqlerrm); end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000002","role":"authenticated"}', true);
with u as (update public.fotos set visivel_cliente = true where id = '00000000-0000-4000-d100-000000000001' returning 1)
insert into resultado select 'gerente libera ao cliente', count(*)::text || ' linha' from u;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000004","role":"authenticated"}', true);
insert into resultado select 'cliente vê a foto depois de liberada', count(*)::text from public.fotos where id = '00000000-0000-4000-d100-000000000001';
insert into resultado select 'cliente abre o arquivo liberado', count(*)::text from storage.objects where name like '%/teste-a.jpg';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-d000-000000000002","role":"authenticated"}', true);
with u as (delete from public.fotos where id = '00000000-0000-4000-d100-000000000001' returning 1)
insert into resultado select 'gerente apaga a foto', count(*)::text || ' linha' from u;
-- O SQL não apaga arquivo do Storage (só a API dele). A API só apaga o que a pessoa enxerga:
-- conferimos que o gerente ainda enxerga o arquivo depois de tirar a linha.
insert into resultado select 'gerente enxerga o arquivo para apagar', count(*)::text from storage.objects where name like '%/teste-a.jpg';
reset role;
select * from resultado;
rollback;
