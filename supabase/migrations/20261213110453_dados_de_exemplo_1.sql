-- Dados de exemplo (fictícios), parte 1 de 3: as duas obras do protótipo, APTO302 e EMLR.
-- x('o-apto302') vira sempre o mesmo uuid; pessoas não entram (quem lançou fica vazio).
create function public.x(t text) returns uuid language sql immutable set search_path = '' as $$ select md5('lqz:' || t)::uuid $$;

insert into public.obras (id, codigo, nome, tipo, situacao, contratante, endereco, data_inicio, data_prevista_termino, percentual_avanco) values
  (x('o-apto302'), 'APTO302', 'Reforma Apto 302 — Ed. Jacarandá', 'Apartamento', 'Em andamento', 'Marta Lins (síndica)', 'Rua das Acácias, 120, ap. 302 — Vila Serena', '2026-09-15', '2027-01-30', 42),
  (x('o-emlr'), 'EMLR', 'Reforma EM Profª Lúcia Ramos', 'Escola', 'Em andamento', 'Secretaria de Obras de Vila Serena', 'Av. Central, 455 — Vila Serena', '2026-09-01', '2027-02-28', 65);

insert into public.obras_contratos (id, obra_id, valor_contrato, observacao) values
  (x('c1'), x('o-apto302'), 86000, null),
  (x('c2'), x('o-emlr'), 540000, 'aditivo de prazo em 10/2026');

insert into public.fornecedores (id, nome, documento, telefone, email) values
  (x('f-pedra'), 'Depósito Pedra Branca', '11.222.333/0001-01', '(00) 3333-0101', 'vendas@pedrabranca.exemplo'),
  (x('f-tintas'), 'Tintas Arco-Íris', '44.555.666/0001-02', '(00) 3333-0202', null),
  (x('f-locadora'), 'Locadora Sobe e Desce', '77.888.999/0001-03', '(00) 3333-0303', 'contato@sobeedesce.exemplo'),
  (x('f-gesso'), 'Gesso Fino Acabamentos', '22.333.444/0001-04', null, null),
  (x('f-eletrica'), 'Elétrica Faísca', '55.666.777/0001-05', '(00) 3333-0505', null),
  (x('f-drywall'), 'Drywall Prumo Certo', '66.777.888/0001-06', '(00) 3333-0606', null),
  (x('f-pintura'), 'Pinturas Tom Certo', '88.999.000/0001-07', '(00) 3333-0707', null),
  (x('f-hidraulica'), 'Hidráulica Gota', '33.444.555/0001-08', null, null),
  (x('f-marmoraria'), 'Marmoraria Pedra Lisa', '99.000.111/0001-09', null, null);

insert into public.pagamentos (id, obra_id, fornecedor_id, data_pagamento, valor, forma, categoria, descricao, comprovante_caminho, dispensa_motivo) values
  (x('p1'), x('o-apto302'), x('f-tintas'), '2026-12-11', 2340, 'PIX', 'Material', 'Tinta acrílica e massa corrida', 'o-apto302/p1.jpg', null),
  (x('p2'), x('o-apto302'), x('f-eletrica'), '2026-12-02', 760, 'PIX', 'Material', 'Tomadas e disjuntores', 'o-apto302/p2.jpg', null),
  (x('p3'), x('o-apto302'), x('f-gesso'), '2026-11-17', 2800, 'PIX', 'Serviço terceirizado', 'Forro de gesso da sala', 'o-apto302/p3.jpg', null),
  (x('p4'), x('o-emlr'), x('f-pedra'), '2026-12-10', 8900, 'Boleto', 'Material', 'Telhas e madeiramento', 'o-emlr/p4.pdf', null),
  (x('p5'), x('o-emlr'), x('f-locadora'), '2026-12-09', 1500, 'PIX', 'Equipamento', 'Locação de andaime', 'o-emlr/p5.jpg', null),
  (x('p6'), x('o-emlr'), x('f-gesso'), '2026-12-05', 4200, 'Transferência', 'Serviço terceirizado', 'Forro das salas 1 a 4', 'o-emlr/p6.pdf', null),
  (x('p7'), x('o-emlr'), x('f-pedra'), '2026-12-04', 3150, 'Boleto', 'Material', 'Cimento e areia', 'o-emlr/p7.pdf', null),
  (x('p8'), x('o-emlr'), null, '2026-11-27', 1200, 'Dinheiro', 'Mão de obra', 'Diárias de servente', 'o-emlr/p8.jpg', 'diárias de servente pagas com recibo');

insert into public.notas_fiscais (id, obra_id, fornecedor_id, numero, data_emissao, valor, recebida_por, arquivo_caminho) values
  (x('n1'), x('o-apto302'), x('f-tintas'), '2231', '2026-12-08', 2340, 'WhatsApp', 'o-apto302/n1.pdf'),
  (x('n2'), x('o-apto302'), x('f-eletrica'), '3120', '2026-12-02', 760, 'E-mail', 'o-apto302/n2.pdf'),
  (x('n3'), x('o-emlr'), x('f-pedra'), '10452', '2026-12-10', 8900, 'E-mail', 'o-emlr/n3.pdf'),
  (x('n4'), x('o-emlr'), x('f-locadora'), '887', '2026-12-08', 1000, 'E-mail', 'o-emlr/n4.pdf'),
  (x('n5'), x('o-emlr'), x('f-gesso'), '559', '2026-12-05', 4200, 'Em mãos', 'o-emlr/n5.pdf'),
  (x('n6'), x('o-emlr'), x('f-pedra'), '10398', '2026-12-03', 3150, 'E-mail', 'o-emlr/n6.pdf');

insert into public.pagamento_notas (id, obra_id, pagamento_id, nota_id, valor, created_at) values
  (x('v1'), x('o-apto302'), x('p2'), x('n2'), 760, '2026-12-03'),
  (x('v2'), x('o-emlr'), x('p4'), x('n3'), 8900, '2026-12-10'),
  (x('v3'), x('o-emlr'), x('p5'), x('n4'), 1000, '2026-12-09'),
  (x('v4'), x('o-emlr'), x('p6'), x('n5'), 4200, '2026-12-06');

insert into public.diarios (id, obra_id, data, clima, efetivo_proprio, efetivo_terceiros, atividades, ocorrencias) values
  (x('d1'), x('o-apto302'), '2026-12-13', 'Sol', 4, 2, 'Massa corrida na sala e cozinha', null),
  (x('d2'), x('o-apto302'), '2026-12-12', 'Sol', 4, 0, 'Gesso no teto da sala', null),
  (x('d5'), x('o-apto302'), '2026-12-11', 'Nublado', 3, 2, 'Fiação nova da cozinha e caixas de tomada', null),
  (x('d6'), x('o-apto302'), '2026-12-10', 'Chuva', 2, 0, 'Lixamento das paredes da suíte', 'Infiltração na janela da sala com a chuva; vedação pedida ao condomínio'),
  (x('d7'), x('o-apto302'), '2026-12-09', 'Sol', 4, 1, 'Regularização do contrapiso da área de serviço', null),
  (x('d8'), x('o-apto302'), '2026-12-08', 'Nublado', 3, 3, 'Retirada do revestimento antigo do banheiro social', 'Entrega do porcelanato atrasou um dia'),
  (x('d9'), x('o-apto302'), '2026-11-26', 'Nublado', 4, 1, 'Drywall do quarto 2 e tratamento de juntas', null),
  (x('d10'), x('o-apto302'), '2026-11-24', 'Sol', 5, 2, 'Reboco das paredes da cozinha', null),
  (x('d11'), x('o-apto302'), '2026-11-23', 'Sol', 4, 2, 'Pontos de água da cozinha', null),
  (x('d12'), x('o-apto302'), '2026-11-20', 'Sol', 4, 2, 'Estrutura do drywall da sala', null),
  (x('d13'), x('o-apto302'), '2026-11-18', 'Nublado', 4, 0, 'Chapisco da cozinha', 'Drywall Prumo Certo não veio'),
  (x('d14'), x('o-apto302'), '2026-11-16', 'Sol', 3, 3, 'Rasgos para a fiação nova', null),
  (x('d15'), x('o-apto302'), '2026-11-12', 'Nublado', 3, 1, 'Limpeza depois da chuva e regularização do contrapiso', null),
  (x('d16'), x('o-apto302'), '2026-11-10', 'Chuva forte', 0, 0, 'Sem serviço', 'Sem trabalho: material não pôde subir com a chuva'),
  (x('d17'), x('o-apto302'), '2026-11-09', 'Chuva', 2, 0, 'Proteção das janelas e lixamento interno', 'Água entrou pela janela da sala'),
  (x('d18'), x('o-apto302'), '2026-11-02', 'Sol', 4, 1, 'Contrapiso da sala', null),
  (x('d3'), x('o-emlr'), '2026-12-12', 'Nublado', 8, 5, 'Troca do telhado do bloco B', null),
  (x('d4'), x('o-emlr'), '2026-12-11', 'Chuva forte', 0, 0, 'Sem serviço', 'Sem trabalho por causa da chuva');

insert into public.fotos (id, obra_id, diario_id, caminho, legenda, visivel_cliente, data, cor) values
  (x('ft1'), x('o-apto302'), x('d1'), 'o-apto302/ft1.jpg', 'Massa corrida — sala', true, '2026-12-13', '#8FA5AE'),
  (x('ft2'), x('o-apto302'), x('d1'), 'o-apto302/ft2.jpg', 'Cozinha', true, '2026-12-13', '#A3B4A0'),
  (x('ft3'), x('o-apto302'), x('d2'), 'o-apto302/ft3.jpg', 'Gesso do teto', true, '2026-12-12', '#B7A58F'),
  (x('ft4'), x('o-emlr'), x('d3'), 'o-emlr/ft4.jpg', 'Telhado bloco B', true, '2026-12-12', '#7E9AA0'),
  (x('ft5'), x('o-emlr'), x('d3'), 'o-emlr/ft5.jpg', 'Madeiramento', true, '2026-12-12', '#9C8F7E'),
  (x('ft6'), x('o-emlr'), x('d3'), 'o-emlr/ft6.jpg', 'Entulho no pátio', false, '2026-12-12', '#8A8F93');

insert into public.equipamentos (id, obra_id, nome, codigo, origem, fornecedor_id, situacao, data_chegada, devolver_ate, observacao) values
  (x('e1'), x('o-apto302'), 'Escada extensível 7 m', 'ESC-02', 'Próprio', null, 'Em uso', '2026-11-03', null, null),
  (x('e2'), x('o-emlr'), 'Betoneira 400 L', 'BET-01', 'Próprio', null, 'Em uso', '2026-10-17', null, null),
  (x('e3'), x('o-emlr'), 'Andaime tubular (20 peças)', null, 'Locado', x('f-locadora'), 'Em uso', '2026-12-01', '2026-12-15', null),
  (x('e4'), x('o-emlr'), 'Martelete rompedor', 'MR-7', 'Locado', x('f-locadora'), 'Parado', '2026-11-23', '2026-12-08', 'Devolver na próxima ida à locadora'),
  (x('e5'), x('o-emlr'), 'Caçamba 5 m³', null, 'Locado', x('f-locadora'), 'Devolvido', '2026-11-13', '2026-11-20', null);

insert into public.servicos (id, obra_id, item, descricao, unidade, quantidade, inicio_previsto, fim_previsto, percentual_realizado) values
  (x('s1'), x('o-emlr'), '1.1', 'Demolição de piso', 'm²', 800, '2026-09-01', '2026-09-30', 100),
  (x('s2'), x('o-emlr'), '2.1', 'Troca de telhado', 'm²', 1200, '2026-09-15', '2026-12-15', 70),
  (x('s3'), x('o-emlr'), '3.1', 'Pintura acrílica', 'm²', 4500, '2026-11-01', '2027-01-31', 20),
  (x('s4'), x('o-emlr'), '4.1', 'Instalações elétricas', 'vb', 1, '2026-10-01', '2026-12-20', 80),
  (x('s5'), x('o-emlr'), '5.1', 'Esquadrias de alumínio', 'un', 60, '2026-12-01', '2027-01-31', 0),
  (x('s6'), x('o-emlr'), '6.1', 'Serviços gerais e limpeza', 'vb', 1, '2026-09-01', '2027-01-31', 50);

insert into public.servicos_precos (id, obra_id, servico_id, preco_unitario) values
  (x('sp1'), x('o-emlr'), x('s1'), 18),
  (x('sp2'), x('o-emlr'), x('s2'), 145),
  (x('sp3'), x('o-emlr'), x('s3'), 22),
  (x('sp4'), x('o-emlr'), x('s4'), 98000),
  (x('sp5'), x('o-emlr'), x('s5'), 1650),
  (x('sp6'), x('o-emlr'), x('s6'), 59600);

drop function public.x(text);
