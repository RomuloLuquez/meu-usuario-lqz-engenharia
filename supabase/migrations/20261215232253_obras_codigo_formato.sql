-- Código da obra: o banco também confere o formato (até 20 letras, números ou hífen, sem espaço nem acento),
-- a mesma regra da tela (errosDaObra em src/lib/obras.js). Achado da revisão de código de 15/12/2026.
create or replace function privado.travar_obra()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.codigo := upper(regexp_replace(coalesce(new.codigo, ''), '^\s+|\s+$', '', 'g'));
  new.nome := regexp_replace(coalesce(new.nome, ''), '^\s+|\s+$', '', 'g');
  new.contratante := regexp_replace(coalesce(new.contratante, ''), '^\s+|\s+$', '', 'g');
  new.endereco := nullif(regexp_replace(coalesce(new.endereco, ''), '^\s+|\s+$', '', 'g'), '');
  if new.codigo = '' then raise exception 'Dê um código para a obra.' using errcode = '23514'; end if;
  if new.codigo !~ '^[A-Z0-9][A-Z0-9-]{0,19}$' then
    raise exception 'Código da obra: até 20 letras, números ou hífen, sem espaço nem acento.' using errcode = '23514';
  end if;
  if new.nome = '' then raise exception 'Dê o nome da obra.' using errcode = '23514'; end if;
  if new.contratante = '' then raise exception 'Diga quem contratou a obra.' using errcode = '23514'; end if;
  if tg_op = 'INSERT' then
    new.percentual_avanco := 0;
    if auth.uid() is not null then new.created_by := auth.uid(); end if;
  else
    new.percentual_avanco := old.percentual_avanco;
    if new.created_by is distinct from old.created_by then
      raise exception 'A obra não muda de autor.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
revoke all on function privado.travar_obra() from public, anon, authenticated;
