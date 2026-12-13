-- Fecha a leitura dos arquivos de foto. Quem enviou só lê o próprio arquivo enquanto ele ainda
-- não tem linha em public.fotos (envio que falhou no meio, para poder apagar) e enquanto ainda
-- pode enviar naquela obra. Quem saiu da obra não abre mais o que enviou lá.
drop policy "fotos (arquivo): ver" on storage.objects;
create policy "fotos (arquivo): ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (
    exists (select 1 from public.fotos f where f.caminho = name)
    or (owner_id = (select auth.uid())::text and not exists (select 1 from public.fotos f where f.caminho = name)
        and (select privado.envio_foto(privado.obra_da_pasta(name))))
    or ((select privado.vejo_obra(privado.obra_da_pasta(name))) and (select privado.meu_papel()) in ('admin_master', 'gerente'))));
