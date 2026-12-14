-- Teste de Fornecedores: cadastro compartilhado (Fase 4). Transação DESFEITA.
-- Rodar pelo MCP (execute_sql), sem o rollback do fim, e depois conferir que nada ficou.
-- Contas: gerente (2); usuário com o módulo Fornecedores (3); usuário sem (4, o padrão); cliente (5).
-- Exemplo: 9 fornecedores; "Gesso Fino Acabamentos" tem contrato de empreiteiro ligado.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
create temp table novo (id uuid) on commit drop;
grant all on novo to authenticated;
insert into auth.users (id, email, aud, role, instance_id)
  select ('00000000-0000-4000-c200-00000000000' || n)::uuid, 'forn' || n || '@teste.exemplo', 'authenticated', 'authenticated',
         '00000000-0000-0000-0000-000000000000' from generate_series(2, 5) n;
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-c200-000000000002';
update public.profiles set status = 'ativo', module_permissions = '{"fornecedores": true}' where id = '00000000-0000-4000-c200-000000000003';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-c200-000000000004';
update public.profiles set role = 'cliente', status = 'ativo' where id = '00000000-0000-4000-c200-000000000005';

set local role authenticated;

-- Quem vê
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c200-000000000004","role":"authenticated"}', true);
insert into resultado select 'usuário sem o módulo: fichas / só nomes',
  (select count(*) from public.fornecedores) || ' / ' || (select count(*) from public.nomes_dos_fornecedores());
do $$ begin
  insert into public.fornecedores (nome) values ('Sem módulo');
  insert into resultado values ('usuário sem o módulo cria', 'PASSOU');
exception when others then insert into resultado values ('usuário sem o módulo cria', 'RECUSADO: ' || sqlerrm); end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c200-000000000005","role":"authenticated"}', true);
insert into resultado select 'cliente: fichas / só nomes',
  (select count(*) from public.fornecedores) || ' / ' || (select count(*) from public.nomes_dos_fornecedores());

-- Usuário com o módulo
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c200-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário com o módulo vê fichas', count(*)::text || ' · com CNPJ: ' || count(documento) from public.fornecedores;
with c as (insert into public.fornecedores (nome, telefone) values ('  Vidraçaria Teste  ', '(00) 3333-0000') returning id)
insert into novo select id from c;
insert into resultado select 'usuário cria (nome com espaços)', '"' || nome || '"' from public.fornecedores where id = (select id from novo);
do $$ begin
  insert into public.fornecedores (nome) values (E' \n\t ');
  insert into resultado values ('criar com nome só de espaços e quebras de linha', 'PASSOU');
exception when others then insert into resultado values ('criar com nome só de espaços e quebras de linha', 'RECUSADO: ' || sqlerrm); end $$;
with u as (update public.fornecedores set email = 'vendas@vidro.exemplo' where id = (select id from novo) returning 1)
insert into resultado select 'usuário edita', count(*)::text || ' linha' from u;
do $$ begin
  update public.fornecedores set created_by = '00000000-0000-4000-c200-000000000002' where id = (select id from novo);
  insert into resultado values ('trocar o autor', 'PASSOU');
exception when others then insert into resultado values ('trocar o autor', 'RECUSADO: ' || sqlerrm); end $$;
with d as (delete from public.fornecedores where id = (select id from novo) returning 1)
insert into resultado select 'usuário apaga', count(*)::text || ' linha' from d;

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c200-000000000002","role":"authenticated"}', true);
do $$ begin
  delete from public.fornecedores where id = md5('lqz:f-gesso')::uuid;
  insert into resultado values ('gerente apaga fornecedor com contrato ligado', 'PASSOU');
exception when others then insert into resultado values ('gerente apaga fornecedor com contrato ligado', 'RECUSADO: ' || sqlerrm); end $$;
with d as (delete from public.fornecedores where id = (select id from novo) returning 1)
insert into resultado select 'gerente apaga fornecedor sem nada ligado', count(*)::text || ' linha' from d;

select * from resultado;
rollback;
