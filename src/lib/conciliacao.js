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

// ── Montar o que a tela mostra a partir das linhas do banco ─────
// Soma em centavos: 0,1 + 0,2 não pode deixar um pagamento "Parcial" para sempre.
export function somaDosVinculos(vinculos, campo, id) {
  return vinculos.filter((v) => v[campo] === id).reduce((s, v) => s + centavos(v.valor), 0) / 100
}

export function montarPagamento(p, vinculos, nomeDoFornecedor) {
  const vinculado = somaDosVinculos(vinculos, 'pagamento_id', p.id)
  return {
    ...p, valor: Number(p.valor), fornecedor_nome: nomeDoFornecedor(p.fornecedor_id), valor_vinculado: vinculado,
    falta: falta(p.valor, vinculado),
    situacao: situacaoDoPagamento({ valor: p.valor, vinculado, dispensa: Boolean(p.dispensa_motivo) }),
  }
}

export function montarNota(n, vinculos, nomeDoFornecedor) {
  const vinculado = somaDosVinculos(vinculos, 'nota_id', n.id)
  return {
    ...n, valor: Number(n.valor), fornecedor_nome: nomeDoFornecedor(n.fornecedor_id), valor_vinculado: vinculado,
    falta: falta(n.valor, vinculado), situacao: situacaoDaNota({ valor: n.valor, vinculado }),
  }
}

// Erro do banco ao vincular ou dispensar → frase para a tela.
// As travas do banco (23514, 23503 e as de 42501 escritas por nós) já falam português.
export function mensagemDoDinheiro(erro) {
  if (!erro) return null
  const texto = erro.message ?? ''
  if (erro.code === '23505') return 'Este pagamento já está vinculado a esta nota.'
  if (erro.code === '42501' && /permission denied|row-level security/i.test(texto)) return 'Você não tem permissão para fazer isso nesta obra.'
  if (['23514', '23503', '42501'].includes(erro.code)) return texto
  if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. Nada foi gravado; confira a internet e tente de novo.'
  return 'Não foi possível gravar. Nada foi gravado; tente de novo.'
}
