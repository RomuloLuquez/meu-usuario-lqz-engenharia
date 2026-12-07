// Regras da conciliação: pagamento x nota fiscal.
// No banco, a situação é recalculada por gatilho (PRD-BACKEND, processo 1).
// Aqui fica a MESMA regra, para o mock e para o teste.
import { arredondar, centavos, diasEntre } from './formato.js'

// Quanto ainda falta vincular. Nunca negativo.
export function falta(valor, vinculado) {
  return Math.max(0, arredondar(Number(valor) - Number(vinculado || 0)))
}

export function situacaoDoPagamento({ valor, vinculado = 0, dispensa = false }) {
  if (dispensa) return 'Dispensa nota'
  if (centavos(vinculado) >= centavos(valor)) return 'Conciliado'
  if (centavos(vinculado) > 0) return 'Parcial'
  return 'Sem nota'
}

export function situacaoDaNota({ valor, vinculado = 0 }) {
  if (centavos(vinculado) >= centavos(valor)) return 'Paga'
  if (centavos(vinculado) > 0) return 'Parcial'
  return 'Sem pagamento'
}

export const pagamentoPendente = (p) => p.situacao === 'Sem nota' || p.situacao === 'Parcial'
export const notaPendente = (n) => n.situacao === 'Sem pagamento' || n.situacao === 'Parcial'

// Valor padrão do vínculo: o menor entre o que falta em cada um.
export function valorSugeridoDoVinculo(pagamento, nota) {
  return Math.min(pagamento.falta, nota.falta)
}

// Pode vincular este valor? Devolve o motivo em português, ou null se pode.
export function motivoParaNaoVincular(pagamento, nota, valor) {
  if (!pagamento || !nota) return 'Escolha um pagamento e uma nota.'
  if (pagamento.obra_id !== nota.obra_id) return 'Pagamento e nota são de obras diferentes.'
  if (!(Number(valor) > 0)) return 'O valor do vínculo precisa ser maior que zero.'
  if (centavos(valor) > centavos(pagamento.falta)) return 'O valor passa do que falta vincular no pagamento.'
  if (centavos(valor) > centavos(nota.falta)) return 'O valor passa do que falta vincular na nota.'
  return null
}

// Ordem das notas na coluna da direita.
// Sem pagamento escolhido: mais antigas primeiro.
// Com pagamento escolhido: as do MESMO fornecedor sobem com a marca de sugestão,
// a de valor mais próximo do que falta primeiro.
export function ordenarNotas(notas, pagamento) {
  const porData = (a, b) => a.data_emissao.localeCompare(b.data_emissao)
  if (!pagamento) return [...notas].sort(porData).map((n) => ({ ...n, sugestao: false }))
  const mesmo = (n) => pagamento.fornecedor_id && n.fornecedor_id === pagamento.fornecedor_id
  const distancia = (n) => Math.abs(centavos(n.falta) - centavos(pagamento.falta))
  const sugeridas = notas.filter(mesmo).sort((a, b) => distancia(a) - distancia(b) || porData(a, b))
  const outras = notas.filter((n) => !mesmo(n)).sort(porData)
  return [...sugeridas.map((n) => ({ ...n, sugestao: true })), ...outras.map((n) => ({ ...n, sugestao: false }))]
}

export function diasSemNota(pagamento, hoje) {
  return Math.max(0, diasEntre(pagamento.data_pagamento, hoje))
}
