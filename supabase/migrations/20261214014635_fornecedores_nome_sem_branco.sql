-- Nome do fornecedor: tira qualquer espaço em branco das pontas (espaço, tabulação, quebra de linha).
create or replace function privado.travar_fornecedor()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.nome := regexp_replace(coalesce(new.nome, ''), '^\s+|\s+$', '', 'g');
  if new.nome = '' then
    raise exception 'Dê o nome do fornecedor.' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.created_by is distinct from old.created_by then
    raise exception 'O fornecedor não muda de autor.' using errcode = '42501';
  end if;
  return new;
end $$;
