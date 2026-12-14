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
