-- Medição: o quadro diz "editar só em Rascunho". Enviada só muda de situação (voltar a
-- Rascunho ou ser Aprovada); Aprovada ninguém mexe (já travado em privado.travar_medicao).
create or replace function privado.travar_medicao()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.situacao = 'Aprovada' then
    raise exception 'Medição aprovada não muda mais.' using errcode = '42501';
  end if;
  if old.situacao = 'Enviada' and (new.mes_referencia, new.created_by) is distinct from (old.mes_referencia, old.created_by) then
    raise exception 'Medição enviada só muda de situação; volte para Rascunho para editar.' using errcode = '42501';
  end if;
  return new;
end $$;
