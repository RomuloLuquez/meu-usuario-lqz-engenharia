-- O dia padrão do movimento e do histórico é o de Brasília, não o do servidor (UTC).
-- Sem isto, depois das 21h a data padrão já seria "amanhã" e a trava de data futura recusaria.
alter table public.movimentos alter column data set default privado.hoje();
alter table public.pedido_historico alter column data set default privado.hoje();
