-- O projeto nasceu liberando tabela nova para quem não fez login (anon).
-- Aqui nada é para anon: tira o que foi dado e impede que as próximas nasçam abertas.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke all on functions from anon;
-- Também não liberar sozinho para authenticated: cada tabela nova escreve o seu GRANT.
alter default privileges for role postgres in schema public revoke all on tables from authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from authenticated;
