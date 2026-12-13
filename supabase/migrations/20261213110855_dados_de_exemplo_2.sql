-- Dados de exemplo (fictícios), parte 2 de 3: as duas obras do protótipo, APTO302 e EMLR.
-- x('o-apto302') vira sempre o mesmo uuid; pessoas não entram (quem lançou fica vazio).
create function public.x(t text) returns uuid language sql immutable set search_path = '' as $$ select md5('lqz:' || t)::uuid $$;

insert into public.atividades (id, obra_id, semana_inicio, servico_id, descricao, responsavel, dia_previsto, situacao, motivo) values
  (x('a1'), x('o-apto302'), '2026-12-07', null, 'Massa corrida na sala e cozinha', 'Equipe do Zé', '2026-12-07', 'Concluída', null),
  (x('a2'), x('o-apto302'), '2026-12-07', null, 'Gesso no teto da sala', 'Gesso Fino', '2026-12-10', 'Concluída', null),
  (x('a3'), x('o-apto302'), '2026-12-07', null, 'Instalar tomadas da cozinha', 'Elétrica', '2026-12-12', 'Planejada', null),
  (x('a4'), x('o-apto302'), '2026-12-07', null, 'Primeira demão na suíte', 'Equipe do Zé', '2026-12-12', 'Planejada', null),
  (x('a-s8-1'), x('o-apto302'), '2026-10-12', null, 'Contrapiso da sala', 'Equipe do Zé', '2026-10-12', 'Concluída', null),
  (x('a-s8-2'), x('o-apto302'), '2026-10-12', null, 'Chapisco da cozinha', 'Equipe do Zé', '2026-10-13', 'Não feita', 'chuva'),
  (x('a-s8-3'), x('o-apto302'), '2026-10-12', null, 'Retirar azulejo da área de serviço', 'Serventes', '2026-10-14', 'Concluída', null),
  (x('a-s8-4'), x('o-apto302'), '2026-10-12', null, 'Rasgos para a fiação da sala', 'Elétrica', '2026-10-15', 'Não feita', 'faltou mão de obra'),
  (x('a-s8-5'), x('o-apto302'), '2026-10-12', null, 'Subir blocos para a área de serviço', 'Serventes', '2026-10-16', 'Não feita', 'material não chegou'),
  (x('a-s7-1'), x('o-apto302'), '2026-10-19', null, 'Contrapiso da área de serviço', 'Equipe do Zé', '2026-10-19', 'Concluída', null),
  (x('a-s7-2'), x('o-apto302'), '2026-10-19', null, 'Chapisco da cozinha', 'Equipe do Zé', '2026-10-20', 'Não feita', 'chuva'),
  (x('a-s7-3'), x('o-apto302'), '2026-10-19', null, 'Retirar entulho pelo elevador', 'Serventes', '2026-10-21', 'Não feita', 'aguardando liberação do síndico'),
  (x('a-s7-4'), x('o-apto302'), '2026-10-19', null, 'Rasgos para a fiação da sala', 'Elétrica', '2026-10-22', 'Concluída', null),
  (x('a-s6-1'), x('o-apto302'), '2026-10-26', null, 'Estrutura do drywall da sala', 'Drywall Prumo Certo', '2026-10-26', 'Concluída', null),
  (x('a-s6-2'), x('o-apto302'), '2026-10-26', null, 'Chapisco da cozinha', 'Equipe do Zé', '2026-10-27', 'Concluída', null),
  (x('a-s6-3'), x('o-apto302'), '2026-10-26', null, 'Reboco da parede da pia', 'Equipe do Zé', '2026-10-28', 'Não feita', 'chuva'),
  (x('a-s6-4'), x('o-apto302'), '2026-10-26', null, 'Passar eletrodutos da sala', 'Elétrica', '2026-10-29', 'Concluída', null),
  (x('a-s6-5'), x('o-apto302'), '2026-10-26', null, 'Placas de drywall do quarto 1', 'Drywall Prumo Certo', '2026-10-30', 'Não feita', 'material não chegou'),
  (x('a-s5-1'), x('o-apto302'), '2026-11-02', null, 'Reboco da parede da pia', 'Equipe do Zé', '2026-11-02', 'Concluída', null),
  (x('a-s5-2'), x('o-apto302'), '2026-11-02', null, 'Placas de drywall do quarto 1', 'Drywall Prumo Certo', '2026-11-03', 'Concluída', null),
  (x('a-s5-3'), x('o-apto302'), '2026-11-02', null, 'Furar a laje para o ralo', 'Hidráulica Gota', '2026-11-04', 'Não feita', 'equipamento quebrado'),
  (x('a-s5-4'), x('o-apto302'), '2026-11-02', null, 'Passar eletrodutos dos quartos', 'Elétrica', '2026-11-05', 'Concluída', null),
  (x('a-s5-5'), x('o-apto302'), '2026-11-02', null, 'Juntas do drywall da sala', 'Drywall Prumo Certo', '2026-11-06', 'Não feita', 'faltou mão de obra'),
  (x('a-s4-1'), x('o-apto302'), '2026-11-09', null, 'Juntas do drywall da sala', 'Drywall Prumo Certo', '2026-11-09', 'Concluída', null),
  (x('a-s4-2'), x('o-apto302'), '2026-11-09', null, 'Furar a laje para o ralo', 'Hidráulica Gota', '2026-11-09', 'Concluída', null),
  (x('a-s4-3'), x('o-apto302'), '2026-11-09', null, 'Reboco da cozinha, parede do fogão', 'Equipe do Zé', '2026-11-10', 'Não feita', 'chuva'),
  (x('a-s4-4'), x('o-apto302'), '2026-11-09', null, 'Sanca de gesso da sala', 'Gesso Fino', '2026-11-11', 'Concluída', null),
  (x('a-s4-5'), x('o-apto302'), '2026-11-09', null, 'Passar fiação da sala', 'Elétrica', '2026-11-12', 'Concluída', null),
  (x('a-s4-6'), x('o-apto302'), '2026-11-09', null, 'Teste do ramal da cozinha', 'Hidráulica Gota', '2026-11-13', 'Não feita', 'serviço anterior atrasou'),
  (x('a-s3-1'), x('o-apto302'), '2026-11-16', null, 'Reboco da cozinha, parede do fogão', 'Equipe do Zé', '2026-11-16', 'Concluída', null),
  (x('a-s3-2'), x('o-apto302'), '2026-11-16', null, 'Pontos de água da cozinha', 'Hidráulica Gota', '2026-11-17', 'Concluída', null),
  (x('a-s3-3'), x('o-apto302'), '2026-11-16', null, 'Placas de drywall do quarto 2', 'Drywall Prumo Certo', '2026-11-18', 'Não feita', 'material não chegou'),
  (x('a-s3-4'), x('o-apto302'), '2026-11-16', null, 'Passar fiação dos quartos', 'Elétrica', '2026-11-19', 'Concluída', null),
  (x('a-s2-1'), x('o-apto302'), '2026-11-23', null, 'Placas de drywall do quarto 2', 'Drywall Prumo Certo', '2026-11-23', 'Concluída', null),
  (x('a-s2-2'), x('o-apto302'), '2026-11-23', null, 'Juntas do drywall do quarto 2', 'Drywall Prumo Certo', '2026-11-25', 'Concluída', null),
  (x('a-s2-3'), x('o-apto302'), '2026-11-23', null, 'Reboco das paredes da cozinha', 'Equipe do Zé', '2026-11-24', 'Concluída', null),
  (x('a-s2-4'), x('o-apto302'), '2026-11-23', null, 'Subir o porcelanato pelo elevador', 'Serventes', '2026-11-26', 'Não feita', 'aguardando liberação do síndico'),
  (x('a-s2-5'), x('o-apto302'), '2026-11-23', null, 'Forro de gesso da cozinha', 'Gesso Fino', '2026-11-27', 'Concluída', null),
  (x('a-s1-1'), x('o-apto302'), '2026-11-30', null, 'Lixar paredes da suíte', 'Equipe do Zé', '2026-11-30', 'Concluída', null),
  (x('a-s1-2'), x('o-apto302'), '2026-11-30', null, 'Regularizar contrapiso da área de serviço', 'Equipe do Zé', '2026-12-01', 'Concluída', null),
  (x('a-s1-3'), x('o-apto302'), '2026-11-30', null, 'Vedar a janela da sala', 'Equipe do Zé', '2026-12-02', 'Não feita', 'chuva'),
  (x('a-s1-4'), x('o-apto302'), '2026-11-30', null, 'Fiação nova da cozinha', 'Elétrica', '2026-12-03', 'Concluída', null),
  (x('a-s1-5'), x('o-apto302'), '2026-11-30', null, 'Retirar revestimento do banheiro social', 'Serventes', '2026-12-04', 'Concluída', null),
  (x('a5'), x('o-emlr'), '2026-12-07', x('s2'), 'Telhado bloco B — terminar madeiramento', 'Equipe do telhado', '2026-12-08', 'Concluída', null),
  (x('a6'), x('o-emlr'), '2026-12-07', x('s3'), 'Pintura salas 1 a 4', 'Pintores', '2026-12-10', 'Em andamento', null),
  (x('a7'), x('o-emlr'), '2026-12-07', x('s4'), 'Fiação do bloco A', 'Elétrica', '2026-12-09', 'Não feita', 'material não chegou'),
  (x('a8'), x('o-emlr'), '2026-12-07', x('s6'), 'Limpeza do pátio', 'Serventes', '2026-12-11', 'Planejada', null);

insert into public.eap_atividades (id, obra_id, pai_id, ordem, titulo, inicio, fim, percentual, situacao, responsavel, servico_id, motivo, arquivada) values
  (x('p1'), x('o-apto302'), null, 1, 'Demolição', '2026-11-23', '2026-11-27', 100, 'Concluída', null, null, null, false),
  (x('p1a'), x('o-apto302'), x('p1'), 1, 'Retirar revestimento e piso da cozinha', '2026-11-23', '2026-11-27', 100, 'Concluída', 'Equipe do Zé', null, null, false),
  (x('p2'), x('o-apto302'), null, 2, 'Hidráulica', '2026-12-04', '2026-12-09', 60, 'Em andamento', null, null, null, false),
  (x('p2a'), x('o-apto302'), x('p2'), 1, 'Pontos de água da cozinha', '2026-12-04', '2026-12-08', 100, 'Concluída', 'Hidráulica Silva', null, null, false),
  (x('p2b'), x('o-apto302'), x('p2'), 2, 'Teste de estanqueidade', '2026-12-09', '2026-12-09', 0, 'Planejada', 'Hidráulica Silva', null, null, false),
  (x('p3'), x('o-apto302'), null, 3, 'Elétrica', '2026-12-04', '2026-12-11', 40, 'Em andamento', null, null, null, false),
  (x('p3a'), x('o-apto302'), x('p3'), 1, 'Passar fiação nova', '2026-12-04', '2026-12-11', 60, 'Em andamento', 'Elétrica', null, null, false),
  (x('p3b'), x('o-apto302'), x('p3'), 2, 'Instalar tomadas da cozinha', '2026-12-10', '2026-12-11', 0, 'Planejada', 'Elétrica', null, null, false),
  (x('p4'), x('o-apto302'), null, 4, 'Reboco', '2026-11-30', '2026-12-07', 85, 'Em andamento', null, null, null, false),
  (x('p4a'), x('o-apto302'), x('p4'), 1, 'Regularizar contrapiso da sala', '2026-11-30', '2026-12-04', 70, 'Em andamento', 'Equipe do Zé', null, null, false),
  (x('p4b'), x('o-apto302'), x('p4'), 2, 'Reboco das paredes da cozinha', '2026-12-03', '2026-12-07', 100, 'Concluída', 'Equipe do Zé', null, null, false),
  (x('p5'), x('o-apto302'), null, 5, 'Acabamento', '2026-12-14', '2026-12-23', 0, 'Planejada', null, null, null, false),
  (x('p5a'), x('o-apto302'), x('p5'), 1, 'Assentar porcelanato da cozinha', '2026-12-14', '2026-12-18', 0, 'Planejada', 'Equipe do Zé', null, null, false),
  (x('p8'), x('o-apto302'), null, 6, 'Forro e drywall', '2026-10-26', '2026-12-28', 60, 'Em andamento', null, null, null, false),
  (x('p8a'), x('o-apto302'), x('p8'), 1, 'Paredes de drywall da sala e dos quartos', '2026-10-26', '2026-11-30', 80, 'Em andamento', 'Drywall Prumo Certo', null, null, false),
  (x('p8b'), x('o-apto302'), x('p8'), 2, 'Forro e sancas de gesso', '2026-11-09', '2026-12-28', 40, 'Em andamento', 'Gesso Fino', null, null, false),
  (x('p6'), x('o-emlr'), null, 1, 'Cobertura', '2026-12-03', '2026-12-16', 70, 'Em andamento', null, x('s2'), null, false),
  (x('p6a'), x('o-emlr'), x('p6'), 1, 'Telhas do bloco B', '2026-12-07', '2026-12-11', 30, 'Em andamento', 'Equipe do telhado', x('s2'), null, false),
  (x('p7'), x('o-emlr'), null, 2, 'Quadro elétrico do bloco A', '2026-12-08', '2026-12-10', 0, 'Planejada', 'Elétrica', x('s4'), null, false);

insert into public.obras_calendario (id, obra_id, dias, feriados) values
  (x('cal1'), x('o-emlr'), '[1,2,3,4,5,6]'::jsonb, '["2026-12-08"]'::jsonb);

insert into public.restricoes (id, obra_id, atividade_id, descricao, tipo, prazo, responsavel, semana_inicio, resolvida) values
  (x('r1'), x('o-apto302'), x('p2b'), 'Alugar bomba de teste de pressão', 'Equipamento', '2026-12-08', 'Ricardo Alves', '2026-12-07', false),
  (x('r2'), x('o-apto302'), x('p3b'), 'Tomadas 20 A não chegaram', 'Material', '2026-12-09', 'Josué Pereira', '2026-12-07', false),
  (x('r3'), x('o-apto302'), x('p5a'), 'Cliente escolher o porcelanato', 'Projeto', '2026-12-11', 'Ricardo Alves', '2026-12-14', false),
  (x('r4'), x('o-apto302'), x('p4b'), 'Liberar elevador de carga com o síndico', 'Logística', '2026-12-02', 'Josué Pereira', '2026-11-30', true),
  (x('r6'), x('o-apto302'), x('p4a'), 'Equipe do contrapiso só volta depois de outra obra', 'Mão de Obra', '2026-12-04', 'Ricardo Alves', '2026-11-30', false),
  (x('r7'), x('o-apto302'), x('p3b'), 'Desligar o disjuntor geral com o síndico avisado', 'Segurança', '2026-12-16', 'Josué Pereira', '2026-12-21', false),
  (x('r5'), x('o-emlr'), x('p7'), 'Projeto do quadro sem aprovação da prefeitura', 'Projeto', '2026-12-08', 'Camila Duarte', '2026-12-07', false);

insert into public.medicoes (id, obra_id, mes_referencia, situacao) values
  (x('md1'), x('o-emlr'), '2026-09-01', 'Aprovada'),
  (x('md2'), x('o-emlr'), '2026-10-01', 'Aprovada'),
  (x('md3'), x('o-emlr'), '2026-11-01', 'Enviada'),
  (x('md4'), x('o-emlr'), '2026-12-01', 'Rascunho');

insert into public.materiais (id, nome, unidade, categoria) values
  (x('mat-cimento'), 'Cimento CP II 50 kg', 'saco', 'Grosso'),
  (x('mat-areia'), 'Areia média', 'm³', 'Grosso'),
  (x('mat-brita'), 'Brita 1', 'm³', 'Grosso'),
  (x('mat-bloco'), 'Bloco cerâmico 9×19×19', 'milheiro', 'Grosso'),
  (x('mat-argamassa'), 'Argamassa AC-III 20 kg', 'saco', 'Grosso'),
  (x('mat-gesso'), 'Placa de gesso acartonado', 'placa', 'Acabamento'),
  (x('mat-porcelanato'), 'Porcelanato 60×60', 'm²', 'Acabamento'),
  (x('mat-rejunte'), 'Rejunte flexível', 'kg', 'Acabamento'),
  (x('mat-tinta'), 'Tinta acrílica fosca 18 L', 'lata', 'Acabamento'),
  (x('mat-massa'), 'Massa corrida 25 kg', 'balde', 'Acabamento'),
  (x('mat-cabo'), 'Cabo flexível 2,5 mm (100 m)', 'rolo', 'Instalações'),
  (x('mat-tubo'), 'Tubo PVC soldável 25 mm', 'barra', 'Instalações');

insert into public.pedidos (id, obra_id, material_id, quantidade, frente, prioridade, situacao, fornecedor_id, previsao_entrega, qtd_recebida, qtd_bate_nf, estado_ok, avarias, observacao_recebimento) values
  (x('pd1'), x('o-apto302'), x('mat-porcelanato'), 42, 'Banheiro social', 'Crítico', 'Solicitar', null, null, null, null, null, null, null),
  (x('pd2'), x('o-apto302'), x('mat-rejunte'), 8, 'Banheiro social', 'Normal', 'Solicitar', null, null, null, null, null, null, null),
  (x('pd3'), x('o-apto302'), x('mat-argamassa'), 20, 'Banheiro social', 'Normal', 'Em cotação', null, null, null, null, null, null, null),
  (x('pd4'), x('o-apto302'), x('mat-tinta'), 6, 'Sala e quartos', 'Normal', 'Em cotação', null, null, null, null, null, null, null),
  (x('pd5'), x('o-apto302'), x('mat-cabo'), 3, 'Cozinha', 'Crítico', 'Comprado', x('f-eletrica'), '2026-12-11', null, null, null, null, null),
  (x('pd6'), x('o-apto302'), x('mat-massa'), 10, 'Sala e quartos', 'Normal', 'Comprado', x('f-tintas'), '2026-12-14', null, null, null, null, null),
  (x('pd7'), x('o-apto302'), x('mat-gesso'), 30, 'Teto da sala', 'Normal', 'No almoxarifado', x('f-gesso'), '2026-12-05', 30, true, true, null, 'Guardadas no quarto dos fundos'),
  (x('pd8'), x('o-apto302'), x('mat-tubo'), 12, 'Banheiro social', 'Normal', 'No almoxarifado', x('f-pedra'), '2026-12-10', 10, false, true, 'Vieram 10 barras; a nota diz 12', 'Fornecedor promete as 2 barras na próxima entrega'),
  (x('pd9'), x('o-apto302'), x('mat-cimento'), 15, 'Área de serviço', 'Normal', 'Entregue na frente', x('f-pedra'), '2026-11-27', 15, true, true, null, null),
  (x('pd10'), x('o-emlr'), x('mat-bloco'), 2, 'Muro do pátio', 'Crítico', 'Comprado', x('f-pedra'), '2026-12-16', null, null, null, null, null),
  (x('pd11'), x('o-emlr'), x('mat-tinta'), 40, 'Salas 1 a 4', 'Normal', 'Em cotação', null, null, null, null, null, null, null),
  (x('pd12'), x('o-emlr'), x('mat-areia'), 6, 'Muro do pátio', 'Normal', 'No almoxarifado', x('f-pedra'), '2026-12-09', 6, true, true, null, null);

insert into public.pedido_historico (id, obra_id, pedido_id, situacao, data) values
  (x('pd1-h1'), x('o-apto302'), x('pd1'), 'Solicitar', '2026-12-12'),
  (x('pd2-h1'), x('o-apto302'), x('pd2'), 'Solicitar', '2026-12-13'),
  (x('pd3-h1'), x('o-apto302'), x('pd3'), 'Solicitar', '2026-12-09'),
  (x('pd3-h2'), x('o-apto302'), x('pd3'), 'Em cotação', '2026-12-11'),
  (x('pd4-h1'), x('o-apto302'), x('pd4'), 'Solicitar', '2026-12-10'),
  (x('pd4-h2'), x('o-apto302'), x('pd4'), 'Em cotação', '2026-12-10'),
  (x('pd5-h1'), x('o-apto302'), x('pd5'), 'Solicitar', '2026-12-04'),
  (x('pd5-h2'), x('o-apto302'), x('pd5'), 'Em cotação', '2026-12-06'),
  (x('pd5-h3'), x('o-apto302'), x('pd5'), 'Comprado', '2026-12-08'),
  (x('pd6-h1'), x('o-apto302'), x('pd6'), 'Solicitar', '2026-12-07'),
  (x('pd6-h2'), x('o-apto302'), x('pd6'), 'Em cotação', '2026-12-09'),
  (x('pd6-h3'), x('o-apto302'), x('pd6'), 'Comprado', '2026-12-12'),
  (x('pd7-h1'), x('o-apto302'), x('pd7'), 'Solicitar', '2026-11-28'),
  (x('pd7-h2'), x('o-apto302'), x('pd7'), 'Em cotação', '2026-11-30'),
  (x('pd7-h3'), x('o-apto302'), x('pd7'), 'Comprado', '2026-12-02'),
  (x('pd7-h4'), x('o-apto302'), x('pd7'), 'No almoxarifado', '2026-12-05'),
  (x('pd8-h1'), x('o-apto302'), x('pd8'), 'Solicitar', '2026-12-03'),
  (x('pd8-h2'), x('o-apto302'), x('pd8'), 'Em cotação', '2026-12-04'),
  (x('pd8-h3'), x('o-apto302'), x('pd8'), 'Comprado', '2026-12-06'),
  (x('pd8-h4'), x('o-apto302'), x('pd8'), 'No almoxarifado', '2026-12-10'),
  (x('pd9-h1'), x('o-apto302'), x('pd9'), 'Solicitar', '2026-11-23'),
  (x('pd9-h2'), x('o-apto302'), x('pd9'), 'Em cotação', '2026-11-24'),
  (x('pd9-h3'), x('o-apto302'), x('pd9'), 'Comprado', '2026-11-25'),
  (x('pd9-h4'), x('o-apto302'), x('pd9'), 'No almoxarifado', '2026-11-27'),
  (x('pd9-h5'), x('o-apto302'), x('pd9'), 'Entregue na frente', '2026-11-29'),
  (x('pd10-h1'), x('o-emlr'), x('pd10'), 'Solicitar', '2026-12-07'),
  (x('pd10-h2'), x('o-emlr'), x('pd10'), 'Em cotação', '2026-12-08'),
  (x('pd10-h3'), x('o-emlr'), x('pd10'), 'Comprado', '2026-12-11'),
  (x('pd11-h1'), x('o-emlr'), x('pd11'), 'Solicitar', '2026-12-08'),
  (x('pd11-h2'), x('o-emlr'), x('pd11'), 'Em cotação', '2026-12-11'),
  (x('pd12-h1'), x('o-emlr'), x('pd12'), 'Solicitar', '2026-12-04'),
  (x('pd12-h2'), x('o-emlr'), x('pd12'), 'Em cotação', '2026-12-05'),
  (x('pd12-h3'), x('o-emlr'), x('pd12'), 'Comprado', '2026-12-07'),
  (x('pd12-h4'), x('o-emlr'), x('pd12'), 'No almoxarifado', '2026-12-09');

insert into public.insumos (id, obra_id, material_id, saldo_minimo) values
  (x('in1'), x('o-apto302'), x('mat-gesso'), 10),
  (x('in2'), x('o-apto302'), x('mat-tubo'), 8),
  (x('in3'), x('o-apto302'), x('mat-cimento'), 10),
  (x('in4'), x('o-emlr'), x('mat-areia'), 2);

insert into public.movimentos (id, obra_id, insumo_id, tipo, quantidade, data, frente, origem, pedido_id, observacao) values
  (x('mv1'), x('o-apto302'), x('in3'), 'Entrada', 15, '2026-11-27', 'Área de serviço', 'Pedido', x('pd9'), null),
  (x('mv2'), x('o-apto302'), x('in3'), 'Saída', 15, '2026-11-29', 'Área de serviço', 'Pedido', x('pd9'), null),
  (x('mv3'), x('o-apto302'), x('in1'), 'Entrada', 30, '2026-12-05', 'Teto da sala', 'Pedido', x('pd7'), 'Guardadas no quarto dos fundos'),
  (x('mv4'), x('o-apto302'), x('in1'), 'Saída', 12, '2026-12-08', 'Teto da sala', 'Manual', null, null),
  (x('mv5'), x('o-apto302'), x('in2'), 'Entrada', 10, '2026-12-10', 'Banheiro social', 'Pedido', x('pd8'), 'Fornecedor promete as 2 barras na próxima entrega'),
  (x('mv6'), x('o-apto302'), x('in2'), 'Saída', 4, '2026-12-12', 'Banheiro social', 'Manual', null, 'Ramal da pia'),
  (x('mv7'), x('o-emlr'), x('in4'), 'Entrada', 6, '2026-12-09', 'Muro do pátio', 'Pedido', x('pd12'), null),
  (x('mv8'), x('o-emlr'), x('in4'), 'Saída', 2.5, '2026-12-11', 'Muro do pátio', 'Manual', null, null);

drop function public.x(text);
