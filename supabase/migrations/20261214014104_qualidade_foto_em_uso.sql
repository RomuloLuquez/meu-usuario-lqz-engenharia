-- A foto da Qualidade que já está numa pendência, NC ou observação do Gemba é prova: só a gestão apaga.
-- Quem enviou apaga a própria foto só enquanto nenhuma linha a usa (envio que falhou no meio).
create or replace function privado.foto_da_qualidade_em_uso(p_caminho text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pendencias where foto_url = p_caminho or foto_evidencia_url = p_caminho)
      or exists (select 1 from public.nao_conformidades where fotos ? p_caminho)
      or exists (select 1 from public.gemba_observacoes where foto_url = p_caminho)
$$;
revoke all on function privado.foto_da_qualidade_em_uso(text) from public;
grant execute on function privado.foto_da_qualidade_em_uso(text) to authenticated;

drop policy "qualidade (arquivo): apagar" on storage.objects;
create policy "qualidade (arquivo): apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'qualidade' and (select privado.vejo_qualidade(privado.obra_da_pasta(name)))
    and ((select privado.sou_gestao())
         or (owner_id = (select auth.uid())::text and not privado.foto_da_qualidade_em_uso(name))));
