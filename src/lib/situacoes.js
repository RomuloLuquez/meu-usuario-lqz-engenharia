// Listas fechadas do sistema. O texto aqui é IDÊNTICO ao CHECK do banco
// (PRD-FRONTEND, "Listas fechadas"). Mudou aqui, muda na migration, e vice-versa:
// se divergir, o salvamento falha calado.

export const SITUACOES_OBRA = ['Em andamento', 'Paralisada', 'Concluída']
export const TIPOS_OBRA = ['Apartamento', 'Praça', 'Escola', 'Campo', 'Quadra', 'Outro']
export const FORMAS_PAGAMENTO = ['PIX', 'Boleto', 'Transferência', 'Cartão', 'Dinheiro']
export const CATEGORIAS_PAGAMENTO = ['Material', 'Mão de obra', 'Equipamento', 'Serviço terceirizado', 'Taxas e outros']
export const SITUACOES_PAGAMENTO = ['Sem nota', 'Parcial', 'Conciliado', 'Dispensa nota']
export const SITUACOES_NOTA = ['Sem pagamento', 'Parcial', 'Paga']
export const NOTA_RECEBIDA_POR = ['E-mail', 'WhatsApp', 'Em mãos']
export const CLIMAS = ['Sol', 'Nublado', 'Chuva', 'Chuva forte']
export const ORIGENS_EQUIPAMENTO = ['Próprio', 'Locado']
export const SITUACOES_EQUIPAMENTO = ['Em uso', 'Parado', 'Em manutenção', 'Devolvido']
export const SITUACOES_ATIVIDADE = ['Planejada', 'Em andamento', 'Concluída', 'Não feita']
export const TIPOS_RESTRICAO = ['Material', 'Mão de Obra', 'Método', 'Equipamento', 'Projeto', 'Segurança', 'Logística']
export const SITUACOES_MEDICAO = ['Rascunho', 'Enviada', 'Aprovada']
export const SITUACOES_CONTRATO_EMPREITEIRO = ['Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído']
export const TIPOS_VALOR_CONTRATO = ['Global', 'Por escopo']
export const UNIDADES_ITEM_CONTRATO = ['m²', 'm', 'un', 'vb']
export const SITUACOES_PEDIDO = ['Solicitar', 'Em cotação', 'Comprado', 'No almoxarifado', 'Entregue na frente']
export const PRIORIDADES_PEDIDO = ['Normal', 'Crítico']
export const CATEGORIAS_MATERIAL = ['Grosso', 'Acabamento', 'Instalações']
export const TIPOS_MOVIMENTO = ['Entrada', 'Saída']
export const ORIGENS_MOVIMENTO = ['Pedido', 'Manual']
export const PERFIS =['Gestor', 'Engenheiro de Campo', 'Cliente', 'Pendente']
export const PAPEIS_NA_OBRA = ['Engenheiro de Campo', 'Cliente']

// Cor da etiqueta. "Em andamento" e "Concluída" mudam de cor conforme o que
// descrevem (obra ou atividade), por isso a lista vem junto.
const CORES = {
  obra: { 'Em andamento': 'ok', Paralisada: 'aten', 'Concluída': 'neutra' },
  pagamento: { 'Sem nota': 'crit', Parcial: 'aten', Conciliado: 'ok', 'Dispensa nota': 'neutra' },
  nota: { 'Sem pagamento': 'crit', Parcial: 'aten', Paga: 'ok' },
  equipamento: { 'Em uso': 'ok', Parado: 'aten', 'Em manutenção': 'crit', Devolvido: 'neutra' },
  atividade: { Planejada: 'aten', 'Em andamento': 'aten', 'Concluída': 'ok', 'Não feita': 'crit' },
  medicao: { Rascunho: 'neutra', Enviada: 'aten', Aprovada: 'ok' },
  contrato_empreiteiro: { 'Em Elaboração': 'neutra', 'Enviado p/ Aprovação': 'aten', 'Aprovado / Ativo': 'ok', 'Concluído': 'neutra' },
  // O app não tem azul: material grosso usa o musgo claro (info).
  categoria_material: { Grosso: 'info', Acabamento: 'ok', 'Instalações': 'ok' },
}

export function corDaSituacao(lista, situacao) {
  return CORES[lista]?.[situacao] ?? 'neutra'
}
