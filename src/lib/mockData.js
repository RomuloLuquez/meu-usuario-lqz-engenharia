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
// ============================================================

// Vire para false na Etapa 7 (ler do Supabase).
export const USAR_MOCK = true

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

