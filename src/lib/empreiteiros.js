// Contratos e medições de empreiteiros (o que a obra deve a quem executa).
// Não é a medição do cliente (src/screens/medicao.jsx): aquela é o que a obra
// cobra do dono; esta é o que se paga a cada empreiteiro.
// Regra pura: sem React, sem banco, sem window. Dinheiro comparado em centavos.
//
// Formatos (iguais aos de dados.js):
//   contrato: { id, obra_id, fornecedor_id, descricao, situacao, tipo_valor, valor_global }
//     tipo_valor: 'Global' | 'Por escopo' | null (ainda sem valor cadastrado)
//   item (só Por escopo): { id, contrato_id, descricao, unidade, quantidade, preco_unitario, ordem }
//   boletim: { id, contrato_id, numero, data, valor }  (valor: só Global)
//   linha do boletim (só Por escopo): { boletim_id, item_id, quantidade }
import { SITUACOES_CONTRATO_EMPREITEIRO, TIPOS_VALOR_CONTRATO, UNIDADES_ITEM_CONTRATO } from './situacoes.js'
import { centavos } from './formato.js'

const [ELABORACAO, , ATIVO, CONCLUIDO] = SITUACOES_CONTRATO_EMPREITEIRO
export { ELABORACAO, ATIVO, CONCLUIDO }
export const [GLOBAL, POR_ESCOPO] = TIPOS_VALOR_CONTRATO

const posicao = (situacao) => SITUACOES_CONTRATO_EMPREITEIRO.indexOf(situacao)

export function proximaSituacao(situacao) {
  const i = posicao(situacao)
  return i >= 0 && i < SITUACOES_CONTRATO_EMPREITEIRO.length - 1 ? SITUACOES_CONTRATO_EMPREITEIRO[i + 1] : null
}

export function situacaoAnterior(situacao) {
  const i = posicao(situacao)
  return i > 0 ? SITUACOES_CONTRATO_EMPREITEIRO[i - 1] : null
}

// Número digitado: aceita "1.234,56", "2,5", "R$ 30.000", "1.200". Devolve número > 0 ou null.
// Ponto em grupos de três ("1.200", "30.000") é milhar, como se escreve no Brasil;
// ponto solto ("80.5") é vírgula digitada com ponto. Começando com zero ("0.500")
// nunca é milhar: é meio.
export function lerNumero(texto) {
  let t = String(texto ?? '').replace(/R\$|\s/g, '')
  if (t.includes(',') || /^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return n > 0 ? n : null
}

// Valor de uma linha do escopo, já arredondado ao centavo.
export const valorDaLinha = (quantidade, preco) => centavos(Number(quantidade) * Number(preco)) / 100

// Total do contrato. Sem valor cadastrado: 0.
export function totalDoContrato(contrato, itens = []) {
  if (contrato.tipo_valor === GLOBAL) return Number(contrato.valor_global) || 0
  if (contrato.tipo_valor === POR_ESCOPO) {
    return itens.reduce((s, i) => s + centavos(valorDaLinha(i.quantidade, i.preco_unitario)), 0) / 100
  }
  return 0
}

export const temValor = (contrato, itens = []) => centavos(totalDoContrato(contrato, itens)) > 0

// Valor de medir `quantidade` de um item que já tinha `antes` medido, em centavos.
// É a diferença entre o acumulado depois e o de antes, cada um arredondado uma
// vez só: assim a soma dos boletins bate sempre, centavo a centavo, com o
// total do item (arredondar cada pedaço deixaria sobra ou falta de centavos).
const centavosDoTrecho = (antes, quantidade, preco) =>
  centavos(valorDaLinha(arredondarQtd(antes + quantidade), preco)) - centavos(valorDaLinha(antes, preco))

// Quanto um boletim vale. Global: o valor digitado. Por escopo: o trecho de cada
// item medido neste boletim, contado a partir do que os boletins anteriores mediram.
export function valorDoBoletim(contrato, boletim, linhas = [], itens = [], boletins = []) {
  if (contrato.tipo_valor === GLOBAL) return Number(boletim.valor) || 0
  const anteriores = boletins.filter((b) => b.contrato_id === boletim.contrato_id && b.numero < boletim.numero).map((b) => b.id)
  return linhas.filter((l) => l.boletim_id === boletim.id).reduce((s, l) => {
    const item = itens.find((i) => i.id === l.item_id)
    if (!item) return s
    const antes = quantidadeMedidaDoItem(item.id, linhas.filter((x) => anteriores.includes(x.boletim_id)))
    return s + centavosDoTrecho(antes, Number(l.quantidade), item.preco_unitario)
  }, 0) / 100
}

// Medido acumulado em R$. Global: soma dos boletins. Por escopo: quantidade
// acumulada de cada item × preço (a quantidade é a fonte da verdade).
export function medidoDoContrato(contrato, boletins = [], linhas = [], itens = []) {
  const doContrato = boletins.filter((b) => b.contrato_id === contrato.id)
  if (contrato.tipo_valor === GLOBAL) return doContrato.reduce((s, b) => s + centavos(Number(b.valor) || 0), 0) / 100
  const ids = doContrato.map((b) => b.id)
  const linhasDoContrato = linhas.filter((l) => ids.includes(l.boletim_id))
  return itens.reduce((s, i) => s + centavos(valorDaLinha(quantidadeMedidaDoItem(i.id, linhasDoContrato), i.preco_unitario)), 0) / 100
}

// Quanto falta medir de um item e quanto dele já foi medido (%), para a tela mostrar.
export const faltaDoItem = (item) => Math.max(0, arredondarQtd(Number(item.quantidade) - Number(item.qtd_medida ?? 0)))
export const percentualDoItem = (item) => (Number(item.quantidade) > 0
  ? Math.round((Number(item.qtd_medida ?? 0) / Number(item.quantidade)) * 10000) / 100 : 0)

// Soma um campo em R$ de vários contratos, em centavos.
export const somarReais = (lista, campo) => lista.reduce((s, c) => s + centavos(c[campo] ?? 0), 0) / 100

// Quantidade já medida de um item (soma das linhas de todos os boletins).
export function quantidadeMedidaDoItem(itemId, linhas = []) {
  return arredondarQtd(linhas.filter((l) => l.item_id === itemId).reduce((s, l) => s + Number(l.quantidade), 0))
}

// Quantidades com até 4 casas: 0,1 + 0,2 vira 0,3, e não 0,30000000000000004.
const arredondarQtd = (n) => Math.round(n * 10000) / 10000

// % medido, com uma casa (60,7). Sem valor: 0. Nunca passa de 100 por arredondamento.
export function percentualMedido(medido, total) {
  const t = centavos(total)
  if (t <= 0) return 0
  return Math.min(100, Math.round((centavos(medido) / t) * 1000) / 10)
}

// Medido por inteiro? Global: medido = total, em centavos. Por escopo: cada
// item com a quantidade toda medida (a quantidade é a fonte da verdade).
export function medidoPorInteiro(contrato, { boletins = [], linhas = [], itens = [] } = {}) {
  if (!temValor(contrato, itens)) return false
  if (contrato.tipo_valor === GLOBAL) {
    return centavos(medidoDoContrato(contrato, boletins)) >= centavos(contrato.valor_global)
  }
  const doContrato = boletins.filter((b) => b.contrato_id === contrato.id).map((b) => b.id)
  const linhasDoContrato = linhas.filter((l) => doContrato.includes(l.boletim_id))
  return itens.every((i) => quantidadeMedidaDoItem(i.id, linhasDoContrato) >= arredondarQtd(Number(i.quantidade)))
}

// ── Novo contrato ─────────────────────────────────────────────
export function errosDoNovoContrato({ fornecedor_id, descricao }) {
  const erros = {}
  if (!fornecedor_id) erros.fornecedor_id = 'Escolha o empreiteiro.'
  if (!descricao?.trim()) erros.descricao = 'Descreva o serviço contratado.'
  return erros
}

// ── Cadastro do valor ─────────────────────────────────────────
// valor: { tipo_valor, valor_global (texto), itens: [{ descricao, unidade, quantidade, preco_unitario }] }
// Devolve { geral?, valor_global?, itens: { [indice]: { campo: mensagem } } }.
export function errosDoValor({ tipo_valor, valor_global, itens = [] }) {
  const erros = {}
  if (!TIPOS_VALOR_CONTRATO.includes(tipo_valor)) { erros.geral = 'Escolha Global ou Por escopo.'; return erros }
  if (tipo_valor === GLOBAL) {
    if (lerNumero(valor_global) === null) erros.valor_global = 'Digite o valor total do contrato (maior que zero).'
    return erros
  }
  if (itens.length === 0) { erros.geral = 'Inclua pelo menos um item do escopo.'; return erros }
  const porItem = {}
  itens.forEach((i, n) => {
    const e = {}
    if (!i.descricao?.trim()) e.descricao = 'Descreva o item.'
    if (!UNIDADES_ITEM_CONTRATO.includes(i.unidade)) e.unidade = 'Escolha a unidade.'
    if (lerNumero(i.quantidade) === null) e.quantidade = 'Quantidade maior que zero.'
    if (lerNumero(i.preco_unitario) === null) e.preco_unitario = 'Preço maior que zero.'
    if (Object.keys(e).length) porItem[n] = e
  })
  if (Object.keys(porItem).length) erros.itens = porItem
  return erros
}

export const valorTemErro = (erros) => Boolean(erros.geral || erros.valor_global || erros.itens)

// Primeiro erro, em uma frase (para a camada de dados recusar com motivo).
export function motivoDoValor(valor) {
  const e = errosDoValor(valor)
  if (e.geral) return e.geral
  if (e.valor_global) return e.valor_global
  if (e.itens) {
    const [n, campos] = Object.entries(e.itens)[0]
    return `Item ${Number(n) + 1}: ${Object.values(campos)[0]}`
  }
  return null
}

// Total do formulário do escopo enquanto a pessoa digita (linha incompleta vale 0).
export function totalDoFormulario(itens = []) {
  return itens.reduce((s, i) => {
    const q = lerNumero(i.quantidade)
    const p = lerNumero(i.preco_unitario)
    return q && p ? s + centavos(valorDaLinha(q, p)) : s
  }, 0) / 100
}

// ── Mover entre colunas ───────────────────────────────────────
// Só para a coluna vizinha. `ctx`: { boletins, linhas, itens } do contrato.
export function motivoParaNaoMover(contrato, para, ctx = {}) {
  if (!contrato) return 'Contrato não encontrado nesta obra.'
  const indo = proximaSituacao(contrato.situacao) === para
  const voltando = situacaoAnterior(contrato.situacao) === para
  if (!indo && !voltando) return `O contrato está em "${contrato.situacao}" e não pode ir para "${para}".`
  if (indo && para === ATIVO && !temValor(contrato, ctx.itens)) return 'Cadastre o valor do contrato antes de ativá-lo.'
  if (indo && para === CONCLUIDO && !medidoPorInteiro(contrato, ctx)) {
    return 'Só dá para concluir com 100% medido. Lance as medições que faltam.'
  }
  const temBoletim = (ctx.boletins ?? []).some((b) => b.contrato_id === contrato.id)
  if (voltando && contrato.situacao === ATIVO && temBoletim) {
    return 'Este contrato já tem medição lançada e não pode voltar para aprovação.'
  }
  return null
}

// Ao entrar em Ativo, a tela abre o cadastro do valor.
export const pedeValorAoMover = (contrato, para) => para === ATIVO && proximaSituacao(contrato.situacao) === para

// ── Ficha de medição (boletim) ────────────────────────────────
// Só contrato "Aprovado / Ativo" recebe medição.
// O boletim recebe, por campo, o que a pessoa digitou e em qual campo digitou
// (`fonte`); os outros campos são calculados. No Por escopo a QUANTIDADE é a
// fonte da verdade: % e R$ viram quantidade, e o valor sai sempre dela.
//
// entrada: { data, global: { fonte: 'percentual'|'valor', texto },
//            linhas: { [item_id]: { fonte: 'quantidade'|'percentual'|'valor', texto } } }
// contrato (já montado): { situacao, tipo_valor, total, medido }
// itens (já montados): [{ id, quantidade, preco_unitario, qtd_medida }]

export const proximoNumeroDoBoletim = (boletins = []) => boletins.reduce((m, b) => Math.max(m, b.numero), 0) + 1

const arredondar2 = (n) => Math.round(n * 100) / 100

// Campo do boletim: vazio ou zero vale 0 (o item não foi medido); texto inválido vale null.
export function lerCampoDoBoletim(texto) {
  const t = String(texto ?? '').trim()
  if (t === '' || /^0+([.,]0*)?$/.test(t)) return 0
  return lerNumero(t)
}

// Uma linha do escopo: devolve { quantidade, percentual, valor } ou null se o número é inválido.
export function calcularLinha(item, campo = {}) {
  const n = lerCampoDoBoletim(campo.texto)
  if (n === null) return null
  const qtdContrato = Number(item.quantidade)
  let quantidade = n
  if (campo.fonte === 'percentual') quantidade = arredondarQtd((n / 100) * qtdContrato)
  if (campo.fonte === 'valor') quantidade = arredondarQtd(n / Number(item.preco_unitario))
  return {
    quantidade,
    percentual: qtdContrato > 0 ? arredondar2((quantidade / qtdContrato) * 100) : 0,
    valor: centavosDoTrecho(Number(item.qtd_medida ?? 0), quantidade, item.preco_unitario) / 100,
  }
}

// O global: devolve { percentual, valor } ou null se o número é inválido.
export function calcularGlobal(total, campo = {}) {
  const n = lerCampoDoBoletim(campo.texto)
  if (n === null) return null
  const valor = campo.fonte === 'percentual' ? centavos((Number(total) * n) / 100) / 100 : centavos(n) / 100
  return { valor, percentual: Number(total) > 0 ? arredondar2((valor / Number(total)) * 100) : 0 }
}

// Tudo o que o rodapé da ficha mostra, enquanto a pessoa digita.
export function resumoDoBoletim(contrato, itens, entrada = {}) {
  if (contrato.tipo_valor === GLOBAL) {
    const g = calcularGlobal(contrato.total, entrada.global)
    const valor = g?.valor ?? 0
    return fecharResumo(contrato, valor, { global: g })
  }
  const linhas = {}
  let soma = 0
  for (const item of itens) {
    const l = calcularLinha(item, entrada.linhas?.[item.id])
    linhas[item.id] = l
    if (l) soma += centavos(l.valor)
  }
  return fecharResumo(contrato, soma / 100, { linhas })
}

function fecharResumo(contrato, valor, extra) {
  const novoMedido = (centavos(contrato.medido) + centavos(valor)) / 100
  return { ...extra, valor, novoMedido, novoPercentual: percentualMedido(novoMedido, contrato.total), novoSaldo: (centavos(contrato.total) - centavos(novoMedido)) / 100 }
}

// 'AAAA-MM-DD' de um dia que existe (31/02 não).
function dataValida(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return false
  const [a, m, d] = iso.split('-').map(Number)
  const data = new Date(a, m - 1, d)
  return data.getFullYear() === a && data.getMonth() === m - 1 && data.getDate() === d
}

const qtdBR = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 4 })
const reaisBR = (n) => 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Erros do boletim: { data?, global?, itens: { [item_id]: msg }, geral? }. Vazio = pode salvar.
export function errosDoBoletim(contrato, itens, entrada = {}, hoje) {
  const erros = {}
  if (contrato.situacao !== ATIVO) { erros.geral = 'Só contrato “Aprovado / Ativo” recebe medição.'; return erros }
  if (!entrada.data) erros.data = 'Diga a data da medição.'
  else if (!dataValida(entrada.data)) erros.data = 'Data inválida.'
  else if (hoje && entrada.data > hoje) erros.data = 'A data da medição não pode ser no futuro.'
  if (contrato.tipo_valor === GLOBAL) {
    const g = calcularGlobal(contrato.total, entrada.global)
    const saldo = centavos(contrato.total) - centavos(contrato.medido)
    if (g === null) erros.global = 'Digite um número.'
    else if (centavos(g.valor) <= 0) erros.global = 'Digite o % ou o valor medido (maior que zero).'
    else if (centavos(g.valor) > saldo) erros.global = `Passa de 100%: o saldo do contrato é ${reaisBR(saldo / 100)}.`
    return erros
  }
  const porItem = {}
  let algum = false
  for (const item of itens) {
    const l = calcularLinha(item, entrada.linhas?.[item.id])
    if (l === null) { porItem[item.id] = 'Digite um número.'; continue }
    if (l.quantidade <= 0) continue
    algum = true
    const falta = faltaDoItem(item)
    if (l.quantidade > falta) porItem[item.id] = `Passa de 100%: falta medir ${qtdBR(falta)} ${item.unidade ?? ''}`.trim() + '.'
  }
  if (Object.keys(porItem).length) erros.itens = porItem
  else if (!algum) erros.geral = 'Meça pelo menos um item.'
  return erros
}

export const boletimTemErro = (erros) => Boolean(erros.geral || erros.data || erros.global || erros.itens)

export function motivoDoBoletim(contrato, itens, entrada, hoje) {
  const e = errosDoBoletim(contrato, itens, entrada, hoje)
  if (e.geral) return e.geral
  if (e.data) return e.data
  if (e.global) return e.global
  if (e.itens) {
    const [id, msg] = Object.entries(e.itens)[0]
    const item = itens.find((i) => i.id === id)
    return `${item?.descricao ?? 'Item'}: ${msg}`
  }
  return null
}
