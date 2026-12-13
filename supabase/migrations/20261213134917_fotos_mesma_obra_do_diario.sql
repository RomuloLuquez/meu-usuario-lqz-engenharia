-- A foto e o diário dela são sempre da mesma obra. Antes, o banco aceitava uma foto da obra A
-- ligada a um diário da obra B (pela API, direto), e o diário da B contava uma foto a mais.
-- A ligação passa a ser pelo par (diário, obra). Fica UMA ligação fotos → diarios só, porque
-- a contagem fotos(count) da lista de diários precisa de um caminho único entre as tabelas.
alter table public.diarios add constraint diarios_id_obra_key unique (id, obra_id);
alter table public.fotos drop constraint fotos_diario_id_fkey;
alter table public.fotos add constraint fotos_diario_mesma_obra_fkey
  foreign key (diario_id, obra_id) references public.diarios (id, obra_id) on delete cascade;
