// ============================================================
// DADOS DE EXEMPLO (de mentira), para ver o app sem banco.
// Tudo fictício: nenhum nome, CNPJ ou endereço real.
// Os campos têm os MESMOS nomes das tabelas do PRD-BACKEND, para a
// virada para o Supabase ser só trocar o miolo de dados.js.
//
// DUAS OBRAS, e DIFERENTES de propósito: a Escola tem cronograma,
// medições e locação vencida; o Apartamento não tem cronograma nem
// medição e lançou o diário de hoje. Tela testada só numa quebra na
// outra, e é aqui que isso tem que aparecer.
//
// As datas são contadas a partir de hoje, para o exemplo não "envelhecer".
// ============================================================
import { hojeIso, somarDias, segundaDaSemana, dataBR } from './formato.js'
import { SITUACOES_PEDIDO } from './situacoes.js'

// Vire para false na Etapa 7 (ler do Supabase).
export const USAR_MOCK = true

const HOJE = hojeIso()
const dia = (n) => somarDias(HOJE, n)
const SEGUNDA = segundaDaSemana(HOJE)
const naSemana = (n) => somarDias(SEGUNDA, n)
const mesAtras = (n) => {
  const [a, m] = HOJE.split('-').map(Number)
  const d = new Date(a, m - 1 - n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export const mockProfiles = [
  { id: 'u-ricardo', nome: 'Ricardo Alves', email: 'ricardo@exemplo.com', role: 'Gestor', ativo: true },
  { id: 'u-josue', nome: 'Josué Pereira', email: 'josue@exemplo.com', role: 'Engenheiro de Campo', ativo: true },
  { id: 'u-camila', nome: 'Camila Duarte', email: 'camila@exemplo.com', role: 'Engenheiro de Campo', ativo: true },
  { id: 'u-marta', nome: 'Marta Lins', email: 'marta@exemplo.com', role: 'Cliente', ativo: true },
  { id: 'u-secretaria', nome: 'Secretaria de Obras de Vila Serena', email: 'obras@vilaserena.exemplo', role: 'Cliente', ativo: true },
  { id: 'u-paulo', nome: 'Paulo Nery', email: 'paulo@exemplo.com', role: 'Pendente', ativo: true },
]

export const mockObras = [
  {
    id: 'o-apto302', codigo: 'APTO302', nome: 'Reforma Apto 302 — Ed. Jacarandá', tipo: 'Apartamento',
    situacao: 'Em andamento', contratante: 'Marta Lins (síndica)',
    endereco: 'Rua das Acácias, 120, ap. 302 — Vila Serena',
    data_inicio: '2026-09-15', data_prevista_termino: '2027-01-30', percentual_avanco: 42,
  },
  {
    id: 'o-emlr', codigo: 'EMLR', nome: 'Reforma EM Profª Lúcia Ramos', tipo: 'Escola',
    situacao: 'Em andamento', contratante: 'Secretaria de Obras de Vila Serena',
    endereco: 'Av. Central, 455 — Vila Serena',
    data_inicio: '2026-09-01', data_prevista_termino: '2027-02-28', percentual_avanco: 65,
  },
]

// Só o gestor lê (tabela separada no banco, para a RLS esconder o valor).
export const mockContratos = [
  { id: 'c1', obra_id: 'o-apto302', valor_contrato: 86000, observacao: null },
  { id: 'c2', obra_id: 'o-emlr', valor_contrato: 540000, observacao: 'aditivo de prazo em 10/2026' },
]

export const mockMembros = [
  { id: 'm1', obra_id: 'o-apto302', profile_id: 'u-josue', papel: 'Engenheiro de Campo' },
  { id: 'm2', obra_id: 'o-emlr', profile_id: 'u-josue', papel: 'Engenheiro de Campo' },
  { id: 'm3', obra_id: 'o-emlr', profile_id: 'u-camila', papel: 'Engenheiro de Campo' },
  { id: 'm4', obra_id: 'o-apto302', profile_id: 'u-marta', papel: 'Cliente' },
  { id: 'm5', obra_id: 'o-emlr', profile_id: 'u-secretaria', papel: 'Cliente' },
]

// Cadastro COMPARTILHADO entre as obras: não tem obra_id (decisão de 06/12/2026).
export const mockFornecedores = [
  { id: 'f-pedra', nome: 'Depósito Pedra Branca', documento: '11.222.333/0001-01', telefone: '(00) 3333-0101', email: 'vendas@pedrabranca.exemplo' },
  { id: 'f-tintas', nome: 'Tintas Arco-Íris', documento: '44.555.666/0001-02', telefone: '(00) 3333-0202', email: null },
  { id: 'f-locadora', nome: 'Locadora Sobe e Desce', documento: '77.888.999/0001-03', telefone: '(00) 3333-0303', email: 'contato@sobeedesce.exemplo' },
  { id: 'f-gesso', nome: 'Gesso Fino Acabamentos', documento: '22.333.444/0001-04', telefone: null, email: null },
  { id: 'f-eletrica', nome: 'Elétrica Faísca', documento: '55.666.777/0001-05', telefone: '(00) 3333-0505', email: null },
  { id: 'f-drywall', nome: 'Drywall Prumo Certo', documento: '66.777.888/0001-06', telefone: '(00) 3333-0606', email: null },
  { id: 'f-pintura', nome: 'Pinturas Tom Certo', documento: '88.999.000/0001-07', telefone: '(00) 3333-0707', email: null },
  { id: 'f-hidraulica', nome: 'Hidráulica Gota', documento: '33.444.555/0001-08', telefone: null, email: null },
  { id: 'f-marmoraria', nome: 'Marmoraria Pedra Lisa', documento: '99.000.111/0001-09', telefone: null, email: null },
]

// `situacao` e `valor_vinculado` são calculados (no banco, por gatilho).
// No mock, dados.js recalcula a partir de mockVinculos.
export const mockPagamentos = [
  // Apartamento
  { id: 'p1', obra_id: 'o-apto302', fornecedor_id: 'f-tintas', data_pagamento: dia(-2), valor: 2340, forma: 'PIX', categoria: 'Material', descricao: 'Tinta acrílica e massa corrida', comprovante_caminho: 'o-apto302/p1.jpg', dispensa_motivo: null },
  { id: 'p2', obra_id: 'o-apto302', fornecedor_id: 'f-eletrica', data_pagamento: dia(-11), valor: 760, forma: 'PIX', categoria: 'Material', descricao: 'Tomadas e disjuntores', comprovante_caminho: 'o-apto302/p2.jpg', dispensa_motivo: null },
  { id: 'p3', obra_id: 'o-apto302', fornecedor_id: 'f-gesso', data_pagamento: dia(-26), valor: 2800, forma: 'PIX', categoria: 'Serviço terceirizado', descricao: 'Forro de gesso da sala', comprovante_caminho: 'o-apto302/p3.jpg', dispensa_motivo: null },
  // Escola
  { id: 'p4', obra_id: 'o-emlr', fornecedor_id: 'f-pedra', data_pagamento: dia(-3), valor: 8900, forma: 'Boleto', categoria: 'Material', descricao: 'Telhas e madeiramento', comprovante_caminho: 'o-emlr/p4.pdf', dispensa_motivo: null },
  { id: 'p5', obra_id: 'o-emlr', fornecedor_id: 'f-locadora', data_pagamento: dia(-4), valor: 1500, forma: 'PIX', categoria: 'Equipamento', descricao: 'Locação de andaime', comprovante_caminho: 'o-emlr/p5.jpg', dispensa_motivo: null },
  { id: 'p6', obra_id: 'o-emlr', fornecedor_id: 'f-gesso', data_pagamento: dia(-8), valor: 4200, forma: 'Transferência', categoria: 'Serviço terceirizado', descricao: 'Forro das salas 1 a 4', comprovante_caminho: 'o-emlr/p6.pdf', dispensa_motivo: null },
  { id: 'p7', obra_id: 'o-emlr', fornecedor_id: 'f-pedra', data_pagamento: dia(-9), valor: 3150, forma: 'Boleto', categoria: 'Material', descricao: 'Cimento e areia', comprovante_caminho: 'o-emlr/p7.pdf', dispensa_motivo: null },
  { id: 'p8', obra_id: 'o-emlr', fornecedor_id: null, data_pagamento: dia(-16), valor: 1200, forma: 'Dinheiro', categoria: 'Mão de obra', descricao: 'Diárias de servente', comprovante_caminho: 'o-emlr/p8.jpg', dispensa_motivo: 'diárias de servente pagas com recibo' },
]

export const mockNotas = [
  // Apartamento
  { id: 'n1', obra_id: 'o-apto302', fornecedor_id: 'f-tintas', numero: '2231', data_emissao: dia(-5), valor: 2340, recebida_por: 'WhatsApp', arquivo_caminho: 'o-apto302/n1.pdf' },
  { id: 'n2', obra_id: 'o-apto302', fornecedor_id: 'f-eletrica', numero: '3120', data_emissao: dia(-11), valor: 760, recebida_por: 'E-mail', arquivo_caminho: 'o-apto302/n2.pdf' },
  // Escola
  { id: 'n3', obra_id: 'o-emlr', fornecedor_id: 'f-pedra', numero: '10452', data_emissao: dia(-3), valor: 8900, recebida_por: 'E-mail', arquivo_caminho: 'o-emlr/n3.pdf' },
  { id: 'n4', obra_id: 'o-emlr', fornecedor_id: 'f-locadora', numero: '887', data_emissao: dia(-5), valor: 1000, recebida_por: 'E-mail', arquivo_caminho: 'o-emlr/n4.pdf' },
  { id: 'n5', obra_id: 'o-emlr', fornecedor_id: 'f-gesso', numero: '559', data_emissao: dia(-8), valor: 4200, recebida_por: 'Em mãos', arquivo_caminho: 'o-emlr/n5.pdf' },
  { id: 'n6', obra_id: 'o-emlr', fornecedor_id: 'f-pedra', numero: '10398', data_emissao: dia(-10), valor: 3150, recebida_por: 'E-mail', arquivo_caminho: 'o-emlr/n6.pdf' },
]

export const mockVinculos = [
  { id: 'v1', obra_id: 'o-apto302', pagamento_id: 'p2', nota_id: 'n2', valor: 760, created_at: dia(-10) },
  { id: 'v2', obra_id: 'o-emlr', pagamento_id: 'p4', nota_id: 'n3', valor: 8900, created_at: dia(-3) },
  { id: 'v3', obra_id: 'o-emlr', pagamento_id: 'p5', nota_id: 'n4', valor: 1000, created_at: dia(-4) },
  { id: 'v4', obra_id: 'o-emlr', pagamento_id: 'p6', nota_id: 'n5', valor: 4200, created_at: dia(-7) },
]

export const mockDiarios = [
  // Apartamento: lançou o de hoje.
  { id: 'd1', obra_id: 'o-apto302', data: HOJE, autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 4, efetivo_terceiros: 2, atividades: 'Massa corrida na sala e cozinha', ocorrencias: null },
  { id: 'd2', obra_id: 'o-apto302', data: dia(-1), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 4, efetivo_terceiros: 0, atividades: 'Gesso no teto da sala', ocorrencias: null },
  { id: 'd5', obra_id: 'o-apto302', data: dia(-2), autor_id: 'u-josue', clima: 'Nublado', efetivo_proprio: 3, efetivo_terceiros: 2, atividades: 'Fiação nova da cozinha e caixas de tomada', ocorrencias: null },
  { id: 'd6', obra_id: 'o-apto302', data: dia(-3), autor_id: 'u-josue', clima: 'Chuva', efetivo_proprio: 2, efetivo_terceiros: 0, atividades: 'Lixamento das paredes da suíte', ocorrencias: 'Infiltração na janela da sala com a chuva; vedação pedida ao condomínio' },
  { id: 'd7', obra_id: 'o-apto302', data: dia(-4), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 4, efetivo_terceiros: 1, atividades: 'Regularização do contrapiso da área de serviço', ocorrencias: null },
  { id: 'd8', obra_id: 'o-apto302', data: dia(-5), autor_id: 'u-josue', clima: 'Nublado', efetivo_proprio: 3, efetivo_terceiros: 3, atividades: 'Retirada do revestimento antigo do banheiro social', ocorrencias: 'Entrega do porcelanato atrasou um dia' },
  // Histórico do Apartamento (2 a 5 semanas atrás, só dias úteis), para os
  // Relatórios terem clima e efetivo para mostrar. Semana -4 parou com chuva.
  { id: 'd9', obra_id: 'o-apto302', data: naSemana(-11), autor_id: 'u-josue', clima: 'Nublado', efetivo_proprio: 4, efetivo_terceiros: 1, atividades: 'Drywall do quarto 2 e tratamento de juntas', ocorrencias: null },
  { id: 'd10', obra_id: 'o-apto302', data: naSemana(-13), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 5, efetivo_terceiros: 2, atividades: 'Reboco das paredes da cozinha', ocorrencias: null },
  { id: 'd11', obra_id: 'o-apto302', data: naSemana(-14), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 4, efetivo_terceiros: 2, atividades: 'Pontos de água da cozinha', ocorrencias: null },
  { id: 'd12', obra_id: 'o-apto302', data: naSemana(-17), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 4, efetivo_terceiros: 2, atividades: 'Estrutura do drywall da sala', ocorrencias: null },
  { id: 'd13', obra_id: 'o-apto302', data: naSemana(-19), autor_id: 'u-josue', clima: 'Nublado', efetivo_proprio: 4, efetivo_terceiros: 0, atividades: 'Chapisco da cozinha', ocorrencias: 'Drywall Prumo Certo não veio' },
  { id: 'd14', obra_id: 'o-apto302', data: naSemana(-21), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 3, efetivo_terceiros: 3, atividades: 'Rasgos para a fiação nova', ocorrencias: null },
  { id: 'd15', obra_id: 'o-apto302', data: naSemana(-25), autor_id: 'u-josue', clima: 'Nublado', efetivo_proprio: 3, efetivo_terceiros: 1, atividades: 'Limpeza depois da chuva e regularização do contrapiso', ocorrencias: null },
  { id: 'd16', obra_id: 'o-apto302', data: naSemana(-27), autor_id: 'u-josue', clima: 'Chuva forte', efetivo_proprio: 0, efetivo_terceiros: 0, atividades: 'Sem serviço', ocorrencias: 'Sem trabalho: material não pôde subir com a chuva' },
  { id: 'd17', obra_id: 'o-apto302', data: naSemana(-28), autor_id: 'u-josue', clima: 'Chuva', efetivo_proprio: 2, efetivo_terceiros: 0, atividades: 'Proteção das janelas e lixamento interno', ocorrencias: 'Água entrou pela janela da sala' },
  { id: 'd18', obra_id: 'o-apto302', data: naSemana(-35), autor_id: 'u-josue', clima: 'Sol', efetivo_proprio: 4, efetivo_terceiros: 1, atividades: 'Contrapiso da sala', ocorrencias: null },
  // Escola: NÃO lançou o de hoje (o painel tem que mostrar "Falta").
  { id: 'd3', obra_id: 'o-emlr', data: dia(-1), autor_id: 'u-camila', clima: 'Nublado', efetivo_proprio: 8, efetivo_terceiros: 5, atividades: 'Troca do telhado do bloco B', ocorrencias: null },
  { id: 'd4', obra_id: 'o-emlr', data: dia(-2), autor_id: 'u-camila', clima: 'Chuva forte', efetivo_proprio: 0, efetivo_terceiros: 0, atividades: 'Sem serviço', ocorrencias: 'Sem trabalho por causa da chuva' },
]

// Sem imagem de verdade ainda: `cor` só desenha o quadradinho no mock.
export const mockFotos = [
  { id: 'ft1', obra_id: 'o-apto302', diario_id: 'd1', autor_id: 'u-josue', caminho: 'o-apto302/ft1.jpg', legenda: 'Massa corrida — sala', visivel_cliente: true, data: HOJE, cor: '#8FA5AE' },
  { id: 'ft2', obra_id: 'o-apto302', diario_id: 'd1', autor_id: 'u-josue', caminho: 'o-apto302/ft2.jpg', legenda: 'Cozinha', visivel_cliente: true, data: HOJE, cor: '#A3B4A0' },
  { id: 'ft3', obra_id: 'o-apto302', diario_id: 'd2', autor_id: 'u-josue', caminho: 'o-apto302/ft3.jpg', legenda: 'Gesso do teto', visivel_cliente: true, data: dia(-1), cor: '#B7A58F' },
  { id: 'ft4', obra_id: 'o-emlr', diario_id: 'd3', autor_id: 'u-camila', caminho: 'o-emlr/ft4.jpg', legenda: 'Telhado bloco B', visivel_cliente: true, data: dia(-1), cor: '#7E9AA0' },
  { id: 'ft5', obra_id: 'o-emlr', diario_id: 'd3', autor_id: 'u-camila', caminho: 'o-emlr/ft5.jpg', legenda: 'Madeiramento', visivel_cliente: true, data: dia(-1), cor: '#9C8F7E' },
  { id: 'ft6', obra_id: 'o-emlr', diario_id: 'd3', autor_id: 'u-camila', caminho: 'o-emlr/ft6.jpg', legenda: 'Entulho no pátio', visivel_cliente: false, data: dia(-1), cor: '#8A8F93' },
]

export const mockEquipamentos = [
  { id: 'e1', obra_id: 'o-apto302', nome: 'Escada extensível 7 m', codigo: 'ESC-02', origem: 'Próprio', fornecedor_id: null, situacao: 'Em uso', data_chegada: dia(-40), devolver_ate: null, observacao: null },
  { id: 'e2', obra_id: 'o-emlr', nome: 'Betoneira 400 L', codigo: 'BET-01', origem: 'Próprio', fornecedor_id: null, situacao: 'Em uso', data_chegada: dia(-57), devolver_ate: null, observacao: null },
  { id: 'e3', obra_id: 'o-emlr', nome: 'Andaime tubular (20 peças)', codigo: null, origem: 'Locado', fornecedor_id: 'f-locadora', situacao: 'Em uso', data_chegada: dia(-12), devolver_ate: dia(2), observacao: null },
  { id: 'e4', obra_id: 'o-emlr', nome: 'Martelete rompedor', codigo: 'MR-7', origem: 'Locado', fornecedor_id: 'f-locadora', situacao: 'Parado', data_chegada: dia(-20), devolver_ate: dia(-5), observacao: 'Devolver na próxima ida à locadora' },
  { id: 'e5', obra_id: 'o-emlr', nome: 'Caçamba 5 m³', codigo: null, origem: 'Locado', fornecedor_id: 'f-locadora', situacao: 'Devolvido', data_chegada: dia(-30), devolver_ate: dia(-23), observacao: null },
]

// Cronograma: só a Escola tem. O Apartamento mostra o estado vazio.
export const mockServicos = [
  { id: 's1', obra_id: 'o-emlr', item: '1.1', descricao: 'Demolição de piso', unidade: 'm²', quantidade: 800, inicio_previsto: '2026-09-01', fim_previsto: '2026-09-30', percentual_realizado: 100 },
  { id: 's2', obra_id: 'o-emlr', item: '2.1', descricao: 'Troca de telhado', unidade: 'm²', quantidade: 1200, inicio_previsto: '2026-09-15', fim_previsto: '2026-12-15', percentual_realizado: 70 },
  { id: 's3', obra_id: 'o-emlr', item: '3.1', descricao: 'Pintura acrílica', unidade: 'm²', quantidade: 4500, inicio_previsto: '2026-11-01', fim_previsto: '2027-01-31', percentual_realizado: 20 },
  { id: 's4', obra_id: 'o-emlr', item: '4.1', descricao: 'Instalações elétricas', unidade: 'vb', quantidade: 1, inicio_previsto: '2026-10-01', fim_previsto: '2026-12-20', percentual_realizado: 80 },
  { id: 's5', obra_id: 'o-emlr', item: '5.1', descricao: 'Esquadrias de alumínio', unidade: 'un', quantidade: 60, inicio_previsto: '2026-12-01', fim_previsto: '2027-01-31', percentual_realizado: 0 },
  { id: 's6', obra_id: 'o-emlr', item: '6.1', descricao: 'Serviços gerais e limpeza', unidade: 'vb', quantidade: 1, inicio_previsto: '2026-09-01', fim_previsto: '2027-01-31', percentual_realizado: 50 },
]

// Preço: tabela separada, só o gestor lê.
export const mockServicosPrecos = [
  { id: 'sp1', obra_id: 'o-emlr', servico_id: 's1', preco_unitario: 18 },
  { id: 'sp2', obra_id: 'o-emlr', servico_id: 's2', preco_unitario: 145 },
  { id: 'sp3', obra_id: 'o-emlr', servico_id: 's3', preco_unitario: 22 },
  { id: 'sp4', obra_id: 'o-emlr', servico_id: 's4', preco_unitario: 98000 },
  { id: 'sp5', obra_id: 'o-emlr', servico_id: 's5', preco_unitario: 1650 },
  { id: 'sp6', obra_id: 'o-emlr', servico_id: 's6', preco_unitario: 59600 },
]

// Uma semana já passada do Apartamento: n = quantas semanas atrás; cada linha
// é [descrição, responsável, dia da semana (0 = segunda), situação, motivo].
const semanaPassada = (n, linhas) => linhas.map(([descricao, responsavel, d, situacao, motivo = null], i) => ({
  id: `a-s${n}-${i + 1}`, obra_id: 'o-apto302', semana_inicio: naSemana(-7 * n), servico_id: null,
  descricao, responsavel, dia_previsto: naSemana(-7 * n + d), situacao, motivo,
}))
export const mockAtividades = [
  // Apartamento (sem serviço ligado: não tem cronograma)
  { id: 'a1', obra_id: 'o-apto302', semana_inicio: SEGUNDA, servico_id: null, descricao: 'Massa corrida na sala e cozinha', responsavel: 'Equipe do Zé', dia_previsto: naSemana(0), situacao: 'Concluída', motivo: null },
  { id: 'a2', obra_id: 'o-apto302', semana_inicio: SEGUNDA, servico_id: null, descricao: 'Gesso no teto da sala', responsavel: 'Gesso Fino', dia_previsto: naSemana(3), situacao: 'Concluída', motivo: null },
  { id: 'a3', obra_id: 'o-apto302', semana_inicio: SEGUNDA, servico_id: null, descricao: 'Instalar tomadas da cozinha', responsavel: 'Elétrica', dia_previsto: naSemana(5), situacao: 'Planejada', motivo: null },
  { id: 'a4', obra_id: 'o-apto302', semana_inicio: SEGUNDA, servico_id: null, descricao: 'Primeira demão na suíte', responsavel: 'Equipe do Zé', dia_previsto: naSemana(5), situacao: 'Planejada', motivo: null },
  // Apartamento: as 8 semanas anteriores (PPC subindo de 40% para 80%), com
  // causas variadas nas "Não feita" para o Pareto dos Relatórios.
  ...semanaPassada(8, [
    ['Contrapiso da sala', 'Equipe do Zé', 0, 'Concluída'],
    ['Chapisco da cozinha', 'Equipe do Zé', 1, 'Não feita', 'chuva'],
    ['Retirar azulejo da área de serviço', 'Serventes', 2, 'Concluída'],
    ['Rasgos para a fiação da sala', 'Elétrica', 3, 'Não feita', 'faltou mão de obra'],
    ['Subir blocos para a área de serviço', 'Serventes', 4, 'Não feita', 'material não chegou'],
  ]),
  ...semanaPassada(7, [
    ['Contrapiso da área de serviço', 'Equipe do Zé', 0, 'Concluída'],
    ['Chapisco da cozinha', 'Equipe do Zé', 1, 'Não feita', 'chuva'],
    ['Retirar entulho pelo elevador', 'Serventes', 2, 'Não feita', 'aguardando liberação do síndico'],
    ['Rasgos para a fiação da sala', 'Elétrica', 3, 'Concluída'],
  ]),
  ...semanaPassada(6, [
    ['Estrutura do drywall da sala', 'Drywall Prumo Certo', 0, 'Concluída'],
    ['Chapisco da cozinha', 'Equipe do Zé', 1, 'Concluída'],
    ['Reboco da parede da pia', 'Equipe do Zé', 2, 'Não feita', 'chuva'],
    ['Passar eletrodutos da sala', 'Elétrica', 3, 'Concluída'],
    ['Placas de drywall do quarto 1', 'Drywall Prumo Certo', 4, 'Não feita', 'material não chegou'],
  ]),
  ...semanaPassada(5, [
    ['Reboco da parede da pia', 'Equipe do Zé', 0, 'Concluída'],
    ['Placas de drywall do quarto 1', 'Drywall Prumo Certo', 1, 'Concluída'],
    ['Furar a laje para o ralo', 'Hidráulica Gota', 2, 'Não feita', 'equipamento quebrado'],
    ['Passar eletrodutos dos quartos', 'Elétrica', 3, 'Concluída'],
    ['Juntas do drywall da sala', 'Drywall Prumo Certo', 4, 'Não feita', 'faltou mão de obra'],
  ]),
  ...semanaPassada(4, [
    ['Juntas do drywall da sala', 'Drywall Prumo Certo', 0, 'Concluída'],
    ['Furar a laje para o ralo', 'Hidráulica Gota', 0, 'Concluída'],
    ['Reboco da cozinha, parede do fogão', 'Equipe do Zé', 1, 'Não feita', 'chuva'],
    ['Sanca de gesso da sala', 'Gesso Fino', 2, 'Concluída'],
    ['Passar fiação da sala', 'Elétrica', 3, 'Concluída'],
    ['Teste do ramal da cozinha', 'Hidráulica Gota', 4, 'Não feita', 'serviço anterior atrasou'],
  ]),
  ...semanaPassada(3, [
    ['Reboco da cozinha, parede do fogão', 'Equipe do Zé', 0, 'Concluída'],
    ['Pontos de água da cozinha', 'Hidráulica Gota', 1, 'Concluída'],
    ['Placas de drywall do quarto 2', 'Drywall Prumo Certo', 2, 'Não feita', 'material não chegou'],
    ['Passar fiação dos quartos', 'Elétrica', 3, 'Concluída'],
  ]),
  ...semanaPassada(2, [
    ['Placas de drywall do quarto 2', 'Drywall Prumo Certo', 0, 'Concluída'],
    ['Juntas do drywall do quarto 2', 'Drywall Prumo Certo', 2, 'Concluída'],
    ['Reboco das paredes da cozinha', 'Equipe do Zé', 1, 'Concluída'],
    ['Subir o porcelanato pelo elevador', 'Serventes', 3, 'Não feita', 'aguardando liberação do síndico'],
    ['Forro de gesso da cozinha', 'Gesso Fino', 4, 'Concluída'],
  ]),
  ...semanaPassada(1, [
    ['Lixar paredes da suíte', 'Equipe do Zé', 0, 'Concluída'],
    ['Regularizar contrapiso da área de serviço', 'Equipe do Zé', 1, 'Concluída'],
    ['Vedar a janela da sala', 'Equipe do Zé', 2, 'Não feita', 'chuva'],
    ['Fiação nova da cozinha', 'Elétrica', 3, 'Concluída'],
    ['Retirar revestimento do banheiro social', 'Serventes', 4, 'Concluída'],
  ]),
  // Escola
  { id: 'a5', obra_id: 'o-emlr', semana_inicio: SEGUNDA, servico_id: 's2', descricao: 'Telhado bloco B — terminar madeiramento', responsavel: 'Equipe do telhado', dia_previsto: naSemana(1), situacao: 'Concluída', motivo: null },
  { id: 'a6', obra_id: 'o-emlr', semana_inicio: SEGUNDA, servico_id: 's3', descricao: 'Pintura salas 1 a 4', responsavel: 'Pintores', dia_previsto: naSemana(3), situacao: 'Em andamento', motivo: null },
  { id: 'a7', obra_id: 'o-emlr', semana_inicio: SEGUNDA, servico_id: 's4', descricao: 'Fiação do bloco A', responsavel: 'Elétrica', dia_previsto: naSemana(2), situacao: 'Não feita', motivo: 'material não chegou' },
  { id: 'a8', obra_id: 'o-emlr', semana_inicio: SEGUNDA, servico_id: 's6', descricao: 'Limpeza do pátio', responsavel: 'Serventes', dia_previsto: naSemana(4), situacao: 'Planejada', motivo: null },
]

// ------------------------------------------------------------
// PLANEJAMENTO (Last Planner): a EAP. Uma lista só, lida pelas 4 abas
// (EAP, Longo, Médio e Curto prazo). pai_id null = grupo; com pai_id =
// subatividade. O código (1, 1.1...) NÃO é guardado: sai da ordem.
// Situação: as mesmas do plano (SITUACOES_ATIVIDADE). "Impedida" não é
// situação: é ter restrição aberta (mockRestricoes).
// Semana atual no Apartamento: 6 atividades (4.2 entra acumulada, por
// estar atrasada), 2 concluídas → PPC de 33%.
// ------------------------------------------------------------
export const mockEap = [
  // Apartamento: a reforma completa
  { id: 'p1', obra_id: 'o-apto302', pai_id: null, ordem: 1, titulo: 'Demolição', inicio: naSemana(-14), fim: naSemana(-10), percentual: 100, situacao: 'Concluída', responsavel: null, servico_id: null, motivo: null, arquivada: false },
  { id: 'p1a', obra_id: 'o-apto302', pai_id: 'p1', ordem: 1, titulo: 'Retirar revestimento e piso da cozinha', inicio: naSemana(-14), fim: naSemana(-10), percentual: 100, situacao: 'Concluída', responsavel: 'Equipe do Zé', servico_id: null, motivo: null, arquivada: false },
  { id: 'p2', obra_id: 'o-apto302', pai_id: null, ordem: 2, titulo: 'Hidráulica', inicio: naSemana(-3), fim: naSemana(2), percentual: 60, situacao: 'Em andamento', responsavel: null, servico_id: null, motivo: null, arquivada: false },
  { id: 'p2a', obra_id: 'o-apto302', pai_id: 'p2', ordem: 1, titulo: 'Pontos de água da cozinha', inicio: naSemana(-3), fim: naSemana(1), percentual: 100, situacao: 'Concluída', responsavel: 'Hidráulica Silva', servico_id: null, motivo: null, arquivada: false },
  { id: 'p2b', obra_id: 'o-apto302', pai_id: 'p2', ordem: 2, titulo: 'Teste de estanqueidade', inicio: naSemana(2), fim: naSemana(2), percentual: 0, situacao: 'Planejada', responsavel: 'Hidráulica Silva', servico_id: null, motivo: null, arquivada: false },
  { id: 'p3', obra_id: 'o-apto302', pai_id: null, ordem: 3, titulo: 'Elétrica', inicio: naSemana(-3), fim: naSemana(4), percentual: 40, situacao: 'Em andamento', responsavel: null, servico_id: null, motivo: null, arquivada: false },
  { id: 'p3a', obra_id: 'o-apto302', pai_id: 'p3', ordem: 1, titulo: 'Passar fiação nova', inicio: naSemana(-3), fim: naSemana(4), percentual: 60, situacao: 'Em andamento', responsavel: 'Elétrica', servico_id: null, motivo: null, arquivada: false },
  { id: 'p3b', obra_id: 'o-apto302', pai_id: 'p3', ordem: 2, titulo: 'Instalar tomadas da cozinha', inicio: naSemana(3), fim: naSemana(4), percentual: 0, situacao: 'Planejada', responsavel: 'Elétrica', servico_id: null, motivo: null, arquivada: false },
  { id: 'p4', obra_id: 'o-apto302', pai_id: null, ordem: 4, titulo: 'Reboco', inicio: naSemana(-7), fim: naSemana(0), percentual: 85, situacao: 'Em andamento', responsavel: null, servico_id: null, motivo: null, arquivada: false },
  { id: 'p4a', obra_id: 'o-apto302', pai_id: 'p4', ordem: 1, titulo: 'Regularizar contrapiso da sala', inicio: naSemana(-7), fim: naSemana(-3), percentual: 70, situacao: 'Em andamento', responsavel: 'Equipe do Zé', servico_id: null, motivo: null, arquivada: false },
  { id: 'p4b', obra_id: 'o-apto302', pai_id: 'p4', ordem: 2, titulo: 'Reboco das paredes da cozinha', inicio: naSemana(-4), fim: naSemana(0), percentual: 100, situacao: 'Concluída', responsavel: 'Equipe do Zé', servico_id: null, motivo: null, arquivada: false },
  { id: 'p5', obra_id: 'o-apto302', pai_id: null, ordem: 5, titulo: 'Acabamento', inicio: naSemana(7), fim: naSemana(16), percentual: 0, situacao: 'Planejada', responsavel: null, servico_id: null, motivo: null, arquivada: false },
  { id: 'p5a', obra_id: 'o-apto302', pai_id: 'p5', ordem: 1, titulo: 'Assentar porcelanato da cozinha', inicio: naSemana(7), fim: naSemana(11), percentual: 0, situacao: 'Planejada', responsavel: 'Equipe do Zé', servico_id: null, motivo: null, arquivada: false },
  // Forro e drywall: um pouco atrasado (previsto x real separados na Curva S).
  { id: 'p8', obra_id: 'o-apto302', pai_id: null, ordem: 6, titulo: 'Forro e drywall', inicio: naSemana(-42), fim: naSemana(21), percentual: 60, situacao: 'Em andamento', responsavel: null, servico_id: null, motivo: null, arquivada: false },
  { id: 'p8a', obra_id: 'o-apto302', pai_id: 'p8', ordem: 1, titulo: 'Paredes de drywall da sala e dos quartos', inicio: naSemana(-42), fim: naSemana(-7), percentual: 80, situacao: 'Em andamento', responsavel: 'Drywall Prumo Certo', servico_id: null, motivo: null, arquivada: false },
  { id: 'p8b', obra_id: 'o-apto302', pai_id: 'p8', ordem: 2, titulo: 'Forro e sancas de gesso', inicio: naSemana(-28), fim: naSemana(21), percentual: 40, situacao: 'Em andamento', responsavel: 'Gesso Fino', servico_id: null, motivo: null, arquivada: false },
  // Escola: poucos registros, ligados aos serviços do cronograma
  { id: 'p6', obra_id: 'o-emlr', pai_id: null, ordem: 1, titulo: 'Cobertura', inicio: naSemana(-4), fim: naSemana(9), percentual: 70, situacao: 'Em andamento', responsavel: null, servico_id: 's2', motivo: null, arquivada: false },
  { id: 'p6a', obra_id: 'o-emlr', pai_id: 'p6', ordem: 1, titulo: 'Telhas do bloco B', inicio: naSemana(0), fim: naSemana(4), percentual: 30, situacao: 'Em andamento', responsavel: 'Equipe do telhado', servico_id: 's2', motivo: null, arquivada: false },
  { id: 'p7', obra_id: 'o-emlr', pai_id: null, ordem: 2, titulo: 'Quadro elétrico do bloco A', inicio: naSemana(1), fim: naSemana(3), percentual: 0, situacao: 'Planejada', responsavel: 'Elétrica', servico_id: 's4', motivo: null, arquivada: false },
]

// Calendário de trabalho de cada obra (somam aos feriados nacionais).
// O Apartamento não tem: usa o padrão (segunda a sexta). A Escola trabalha
// sábado e tem um feriado municipal inventado.
export const mockCalendarios = [
  { id: 'cal1', obra_id: 'o-emlr', dias: [1, 2, 3, 4, 5, 6], feriados: [naSemana(1)] },
]

// Restrições (impedimentos) do Lookahead. semana_inicio = a coluna
// (segunda-feira) em que ela aparece no quadro.
export const mockRestricoes = [
  { id: 'r1', obra_id: 'o-apto302', atividade_id: 'p2b', descricao: 'Alugar bomba de teste de pressão', tipo: 'Equipamento', prazo: naSemana(1), responsavel: 'Ricardo Alves', semana_inicio: SEGUNDA, resolvida: false },
  { id: 'r2', obra_id: 'o-apto302', atividade_id: 'p3b', descricao: 'Tomadas 20 A não chegaram', tipo: 'Material', prazo: naSemana(2), responsavel: 'Josué Pereira', semana_inicio: SEGUNDA, resolvida: false },
  { id: 'r3', obra_id: 'o-apto302', atividade_id: 'p5a', descricao: 'Cliente escolher o porcelanato', tipo: 'Projeto', prazo: naSemana(4), responsavel: 'Ricardo Alves', semana_inicio: naSemana(7), resolvida: false },
  { id: 'r4', obra_id: 'o-apto302', atividade_id: 'p4b', descricao: 'Liberar elevador de carga com o síndico', tipo: 'Logística', prazo: naSemana(-5), responsavel: 'Josué Pereira', semana_inicio: naSemana(-7), resolvida: true },
  { id: 'r6', obra_id: 'o-apto302', atividade_id: 'p4a', descricao: 'Equipe do contrapiso só volta depois de outra obra', tipo: 'Mão de Obra', prazo: naSemana(-3), responsavel: 'Ricardo Alves', semana_inicio: naSemana(-7), resolvida: false },
  { id: 'r7', obra_id: 'o-apto302', atividade_id: 'p3b', descricao: 'Desligar o disjuntor geral com o síndico avisado', tipo: 'Segurança', prazo: naSemana(9), responsavel: 'Josué Pereira', semana_inicio: naSemana(14), resolvida: false },
  { id: 'r5', obra_id: 'o-emlr', atividade_id: 'p7', descricao: 'Projeto do quadro sem aprovação da prefeitura', tipo: 'Projeto', prazo: naSemana(1), responsavel: 'Camila Duarte', semana_inicio: SEGUNDA, resolvida: false },
]

// Medições: só a Escola tem.
export const mockMedicoes = [
  { id: 'md1', obra_id: 'o-emlr', mes_referencia: mesAtras(3), situacao: 'Aprovada' },
  { id: 'md2', obra_id: 'o-emlr', mes_referencia: mesAtras(2), situacao: 'Aprovada' },
  { id: 'md3', obra_id: 'o-emlr', mes_referencia: mesAtras(1), situacao: 'Enviada' },
  { id: 'md4', obra_id: 'o-emlr', mes_referencia: mesAtras(0), situacao: 'Rascunho' },
]

// ── Materiais (Fase 4) ─────────────────────────────────────────
// Catálogo: cadastro compartilhado entre as obras (como fornecedores), sem obra_id.
export const mockMateriais = [
  { id: 'mat-cimento', nome: 'Cimento CP II 50 kg', unidade: 'saco', categoria: 'Grosso' },
  { id: 'mat-areia', nome: 'Areia média', unidade: 'm³', categoria: 'Grosso' },
  { id: 'mat-brita', nome: 'Brita 1', unidade: 'm³', categoria: 'Grosso' },
  { id: 'mat-bloco', nome: 'Bloco cerâmico 9×19×19', unidade: 'milheiro', categoria: 'Grosso' },
  { id: 'mat-argamassa', nome: 'Argamassa AC-III 20 kg', unidade: 'saco', categoria: 'Grosso' },
  { id: 'mat-gesso', nome: 'Placa de gesso acartonado', unidade: 'placa', categoria: 'Acabamento' },
  { id: 'mat-porcelanato', nome: 'Porcelanato 60×60', unidade: 'm²', categoria: 'Acabamento' },
  { id: 'mat-rejunte', nome: 'Rejunte flexível', unidade: 'kg', categoria: 'Acabamento' },
  { id: 'mat-tinta', nome: 'Tinta acrílica fosca 18 L', unidade: 'lata', categoria: 'Acabamento' },
  { id: 'mat-massa', nome: 'Massa corrida 25 kg', unidade: 'balde', categoria: 'Acabamento' },
  { id: 'mat-cabo', nome: 'Cabo flexível 2,5 mm (100 m)', unidade: 'rolo', categoria: 'Instalações' },
  { id: 'mat-tubo', nome: 'Tubo PVC soldável 25 mm', unidade: 'barra', categoria: 'Instalações' },
]

// Pedidos: Apartamento com 9, espalhados pelas 5 colunas (1 atrasado, 2 críticos,
// 1 recebido com problema); Escola com 3.
const semRecebimento = { qtd_recebida: null, qtd_bate_nf: null, estado_ok: null, avarias: null, observacao_recebimento: null }
const recebidoOk = (qtd_recebida, observacao_recebimento = null) => (
  { qtd_recebida, qtd_bate_nf: true, estado_ok: true, avarias: null, observacao_recebimento })
export const mockPedidos = [
  { id: 'pd1', obra_id: 'o-apto302', material_id: 'mat-porcelanato', quantidade: 42, frente: 'Banheiro social', prioridade: 'Crítico', situacao: 'Solicitar', fornecedor_id: null, previsao_entrega: null, ...semRecebimento },
  { id: 'pd2', obra_id: 'o-apto302', material_id: 'mat-rejunte', quantidade: 8, frente: 'Banheiro social', prioridade: 'Normal', situacao: 'Solicitar', fornecedor_id: null, previsao_entrega: null, ...semRecebimento },
  { id: 'pd3', obra_id: 'o-apto302', material_id: 'mat-argamassa', quantidade: 20, frente: 'Banheiro social', prioridade: 'Normal', situacao: 'Em cotação', fornecedor_id: null, previsao_entrega: null, ...semRecebimento },
  { id: 'pd4', obra_id: 'o-apto302', material_id: 'mat-tinta', quantidade: 6, frente: 'Sala e quartos', prioridade: 'Normal', situacao: 'Em cotação', fornecedor_id: null, previsao_entrega: null, ...semRecebimento },
  { id: 'pd5', obra_id: 'o-apto302', material_id: 'mat-cabo', quantidade: 3, frente: 'Cozinha', prioridade: 'Crítico', situacao: 'Comprado', fornecedor_id: 'f-eletrica', previsao_entrega: dia(-2), ...semRecebimento },
  { id: 'pd6', obra_id: 'o-apto302', material_id: 'mat-massa', quantidade: 10, frente: 'Sala e quartos', prioridade: 'Normal', situacao: 'Comprado', fornecedor_id: 'f-tintas', previsao_entrega: dia(1), ...semRecebimento },
  { id: 'pd7', obra_id: 'o-apto302', material_id: 'mat-gesso', quantidade: 30, frente: 'Teto da sala', prioridade: 'Normal', situacao: 'No almoxarifado', fornecedor_id: 'f-gesso', previsao_entrega: dia(-8), ...recebidoOk(30, 'Guardadas no quarto dos fundos') },
  { id: 'pd8', obra_id: 'o-apto302', material_id: 'mat-tubo', quantidade: 12, frente: 'Banheiro social', prioridade: 'Normal', situacao: 'No almoxarifado', fornecedor_id: 'f-pedra', previsao_entrega: dia(-3), qtd_recebida: 10, qtd_bate_nf: false, estado_ok: true, avarias: 'Vieram 10 barras; a nota diz 12', observacao_recebimento: 'Fornecedor promete as 2 barras na próxima entrega' },
  { id: 'pd9', obra_id: 'o-apto302', material_id: 'mat-cimento', quantidade: 15, frente: 'Área de serviço', prioridade: 'Normal', situacao: 'Entregue na frente', fornecedor_id: 'f-pedra', previsao_entrega: dia(-16), ...recebidoOk(15) },
  { id: 'pd10', obra_id: 'o-emlr', material_id: 'mat-bloco', quantidade: 2, frente: 'Muro do pátio', prioridade: 'Crítico', situacao: 'Comprado', fornecedor_id: 'f-pedra', previsao_entrega: dia(3), ...semRecebimento },
  { id: 'pd11', obra_id: 'o-emlr', material_id: 'mat-tinta', quantidade: 40, frente: 'Salas 1 a 4', prioridade: 'Normal', situacao: 'Em cotação', fornecedor_id: null, previsao_entrega: null, ...semRecebimento },
  { id: 'pd12', obra_id: 'o-emlr', material_id: 'mat-areia', quantidade: 6, frente: 'Muro do pátio', prioridade: 'Normal', situacao: 'No almoxarifado', fornecedor_id: 'f-pedra', previsao_entrega: dia(-4), ...recebidoOk(6) },
]

// Cada mudança de coluna: { situacao, data }. Daqui saem os dias na coluna e o prazo.
const passos = (pedidoId, obraId, ...diasAtras) => diasAtras.map((n, i) => (
  { id: `${pedidoId}-h${i + 1}`, obra_id: obraId, pedido_id: pedidoId, situacao: SITUACOES_PEDIDO[i], data: dia(n) }))
export const mockPedidoHistorico = [
  ...passos('pd1', 'o-apto302', -1),
  ...passos('pd2', 'o-apto302', 0),
  ...passos('pd3', 'o-apto302', -4, -2),
  ...passos('pd4', 'o-apto302', -3, -3),
  ...passos('pd5', 'o-apto302', -9, -7, -5),
  ...passos('pd6', 'o-apto302', -6, -4, -1),
  ...passos('pd7', 'o-apto302', -15, -13, -11, -8),
  ...passos('pd8', 'o-apto302', -10, -9, -7, -3),
  ...passos('pd9', 'o-apto302', -20, -19, -18, -16, -14),
  ...passos('pd10', 'o-emlr', -6, -5, -2),
  ...passos('pd11', 'o-emlr', -5, -2),
  ...passos('pd12', 'o-emlr', -9, -8, -6, -4),
]

// ── Estoque (Fase 4) ───────────────────────────────────────────
// Um insumo por material em cada obra, com o saldo mínimo. O saldo não é
// guardado: sai dos movimentos (entradas menos saídas).
// Apartamento: gesso ok (18, mín. 10); tubo CRÍTICO (6, mín. 8); cimento
// CRÍTICO (0, mín. 10). Escola: areia ok (3,5, mín. 2).
export const mockInsumos = [
  { id: 'in1', obra_id: 'o-apto302', material_id: 'mat-gesso', saldo_minimo: 10 },
  { id: 'in2', obra_id: 'o-apto302', material_id: 'mat-tubo', saldo_minimo: 8 },
  { id: 'in3', obra_id: 'o-apto302', material_id: 'mat-cimento', saldo_minimo: 10 },
  { id: 'in4', obra_id: 'o-emlr', material_id: 'mat-areia', saldo_minimo: 2 },
]

const mov = (id, obra_id, insumo_id, tipo, quantidade, n, frente, origem, pedido_id = null, observacao = null) => (
  { id, obra_id, insumo_id, tipo, quantidade, data: dia(n), frente, origem, pedido_id, observacao })
export const mockMovimentos = [
  mov('mv1', 'o-apto302', 'in3', 'Entrada', 15, -16, 'Área de serviço', 'Pedido', 'pd9'),
  mov('mv2', 'o-apto302', 'in3', 'Saída', 15, -14, 'Área de serviço', 'Pedido', 'pd9'),
  mov('mv3', 'o-apto302', 'in1', 'Entrada', 30, -8, 'Teto da sala', 'Pedido', 'pd7', 'Guardadas no quarto dos fundos'),
  mov('mv4', 'o-apto302', 'in1', 'Saída', 12, -5, 'Teto da sala', 'Manual'),
  mov('mv5', 'o-apto302', 'in2', 'Entrada', 10, -3, 'Banheiro social', 'Pedido', 'pd8', 'Fornecedor promete as 2 barras na próxima entrega'),
  mov('mv6', 'o-apto302', 'in2', 'Saída', 4, -1, 'Banheiro social', 'Manual', null, 'Ramal da pia'),
  mov('mv7', 'o-emlr', 'in4', 'Entrada', 6, -4, 'Muro do pátio', 'Pedido', 'pd12'),
  mov('mv8', 'o-emlr', 'in4', 'Saída', 2.5, -2, 'Muro do pátio', 'Manual'),
]

// ── Contratos de empreiteiros e suas medições ────────────────────
// Não confundir com mockContratos (o valor da obra com o cliente) nem com
// mockMedicoes (a medição do cliente). Aqui é o que a obra paga a quem executa.
// Apartamento: um em cada coluna; Gesso (Global, R$ 30.000,00, 1 boletim de
// R$ 12.000,00 = 40%) e Drywall (Por escopo, R$ 30.000,00, 2 boletins de
// R$ 9.200,00 e R$ 9.000,00 = R$ 18.200,00, 60,7%) ativos; Elétrica concluída
// com 100% medido. Escola: pintura ativa sem boletim e forro em aprovação.
export const mockContratosEmpreiteiro = [
  { id: 'ce1', obra_id: 'o-apto302', fornecedor_id: 'f-gesso', descricao: 'Forro e sancas de gesso', situacao: 'Aprovado / Ativo', tipo_valor: 'Global', valor_global: 30000 },
  { id: 'ce2', obra_id: 'o-apto302', fornecedor_id: 'f-drywall', descricao: 'Paredes de drywall da sala e dos quartos', situacao: 'Aprovado / Ativo', tipo_valor: 'Por escopo', valor_global: null },
  { id: 'ce3', obra_id: 'o-apto302', fornecedor_id: 'f-pintura', descricao: 'Pintura interna completa', situacao: 'Em Elaboração', tipo_valor: null, valor_global: null },
  { id: 'ce4', obra_id: 'o-apto302', fornecedor_id: 'f-marmoraria', descricao: 'Bancadas de granito da cozinha e dos banheiros', situacao: 'Em Elaboração', tipo_valor: null, valor_global: null },
  { id: 'ce5', obra_id: 'o-apto302', fornecedor_id: 'f-hidraulica', descricao: 'Troca dos ramais dos banheiros', situacao: 'Enviado p/ Aprovação', tipo_valor: null, valor_global: null },
  { id: 'ce6', obra_id: 'o-apto302', fornecedor_id: 'f-eletrica', descricao: 'Troca do quadro de distribuição', situacao: 'Concluído', tipo_valor: 'Global', valor_global: 4800 },
  { id: 'ce7', obra_id: 'o-emlr', fornecedor_id: 'f-pintura', descricao: 'Pintura das salas de aula', situacao: 'Aprovado / Ativo', tipo_valor: 'Por escopo', valor_global: null },
  { id: 'ce8', obra_id: 'o-emlr', fornecedor_id: 'f-gesso', descricao: 'Forro do refeitório', situacao: 'Enviado p/ Aprovação', tipo_valor: null, valor_global: null },
]

// Itens dos contratos Por escopo. Drywall: 16.000 + 8.000 + 6.000 = R$ 30.000,00.
// Pintura da escola: 21.600 + 2.600 = R$ 24.200,00.
export const mockItensContratoEmpreiteiro = [
  { id: 'ie1', obra_id: 'o-apto302', contrato_id: 'ce2', descricao: 'Placas de drywall', unidade: 'm²', quantidade: 200, preco_unitario: 80, ordem: 1 },
  { id: 'ie2', obra_id: 'o-apto302', contrato_id: 'ce2', descricao: 'Tratamento de juntas', unidade: 'm²', quantidade: 200, preco_unitario: 40, ordem: 2 },
  { id: 'ie3', obra_id: 'o-apto302', contrato_id: 'ce2', descricao: 'Tabica', unidade: 'm', quantidade: 50, preco_unitario: 120, ordem: 3 },
  { id: 'ie4', obra_id: 'o-emlr', contrato_id: 'ce7', descricao: 'Pintura acrílica das paredes', unidade: 'm²', quantidade: 1200, preco_unitario: 18, ordem: 1 },
  { id: 'ie5', obra_id: 'o-emlr', contrato_id: 'ce7', descricao: 'Pintura das portas', unidade: 'un', quantidade: 40, preco_unitario: 65, ordem: 2 },
]

// Boletins numerados por contrato. `valor` só no Global; no Por escopo o valor
// sai das linhas (quantidade × preço do item).
export const mockBoletinsEmpreiteiro = [
  { id: 'be1', obra_id: 'o-apto302', contrato_id: 'ce1', numero: 1, data: dia(-10), valor: 12000 },
  { id: 'be2', obra_id: 'o-apto302', contrato_id: 'ce2', numero: 1, data: dia(-20), valor: null },
  { id: 'be3', obra_id: 'o-apto302', contrato_id: 'ce2', numero: 2, data: dia(-6), valor: null },
  { id: 'be4', obra_id: 'o-apto302', contrato_id: 'ce6', numero: 1, data: dia(-40), valor: 2400 },
  { id: 'be5', obra_id: 'o-apto302', contrato_id: 'ce6', numero: 2, data: dia(-25), valor: 2400 },
]

// Boletim 1 do drywall: 80×80 + 40×40 + 10×120 = R$ 9.200,00.
// Boletim 2: 60×80 + 60×40 + 15×120 = R$ 9.000,00.
export const mockLinhasBoletimEmpreiteiro = [
  { id: 'lb1', obra_id: 'o-apto302', boletim_id: 'be2', item_id: 'ie1', quantidade: 80 },
  { id: 'lb2', obra_id: 'o-apto302', boletim_id: 'be2', item_id: 'ie2', quantidade: 40 },
  { id: 'lb3', obra_id: 'o-apto302', boletim_id: 'be2', item_id: 'ie3', quantidade: 10 },
  { id: 'lb4', obra_id: 'o-apto302', boletim_id: 'be3', item_id: 'ie1', quantidade: 60 },
  { id: 'lb5', obra_id: 'o-apto302', boletim_id: 'be3', item_id: 'ie2', quantidade: 60 },
  { id: 'lb6', obra_id: 'o-apto302', boletim_id: 'be3', item_id: 'ie3', quantidade: 15 },
]

// ── Qualidade (Fase 5) ────────────────────────────────────────
// "Foto" de exemplo: um desenho com legenda, para a grade não ficar sem imagem.
// Foto de verdade só entra quando o banco (e o Storage) forem ligados.
function fotoDeExemplo(legenda, cor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${cor}"/>`
    + '<path d="M0 230 L120 150 L200 210 L280 130 L400 220 L400 300 L0 300Z" fill="rgba(0,0,0,.18)"/>'
    + '<circle cx="320" cy="70" r="28" fill="rgba(255,255,255,.35)"/>'
    + `<text x="20" y="282" font-family="Arial" font-size="22" fill="#fff">${legenda}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

// Pendências da vistoria rápida. `empresa_id` aponta para o cadastro de
// fornecedores (quem corrige); `responsavel` é texto livre (quem acompanha).
// Escola: seis, com uma vencida e uma resolvida com evidência. Apartamento: uma só.
export const mockPendencias = [
  {
    id: 'pq1', obra_id: 'o-emlr', numero: 1, descricao: 'Infiltração no forro acima da pia, mancha de 40 cm', local: 'Banheiro masculino', pavimento: 'Térreo',
    empresa_id: 'f-hidraulica', prazo: dia(-3), responsavel: 'Camila Duarte', data_vistoria: dia(-12), vistoriado_por_id: 'u-ricardo',
    situacao: 'Em andamento', foto_url: fotoDeExemplo('Forro manchado', '#7A8A6A'), foto_evidencia_url: null, data_resolucao: null,
    observacoes: `[${dataBR(dia(-5))} 16:20] Hidráulica Gota trocou a conexão; aguardando secar para pintar.\n[${dataBR(dia(-12))} 09:10] Vistoria: vazamento no ramal da pia.`,
  },
  {
    id: 'pq2', obra_id: 'o-emlr', numero: 2, descricao: 'Pintura com escorrimento na parede do quadro', local: 'Sala 3', pavimento: '1º andar',
    empresa_id: 'f-pintura', prazo: dia(4), responsavel: 'Josué Pereira', data_vistoria: dia(-4), vistoriado_por_id: 'u-camila',
    situacao: 'Pendente', foto_url: fotoDeExemplo('Escorrimento', '#9C8F70'), foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
  {
    id: 'pq3', obra_id: 'o-emlr', numero: 3, descricao: 'Tomada sem espelho e fiação aparente', local: 'Corredor', pavimento: 'Térreo',
    empresa_id: 'f-eletrica', prazo: HOJE, responsavel: 'Josué Pereira', data_vistoria: dia(-2), vistoriado_por_id: 'u-josue',
    situacao: 'Pendente', foto_url: fotoDeExemplo('Tomada aberta', '#6B6F5A'), foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
  {
    id: 'pq4', obra_id: 'o-emlr', numero: 4, descricao: 'Porta raspando no piso, não fecha', local: 'Sala 1', pavimento: 'Térreo',
    empresa_id: 'f-pintura', prazo: dia(-8), responsavel: 'Camila Duarte', data_vistoria: dia(-15), vistoriado_por_id: 'u-ricardo',
    situacao: 'Resolvido', foto_url: fotoDeExemplo('Porta raspando', '#8A7A5A'), foto_evidencia_url: fotoDeExemplo('Porta ajustada', '#4F7A5A'),
    data_resolucao: dia(-9), observacoes: `[${dataBR(dia(-9))} 11:45] Porta aplainada e dobradiça trocada.`,
  },
  {
    id: 'pq5', obra_id: 'o-emlr', numero: 5, descricao: 'Forro com placa desalinhada perto da luminária', local: 'Refeitório', pavimento: 'Térreo',
    empresa_id: 'f-gesso', prazo: dia(10), responsavel: 'Camila Duarte', data_vistoria: dia(-1), vistoriado_por_id: 'u-camila',
    situacao: 'Pendente', foto_url: null, foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
  {
    id: 'pq6', obra_id: 'o-emlr', numero: 6, descricao: 'Rejunte falhado no piso do box', local: 'Vestiário feminino', pavimento: 'Térreo',
    empresa_id: 'f-hidraulica', prazo: dia(2), responsavel: 'Josué Pereira', data_vistoria: dia(-3), vistoriado_por_id: 'u-josue',
    situacao: 'Em andamento', foto_url: fotoDeExemplo('Rejunte falhado', '#7F7A66'), foto_evidencia_url: null, data_resolucao: null,
    observacoes: `[${dataBR(dia(-1))} 08:30] Empresa começou a refazer o rejunte.`,
  },
  {
    id: 'pq7', obra_id: 'o-apto302', numero: 1, descricao: 'Bancada da cozinha com risco no granito', local: 'Cozinha', pavimento: null,
    empresa_id: 'f-marmoraria', prazo: dia(6), responsavel: 'Josué Pereira', data_vistoria: dia(-1), vistoriado_por_id: 'u-josue',
    situacao: 'Pendente', foto_url: fotoDeExemplo('Risco no granito', '#5E6152'), foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
  // Apartamento: mais cinco, espalhadas em gesso, drywall e hidráulica (com a
  // marmoraria acima, quatro empresas), duas vencidas e uma resolvida.
  {
    id: 'pq8', obra_id: 'o-apto302', numero: 2, descricao: 'Sanca da sala com trinca na emenda', local: 'Sala', pavimento: null,
    empresa_id: 'f-gesso', prazo: dia(-2), responsavel: 'Josué Pereira', data_vistoria: dia(-9), vistoriado_por_id: 'u-ricardo',
    situacao: 'Pendente', foto_url: fotoDeExemplo('Trinca na sanca', '#8A8F93'), foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
  {
    id: 'pq9', obra_id: 'o-apto302', numero: 3, descricao: 'Placa de drywall amassada perto da porta', local: 'Quarto 1', pavimento: null,
    empresa_id: 'f-drywall', prazo: dia(3), responsavel: 'Josué Pereira', data_vistoria: dia(-5), vistoriado_por_id: 'u-josue',
    situacao: 'Em andamento', foto_url: fotoDeExemplo('Placa amassada', '#9C8F7E'), foto_evidencia_url: null, data_resolucao: null,
    observacoes: `[${dataBR(dia(-2))} 10:15] Drywall Prumo Certo trouxe a placa nova; troca amanhã.`,
  },
  {
    id: 'pq10', obra_id: 'o-apto302', numero: 4, descricao: 'Fissura no forro em volta da luminária', local: 'Cozinha', pavimento: null,
    empresa_id: 'f-gesso', prazo: dia(5), responsavel: 'Josué Pereira', data_vistoria: dia(-2), vistoriado_por_id: 'u-josue',
    situacao: 'Pendente', foto_url: null, foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
  {
    id: 'pq11', obra_id: 'o-apto302', numero: 5, descricao: 'Registro do chuveiro pingando', local: 'Banheiro social', pavimento: null,
    empresa_id: 'f-hidraulica', prazo: dia(-4), responsavel: 'Josué Pereira', data_vistoria: dia(-11), vistoriado_por_id: 'u-ricardo',
    situacao: 'Resolvido', foto_url: fotoDeExemplo('Registro pingando', '#7E9AA0'), foto_evidencia_url: fotoDeExemplo('Registro trocado', '#4F7A5A'),
    data_resolucao: dia(-6), observacoes: `[${dataBR(dia(-6))} 14:30] Reparo do registro trocado.`,
  },
  {
    id: 'pq12', obra_id: 'o-apto302', numero: 6, descricao: 'Tabica descolada no encontro com o teto', local: 'Suíte', pavimento: null,
    empresa_id: 'f-drywall', prazo: dia(-1), responsavel: 'Josué Pereira', data_vistoria: dia(-7), vistoriado_por_id: 'u-josue',
    situacao: 'Pendente', foto_url: fotoDeExemplo('Tabica solta', '#B7A58F'), foto_evidencia_url: null, data_resolucao: null, observacoes: '',
  },
]

// ── Qualidade: FVS ────────────────────────────────────────────
// Modelos de FVS: cadastro COMPARTILHADO entre as obras (sem obra_id), como o
// catálogo de materiais. A vistoria guarda uma CÓPIA dos grupos do modelo, para
// mudar o modelo depois não mexer nas vistorias já feitas.
export const mockModelosFvs = [
  {
    id: 'fvs-imper', codigo: 'FVS-01', nome: 'Impermeabilização — Áreas Molhadas', categoria: 'Impermeabilização', versao: 1,
    grupos: [
      { nome: 'Pré-execução', itens: [
        { id: 'fi-1', titulo: 'Superfície limpa, seca e sem partes soltas' },
        { id: 'fi-2', titulo: 'Cantos e arestas arredondados (meia-cana)' },
        { id: 'fi-3', titulo: 'Ralos e tubos passantes chumbados e reforçados' },
      ] },
      { nome: 'Execução', itens: [
        { id: 'fi-4', titulo: 'Primer aplicado conforme o fabricante' },
        { id: 'fi-5', titulo: 'Número de demãos conforme a especificação' },
        { id: 'fi-6', titulo: 'Tela de reforço nos ralos e nos cantos' },
        { id: 'fi-7', titulo: 'Subida de 30 cm nas paredes (box: 1,80 m)' },
      ] },
      { nome: 'Proteção e acabamento', itens: [
        { id: 'fi-8', titulo: 'Teste de estanqueidade de 72 h sem vazamento' },
        { id: 'fi-9', titulo: 'Proteção mecânica executada' },
        { id: 'fi-10', titulo: 'Área isolada até a proteção ficar pronta' },
      ] },
    ],
  },
  {
    id: 'fvs-ceram', codigo: 'FVS-02', nome: 'Revestimento Cerâmico', categoria: 'Acabamento', versao: 2,
    grupos: [
      { nome: 'Pré-execução', itens: [
        { id: 'fr-1', titulo: 'Base regularizada, prumo e esquadro conferidos' },
        { id: 'fr-2', titulo: 'Peças do mesmo lote e da mesma tonalidade' },
        { id: 'fr-3', titulo: 'Paginação aprovada antes de assentar' },
      ] },
      { nome: 'Execução', itens: [
        { id: 'fr-4', titulo: 'Argamassa colante do tipo especificado (AC-II / AC-III)' },
        { id: 'fr-5', titulo: 'Dupla colagem em peças acima de 30 × 30 cm' },
        { id: 'fr-6', titulo: 'Juntas alinhadas e com espessura uniforme' },
        { id: 'fr-7', titulo: 'Sem peças ocas (teste de percussão)' },
      ] },
    ],
  },
]

const gruposDe = (id) => structuredClone(mockModelosFvs.find((m) => m.id === id).grupos)

// Escola: uma vistoria concluída (impermeabilização) e uma em andamento (cerâmica).
// Apartamento: nenhuma, para ver a tela vazia com o convite.
export const mockVistoriasFvs = [
  {
    id: 'vf1', obra_id: 'o-emlr', modelo_id: 'fvs-imper', modelo_codigo: 'FVS-01', modelo_nome: 'Impermeabilização — Áreas Molhadas', modelo_versao: 1,
    ambiente: 'Banheiro masculino · Térreo', data: dia(-14), inspetor_id: 'u-camila', situacao: 'Concluída', data_conclusao: dia(-12),
    grupos: gruposDe('fvs-imper'),
    respostas: { 'fi-1': 'OK', 'fi-2': 'OK', 'fi-3': 'NC', 'fi-4': 'OK', 'fi-5': 'OK', 'fi-6': 'NC', 'fi-7': 'OK', 'fi-8': 'OK', 'fi-9': 'OK', 'fi-10': 'N.A.' },
  },
  {
    id: 'vf2', obra_id: 'o-emlr', modelo_id: 'fvs-ceram', modelo_codigo: 'FVS-02', modelo_nome: 'Revestimento Cerâmico', modelo_versao: 2,
    ambiente: 'Cozinha do refeitório · Térreo', data: dia(-3), inspetor_id: 'u-josue', situacao: 'Em andamento', data_conclusao: null,
    grupos: gruposDe('fvs-ceram'),
    respostas: { 'fr-1': 'OK', 'fr-2': 'OK', 'fr-3': 'OK', 'fr-4': 'NC', 'fr-6': 'NC' },
  },
]

// Não conformidades: nascem de um item marcado NC. `timeline` é a história, com
// a hora local ('AAAA-MM-DDTHH:MM'). Uma em cada situação, e uma reprovada no meio.
export const mockNaoConformidades = [
  {
    id: 'nc1', obra_id: 'o-emlr', codigo: 'NC-001', vistoria_id: 'vf1', item_id: 'fi-3', titulo: 'Ralos e tubos passantes chumbados e reforçados',
    descricao: 'Ralo do box sem reforço de tela; manta solta na borda.', solucao: 'Refazer o arremate do ralo com tela e nova demão.',
    severidade: 'Alta', responsavel: 'Hidráulica Gota', fotos: [fotoDeExemplo('Ralo sem reforço', '#6E6A5E')], situacao: 'Fechada',
    data_abertura: dia(-14), data_fechamento: dia(-9),
    timeline: [
      { situacao: 'Aberta', texto: 'Aberta na vistoria FVS-01', por: 'Camila Duarte', quando: `${dia(-14)}T10:12` },
      { situacao: 'Encaminhada', texto: 'Encaminhada a Hidráulica Gota', por: 'Camila Duarte', quando: `${dia(-14)}T10:20` },
      { situacao: 'Corrigida', texto: 'Marcada como corrigida', por: 'Josué Pereira', quando: `${dia(-10)}T16:40` },
      { situacao: 'Fechada', texto: 'Aprovada e fechada', por: 'Ricardo Alves', quando: `${dia(-9)}T08:05` },
    ],
  },
  {
    id: 'nc2', obra_id: 'o-emlr', codigo: 'NC-002', vistoria_id: 'vf1', item_id: 'fi-6', titulo: 'Tela de reforço nos ralos e nos cantos',
    descricao: 'Canto entre parede e piso sem tela de reforço.', solucao: 'Aplicar tela e demão extra nos 4 cantos.',
    severidade: 'Média', responsavel: 'Hidráulica Gota', fotos: [], situacao: 'Encaminhada', data_abertura: dia(-14), data_fechamento: null,
    timeline: [
      { situacao: 'Aberta', texto: 'Aberta na vistoria FVS-01', por: 'Camila Duarte', quando: `${dia(-14)}T10:31` },
      { situacao: 'Encaminhada', texto: 'Encaminhada a Hidráulica Gota', por: 'Camila Duarte', quando: `${dia(-14)}T10:35` },
      { situacao: 'Corrigida', texto: 'Marcada como corrigida', por: 'Josué Pereira', quando: `${dia(-6)}T15:10` },
      { situacao: 'Encaminhada', texto: 'Reprovada: tela só em dois cantos. Volta para correção', por: 'Ricardo Alves', quando: `${dia(-5)}T09:00` },
    ],
  },
  {
    id: 'nc3', obra_id: 'o-emlr', codigo: 'NC-003', vistoria_id: 'vf2', item_id: 'fr-4', titulo: 'Argamassa colante do tipo especificado (AC-II / AC-III)',
    descricao: 'Usada AC-I na parede da coifa; o projeto pede AC-III.', solucao: 'Remover as peças da área da coifa e reassentar com AC-III.',
    severidade: 'Alta', responsavel: 'Josué Pereira', fotos: [fotoDeExemplo('Saco de AC-I', '#8A7A5A')], situacao: 'Corrigida', data_abertura: dia(-3), data_fechamento: null,
    timeline: [
      { situacao: 'Aberta', texto: 'Aberta na vistoria FVS-02', por: 'Josué Pereira', quando: `${dia(-3)}T14:18` },
      { situacao: 'Encaminhada', texto: 'Encaminhada a Josué Pereira', por: 'Josué Pereira', quando: `${dia(-3)}T14:25` },
      { situacao: 'Corrigida', texto: 'Marcada como corrigida', por: 'Josué Pereira', quando: `${dia(-1)}T17:02` },
    ],
  },
  {
    id: 'nc4', obra_id: 'o-emlr', codigo: 'NC-004', vistoria_id: 'vf2', item_id: 'fr-6', titulo: 'Juntas alinhadas e com espessura uniforme',
    descricao: 'Juntas de 2 a 5 mm na parede da pia.', solucao: 'Refazer a fileira com espaçador de 3 mm.',
    severidade: 'Baixa', responsavel: 'Josué Pereira', fotos: [], situacao: 'Aberta', data_abertura: dia(-3), data_fechamento: null,
    timeline: [
      { situacao: 'Aberta', texto: 'Aberta na vistoria FVS-02', por: 'Josué Pereira', quando: `${dia(-3)}T14:40` },
    ],
  },
]

// ── Qualidade: Gemba Walk (observações de desperdício) ─────────
// A escola tem 7, cobrindo os 7 tipos; o apartamento tem 1 (para testar a troca de obra).
export const mockObservacoesGemba = [
  {
    id: 'gw1', obra_id: 'o-emlr', data: dia(-6), local: 'Pátio, ao lado da betoneira',
    descricao: 'Dois pedreiros parados 40 min esperando a argamassa ficar pronta', causa_raiz: 'Uma betoneira só para três frentes',
    acao: 'Programar a massa por frente no início do turno', desperdicios: ['Espera', 'Processo desnecessário'],
    responsavel: 'Camila Duarte', prazo: dia(-2), situacao: 'Pendente', autor_id: 'u-ricardo',
    foto_url: fotoDeExemplo('Fila na betoneira', '#7A8A6A'), data_resolucao: null,
  },
  {
    id: 'gw2', obra_id: 'o-emlr', data: dia(-4), local: 'Sala 3 · 1º andar',
    descricao: 'Reboco da parede do quadro refeito por estar fora de prumo', causa_raiz: 'Não houve conferência de prumo antes de rebocar',
    acao: 'Conferir prumo e taliscas antes de liberar o reboco', desperdicios: ['Retrabalho'],
    responsavel: 'Josué Pereira', prazo: dia(3), situacao: 'Em andamento', autor_id: 'u-camila',
    foto_url: fotoDeExemplo('Reboco refeito', '#9C8F70'), data_resolucao: null,
  },
  {
    id: 'gw3', obra_id: 'o-emlr', data: dia(-3), local: 'Portão de serviço',
    descricao: 'Areia descarregada no portão e levada de carrinho até os fundos', causa_raiz: 'Caminhão não entra pelo portão estreito',
    acao: 'Combinar descarga pela lateral, perto da frente de serviço', desperdicios: ['Transporte', 'Movimentação'],
    responsavel: 'Camila Duarte', prazo: HOJE, situacao: 'Pendente', autor_id: 'u-josue',
    foto_url: null, data_resolucao: null,
  },
  {
    id: 'gw4', obra_id: 'o-emlr', data: dia(-9), local: 'Almoxarifado',
    descricao: '30 sacos de cimento empedrando, comprados antes da hora', causa_raiz: 'Compra feita sem olhar o cronograma',
    acao: 'Comprar cimento por semana, conforme o Curto prazo', desperdicios: ['Estoque', 'Superprodução'],
    responsavel: 'Ricardo Alves', prazo: null, situacao: 'Pendente', autor_id: 'u-ricardo',
    foto_url: fotoDeExemplo('Cimento empedrado', '#6B6F5A'), data_resolucao: null,
  },
  {
    id: 'gw5', obra_id: 'o-emlr', data: dia(-12), local: 'Banheiro masculino · Térreo',
    descricao: 'Azulejo assentado antes da impermeabilização secar; foi arrancado', causa_raiz: 'Equipe não sabia o tempo de cura',
    acao: 'Placa de "não assentar" com a data de liberação', desperdicios: ['Retrabalho', 'Espera'],
    responsavel: 'Josué Pereira', prazo: dia(-6), situacao: 'Resolvido', autor_id: 'u-camila',
    foto_url: fotoDeExemplo('Azulejo arrancado', '#8A7A5A'), data_resolucao: dia(-7),
  },
  {
    id: 'gw6', obra_id: 'o-emlr', data: dia(-2), local: 'Corredor · Térreo',
    descricao: 'Eletricista vai três vezes ao almoxarifado por turno buscar material', causa_raiz: 'Material não é separado por tarefa',
    acao: 'Montar kit do dia na véspera', desperdicios: ['Movimentação'],
    responsavel: 'Camila Duarte', prazo: dia(5), situacao: 'Em andamento', autor_id: 'u-josue',
    foto_url: null, data_resolucao: null,
  },
  {
    id: 'gw7', obra_id: 'o-emlr', data: dia(-1), local: 'Refeitório',
    descricao: 'Forro cortado em excesso: sobraram 12 placas inteiras cortadas à toa', causa_raiz: 'Cortaram todas antes de medir o vão final',
    acao: 'Cortar por ambiente, depois de medir', desperdicios: ['Superprodução'],
    responsavel: 'Josué Pereira', prazo: dia(7), situacao: 'Pendente', autor_id: 'u-ricardo',
    foto_url: fotoDeExemplo('Placas cortadas', '#7F7A66'), data_resolucao: null,
  },
  {
    id: 'gw8', obra_id: 'o-apto302', data: dia(-2), local: 'Elevador de serviço',
    descricao: 'Material sobe em várias viagens porque o elevador só pode ser usado até 11h', causa_raiz: 'Regra do condomínio',
    acao: 'Juntar as entregas de material num horário só', desperdicios: ['Transporte', 'Espera'],
    responsavel: 'Josué Pereira', prazo: dia(4), situacao: 'Pendente', autor_id: 'u-josue',
    foto_url: null, data_resolucao: null,
  },
]
