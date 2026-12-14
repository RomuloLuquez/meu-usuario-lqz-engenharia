-- Fase 5: tira do app o que ele nunca usa.
-- 1) TRUNCATE ignora a RLS; REFERENCES e TRIGGER não servem ao app. O app fica só com ler/gravar/apagar.
do $$
declare t record;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('revoke truncate, references, trigger on public.%I from authenticated, anon', t.relname);
  end loop;
end $$;

-- 2) As funções de apoio do schema privado deixam de valer para "qualquer um" (public);
--    quem usa nas regras (o app logado) recebe por escrito. Gatilho dispara sem essa permissão.
grant execute on function privado.sou_gestao() to authenticated;
grant execute on function privado.hoje() to authenticated;
grant execute on function privado.obra_da_pasta(text) to authenticated;
revoke execute on all functions in schema privado from public, anon;
revoke execute on function public.tocar_updated_at() from public, anon;
