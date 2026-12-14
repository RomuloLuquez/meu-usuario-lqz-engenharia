-- Fornecedores: cadastro COMPARTILHADO entre as obras (sem obra_id; decisão de 06/12/2026). Fase 4.
-- Regras do quadro "Quem pode o quê" (módulo Fornecedores; para o Usuário, só se o Admin mestre ligar):
--   ver a ficha completa (CNPJ, telefone, e-mail), criar e editar: Admin mestre, Gerente e Usuário com o módulo;
--   apagar: só a gestão, e só sem nada ligado (o banco recusa pela chave estrangeira). Cliente: nada.
-- Só o nome dos fornecedores, nas outras telas, continua vindo de public.nomes_dos_fornecedores().

create or replace function privado.vejo_fornecedores()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(privado.meu_papel() in ('admin_master', 'gerente', 'usuario') and privado.tenho_modulo('fornecedores', false), false)
$$;
revoke all on function privado.vejo_fornecedores() from public;
grant execute on function privado.vejo_fornecedores() to authenticated;

create policy "fornecedores: ver" on public.fornecedores for select to authenticated
  using ((select privado.vejo_fornecedores()));
create policy "fornecedores: criar" on public.fornecedores for insert to authenticated
  with check ((select privado.vejo_fornecedores()) and created_by = (select auth.uid()));
create policy "fornecedores: editar" on public.fornecedores for update to authenticated
  using ((select privado.vejo_fornecedores())) with check ((select privado.vejo_fornecedores()));
create policy "fornecedores: apagar" on public.fornecedores for delete to authenticated
  using ((select privado.vejo_fornecedores()) and (select privado.sou_gestao()));

-- Nome é obrigatório e sem espaço sobrando; o autor não muda.
create or replace function privado.travar_fornecedor()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.nome := trim(new.nome);
  if new.nome = '' then
    raise exception 'Dê o nome do fornecedor.' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.created_by is distinct from old.created_by then
    raise exception 'O fornecedor não muda de autor.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger fornecedores_travar before insert or update on public.fornecedores
  for each row execute function privado.travar_fornecedor();
