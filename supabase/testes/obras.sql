-- Teste de quem vê qual obra (Fase 4 · Obras). Roda numa transação DESFEITA: nada fica gravado.
-- Rodar pelo MCP (execute_sql) depois de mexer em obras, membros ou nas funções privado.*.
-- Esperado: Usuário da APTO302 vê só APTO302 (1 obra, 0 linhas da EMLR), não se põe em obra, não lê a
-- equipe pela função; Gerente vê as 2, não põe gente em obra; pendente vê 0; Admin põe e tira.
begin;
create temp table resultado (teste text, deu text) on commit drop;
grant all on resultado to authenticated;
insert into auth.users (id, email, aud, role, instance_id) values
 ('00000000-0000-4000-b000-000000000001', 'admin@teste.exemplo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
 ('00000000-0000-4000-b000-000000000002', 'gerente@teste.exemplo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
 ('00000000-0000-4000-b000-000000000003', 'usuario@teste.exemplo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
 ('00000000-0000-4000-b000-000000000004', 'pendente@teste.exemplo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
update public.profiles set role = 'admin_master', status = 'ativo' where id = '00000000-0000-4000-b000-000000000001';
update public.profiles set role = 'gerente', status = 'ativo' where id = '00000000-0000-4000-b000-000000000002';
update public.profiles set status = 'ativo' where id = '00000000-0000-4000-b000-000000000003';
insert into public.membros (obra_id, profile_id)
  select id, '00000000-0000-4000-b000-000000000003' from public.obras where codigo = 'APTO302';

set local role authenticated;
-- Usuário da APTO302
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000003","role":"authenticated"}', true);
insert into resultado select 'usuário vê quais obras', string_agg(codigo, ', ' order by codigo) from public.obras;
insert into resultado select 'usuário lê a EMLR pelo id', count(*)::text from public.obras where codigo = 'EMLR';
insert into resultado select 'usuário vê quantas linhas de membros', count(*)::text from public.membros;
insert into resultado select 'usuário lê equipe pela função', count(*)::text
  from public.equipe_da_obra((select id from public.obras where codigo = 'APTO302'));
do $$ begin
  insert into public.membros (obra_id, profile_id)
    select id, '00000000-0000-4000-b000-000000000003' from public.obras where codigo = 'APTO302';
  insert into resultado values ('usuário se põe em obra', 'PASSOU');
exception when others then insert into resultado values ('usuário se põe em obra', 'RECUSADO: ' || sqlerrm); end $$;
do $$ begin
  update public.obras set nome = 'x' where codigo = 'APTO302';
  insert into resultado values ('usuário edita obra', 'linhas: ' || (select count(*) from public.obras where nome = 'x'));
exception when others then insert into resultado values ('usuário edita obra', 'RECUSADO: ' || sqlerrm); end $$;

-- Gerente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000002","role":"authenticated"}', true);
insert into resultado select 'gerente vê quais obras', string_agg(codigo, ', ' order by codigo) from public.obras;
insert into resultado select 'gerente lê equipe da APTO302', count(*)::text
  from public.equipe_da_obra((select id from public.obras where codigo = 'APTO302'));
do $$ begin
  insert into public.membros (obra_id, profile_id)
    select id, '00000000-0000-4000-b000-000000000003' from public.obras where codigo = 'EMLR';
  insert into resultado values ('gerente põe gente em obra', 'PASSOU');
exception when others then insert into resultado values ('gerente põe gente em obra', 'RECUSADO: ' || sqlerrm); end $$;

-- Pendente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000004","role":"authenticated"}', true);
insert into resultado select 'pendente vê quantas obras', count(*)::text from public.obras;

-- Admin
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-000000000001","role":"authenticated"}', true);
do $$ begin
  insert into public.membros (obra_id, profile_id)
    select id, '00000000-0000-4000-b000-000000000003' from public.obras where codigo = 'EMLR';
  delete from public.membros where profile_id = '00000000-0000-4000-b000-000000000003'
    and obra_id = (select id from public.obras where codigo = 'APTO302');
  insert into resultado values ('admin põe na EMLR e tira da APTO302', 'obras do usuário: ' ||
    (select string_agg(o.codigo, ', ') from public.membros m join public.obras o on o.id = m.obra_id
     where m.profile_id = '00000000-0000-4000-b000-000000000003'));
exception when others then insert into resultado values ('admin põe e tira', 'RECUSADO: ' || sqlerrm); end $$;
reset role;
select * from resultado;
rollback;
