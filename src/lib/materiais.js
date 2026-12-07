// Regras do quadro de pedidos de material. Regra pura: sem React, sem banco.
// Cada pedido anda pelas colunas de SITUACOES_PEDIDO, sempre para a próxima.
// O histórico ({ situacao, data }) é de onde saem os dias na coluna e o prazo.
import { SITUACOES_PEDIDO } from './situacoes.js'
import { diasEntre, segundaDaSemana, somarDias } from './formato.js'

// A última coluna: o pedido entregue sai do quadro ativo.
export const SITUACAO_FINAL = SITUACOES_PEDIDO[SITUACOES_PEDIDO.length - 1]

export function proximaSituacao(situacao) {
  const i = SITUACOES_PEDIDO.indexOf(situacao)
  return i >= 0 && i < SITUACOES_PEDIDO.length - 1 ? SITUACOES_PEDIDO[i + 1] : null
}

// Colunas que pedem algo para entrar (fornecedor, conferência, frente).
// As outras entram com um clique.
const PEDEM_DADOS = ['Comprado', 'No almoxarifado', 'Entregue na frente']
export const pedeDadosAoMover = (para) => PEDEM_DADOS.includes(para)

// Data em que o pedido entrou em `situacao` (a última vez, se entrou mais de uma).
export function entrouEm(historico, situacao) {
  const datas = historico.filter((h) => h.situacao === situacao).map((h) => h.data).sort()
  return datas.length ? datas[datas.length - 1] : null
}

// Há quantos dias o pedido está na coluna em que está agora.
export function diasNaColuna(pedido, historico, hoje) {
  const desde = entrouEm(historico, pedido.situacao)
  return desde ? Math.max(0, diasEntre(desde, hoje)) : null
}

// Prazo do pedido: dias entre "Solicitar" e "No almoxarifado". Null se ainda não chegou.
export function prazoAteAlmoxarifado(historico) {
  const inicio = entrouEm(historico, 'Solicitar')
  const chegada = entrouEm(historico, 'No almoxarifado')
  return inicio && chegada ? diasEntre(inicio, chegada) : null
}

// Atrasado: comprado, com previsão, e a previsão já passou.
export function pedidoAtrasado(pedido, hoje) {
  return pedido.situacao === 'Comprado' && Boolean(pedido.previsao_entrega) && pedido.previsao_entrega < hoje
}

// Chega esta semana: comprado e previsto de hoje até domingo.
export function chegaEstaSemana(pedido, hoje) {
  if (pedido.situacao !== 'Comprado' || !pedido.previsao_entrega) return false
  const domingo = somarDias(segundaDaSemana(hoje), 6)
  return pedido.previsao_entrega >= hoje && pedido.previsao_entrega <= domingo
}

// O que entra no estoque e o que sai para a frente: o que chegou de fato.
// Pedido antigo, sem a quantidade recebida anotada, vale a quantidade pedida.
export const quantidadeNoAlmoxarifado = (pedido) => pedido.qtd_recebida ?? pedido.quantidade

// Um "não" na conferência do recebimento marca o pedido com alerta.
export function recebimentoComProblema(pedido) {
  return pedido.qtd_bate_nf === false || pedido.estado_ok === false
}

export function contadoresDosPedidos(pedidos, hoje) {
  return {
    emCotacao: pedidos.filter((p) => p.situacao === 'Em cotação').length,
    chegandoEstaSemana: pedidos.filter((p) => chegaEstaSemana(p, hoje)).length,
    atrasados: pedidos.filter((p) => pedidoAtrasado(p, hoje)).length,
  }
}

// Quantidade digitada: aceita vírgula ("2,5"). Devolve número > 0 ou null.
export function lerQuantidade(texto) {
  const n = Number(String(texto ?? '').trim().replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : null
}

// "42 m²", "1 saco", "20 sacos", "2,5 m³". Unidade de símbolo (m², kg) não vai ao plural.
export function quantidadeComUnidade(quantidade, unidade) {
  const n = Number(quantidade).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  const plural = Number(quantidade) > 1 && /^[a-zà-ú]{3,}$/i.test(unidade ?? '')
  return `${n} ${unidade ?? ''}${plural ? 's' : ''}`.trim()
}

// Erros do novo pedido, campo por campo (a tela mostra cada um embaixo do seu campo).
export function errosDoNovoPedido({ material_id, quantidade, frente }) {
  const erros = {}
  if (!material_id) erros.material_id = 'Escolha o material.'
  if (lerQuantidade(quantidade) === null) erros.quantidade = 'A quantidade precisa ser um número maior que zero.'
  if (!frente?.trim()) erros.frente = 'Diga a frente de serviço.'
  return erros
}

// Por que não dá para criar o pedido (ou null se dá).
export function motivoParaNaoCriar(dados) {
  return Object.values(errosDoNovoPedido(dados))[0] ?? null
}

// Por que não dá para mover o pedido para `para` (ou null se dá).
// `dados` traz o que a coluna nova pede.
export function motivoParaNaoMover(pedido, para, dados = {}) {
  if (!pedido) return 'Pedido não encontrado nesta obra.'
  if (proximaSituacao(pedido.situacao) !== para) return `O pedido está em "${pedido.situacao}" e não pode ir para "${para}".`
  if (para === 'Comprado') {
    if (!dados.fornecedor_id) return 'Escolha o fornecedor.'
    if (!dados.previsao_entrega) return 'Diga a previsão de entrega.'
  }
  if (para === 'No almoxarifado') {
    if (lerQuantidade(dados.qtd_recebida) === null) return 'Diga a quantidade recebida (um número maior que zero).'
    if (typeof dados.qtd_bate_nf !== 'boolean') return 'Responda se a quantidade bate com a nota.'
    if (typeof dados.estado_ok !== 'boolean') return 'Responda se o material chegou em bom estado.'
  }
  if (para === 'Entregue na frente' && !dados.frente?.trim()) return 'Confirme a frente de aplicação.'
  return null
}
