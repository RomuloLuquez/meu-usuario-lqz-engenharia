// Regras do estoque de materiais de uma obra. Regra pura: sem React, sem banco.
// O saldo NÃO é guardado: é a soma das entradas menos as saídas. Assim ele
// nunca diverge do histórico de movimentos.
import { lerQuantidade } from './materiais.js'

// Quantidades podem ter fração (2,5 m³): arredonda em milésimos para a soma
// de 0,1 + 0,2 não virar 0,30000000000000004.
const milesimos = (v) => Math.round(Number(v) * 1000)

export function saldoDosMovimentos(movimentos) {
  const total = movimentos.reduce((s, m) => s + (m.tipo === 'Entrada' ? 1 : -1) * milesimos(m.quantidade), 0)
  return total / 1000
}

// Crítico: saldo no mínimo ou abaixo dele.
export const insumoCritico = (saldo, minimo) => milesimos(saldo) <= milesimos(minimo ?? 0)

export const contarCriticos = (insumos) => insumos.filter((i) => insumoCritico(i.saldo, i.saldo_minimo)).length

// Tira acento e caixa para a busca achar "gesso" em "Placa de Gesso".
const normal = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function filtrarInsumos(insumos, { busca = '', soCriticos = false } = {}) {
  const termo = normal(busca).trim()
  return insumos
    .filter((i) => !termo || normal(i.material_nome).includes(termo))
    .filter((i) => !soCriticos || insumoCritico(i.saldo, i.saldo_minimo))
}

// Por que não dá para tirar `quantidade` de um saldo (ou null se dá).
export function faltaNoEstoque(saldo, quantidade) {
  if (milesimos(quantidade) <= milesimos(saldo)) return null
  return `O estoque tem ${Number(saldo).toLocaleString('pt-BR')}; não dá para tirar ${Number(quantidade).toLocaleString('pt-BR')}.`
}

// Saída automática quando o pedido vai para a frente: o que sobrou do lote.
// Parte dele pode já ter saído por baixa manual; o saldo nunca fica negativo.
export function saidaNaEntrega(quantidadeDoLote, saldo) {
  return Math.max(0, Math.min(milesimos(quantidadeDoLote), milesimos(saldo))) / 1000
}

// Saldo logo depois de tirar `quantidade` (a tela mostra antes de o banco responder).
export const saldoDepoisDaBaixa = (saldo, quantidade) => (milesimos(saldo) - milesimos(quantidade)) / 1000

// Só dá para dar baixa no que tem saldo.
export const insumosComSaldo = (insumos) => insumos.filter((i) => milesimos(i.saldo) > 0)

// Erros da baixa manual, campo por campo. `saldo` é o do insumo escolhido;
// `hoje` (AAAA-MM-DD) impede baixa com data no futuro.
export function errosDaBaixa({ insumo_id, quantidade, frente, data }, saldo, hoje) {
  const erros = {}
  if (!insumo_id) erros.insumo_id = 'Escolha o insumo.'
  const q = lerQuantidade(quantidade)
  if (q === null) erros.quantidade = 'A quantidade precisa ser um número maior que zero.'
  else if (insumo_id) {
    const falta = faltaNoEstoque(saldo ?? 0, q)
    if (falta) erros.quantidade = falta
  }
  if (!frente?.trim()) erros.frente = 'Diga a frente de serviço.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data ?? '')) erros.data = 'Diga a data da baixa.'
  else if (data > hoje) erros.data = 'A data da baixa não pode ser depois de hoje.'
  return erros
}

export function motivoParaNaoBaixar(dados, saldo, hoje) {
  return Object.values(errosDaBaixa(dados, saldo, hoje))[0] ?? null
}
