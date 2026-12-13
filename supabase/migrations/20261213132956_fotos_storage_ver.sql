-- Ajuste da leitura dos arquivos de foto. O Storage só apaga o que a pessoa consegue LER;
-- com a regra anterior (só quem vê a linha em public.fotos), a gestão não apagava o arquivo
-- depois de tirar a linha, e quem enviou não limpava um envio que falhou no meio.
-- Lê o arquivo: quem vê a linha da foto; quem enviou (owner); e Admin mestre e Gerente, nas obras que veem.
drop policy "fotos (arquivo): ver" on storage.objects;
create policy "fotos (arquivo): ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (
    exists (select 1 from public.fotos f where f.caminho = name)
    or owner_id = (select auth.uid())::text
    or ((select privado.vejo_obra(privado.obra_da_pasta(name))) and (select privado.meu_papel()) in ('admin_master', 'gerente'))));
