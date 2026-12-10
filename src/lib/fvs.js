// Regras da FVS (Ficha de Verificação de Serviço). Regra pura: sem React, sem banco, sem window.
// Modelo (o checklist) → Vistoria (o checklist aplicado num ambiente) → Não conformidade (o que deu NC).
import { CATEGORIAS_FVS, RESPOSTAS_FVS, SEVERIDADES_NC, SITUACOES_VISTORIA_FVS, SITUACOES_NC } from './situacoes.js'
import { diasEntre } from './formato.js'

const [OK, NC, NA] = RESPOSTAS_FVS
const [, CONCLUIDA] = SITUACOES_VISTORIA_FVS
const [ABERTA, ENCAMINHADA, CORRIGIDA, FECHADA] = SITUACOES_NC
const ehData = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t ?? '')

// ── Modelos ─────────────────────────────────────────────────

// Os itens numerados por grupo: 1.1, 1.2, 2.1... Grupo sem item não ganha número.
export function numerarItens(grupos) {
  const saida = []
  let g = 0
  for (const grupo of grupos ?? []) {
    if (!grupo.itens?.length) continue
    g++
    grupo.itens.forEach((item, i) => saida.push({ numero: `${g}.${i + 1}`, grupo: grupo.nome, ...item }))
  }
  return saida
}

export const totalDeItens = (grupos) => numerarItens(grupos).length

// FVS-01, FVS-02... o maior que existe + 1.
export function proximoCodigoDeModelo(modelos) {
  const maior = modelos.reduce((m, x) => Math.max(m, Number(String(x.codigo).replace(/\D/g, '')) || 0), 0)
  return `FVS-${String(maior + 1).padStart(2, '0')}`
}

export function errosDoModelo({ nome, categoria, grupos } = {}) {
  const erros = {}
  if (!nome?.trim()) erros.nome = 'Dê um nome ao modelo (ex.: Revestimento Cerâmico).'
  if (!CATEGORIAS_FVS.includes(categoria)) erros.categoria = 'Escolha a categoria.'
  if (!(grupos ?? []).some((g) => g.itens?.length)) erros.grupos = 'O modelo precisa de pelo menos um item para verificar.'
  else if ((grupos ?? []).some((g) => !g.nome?.trim())) erros.grupos = 'Todo grupo precisa de nome.'
  else if ((grupos ?? []).some((g) => g.itens?.some((i) => !i.titulo?.trim()))) erros.grupos = 'Há item sem texto: escreva ou remova.'
  return erros
}

export const motivoParaNaoSalvarModelo = (dados) => Object.values(errosDoModelo(dados))[0] ?? null

// Grupos limpos para guardar: sem espaço sobrando, sem grupo vazio.
export const limparGrupos = (grupos) => (grupos ?? [])
  .map((g) => ({ nome: g.nome.trim(), itens: (g.itens ?? []).map((i) => ({ ...i, titulo: i.titulo.trim() })) }))
  .filter((g) => g.itens.length > 0)

// Salvar sem mudar nada não cria versão nova. Compara nome, categoria, grupos e itens (em ordem).
export function modeloMudou(antes, depois) {
  const forma = (m) => JSON.stringify([m.nome?.trim(), m.categoria, limparGrupos(m.grupos).map((g) => [g.nome, g.itens.map((i) => i.titulo)])])
  return forma(antes) !== forma(depois)
}

// ── Vistorias ───────────────────────────────────────────────

// Quanto da vistoria já foi verificado. Conformidade = OK / (OK + NC), em %, arredondada;
// null enquanto não há OK nem NC (N.A. não entra na conta).
export function progressoDaVistoria(grupos, respostas = {}) {
  const itens = numerarItens(grupos)
  const conta = { total: itens.length, ok: 0, nc: 0, na: 0 }
  for (const i of itens) {
    const r = respostas[i.id]
    if (r === OK) conta.ok++
    else if (r === NC) conta.nc++
    else if (r === NA) conta.na++
  }
  const verificados = conta.ok + conta.nc + conta.na
  return {
    ...conta, verificados, pendentes: conta.total - verificados,
    conformidade: conta.ok + conta.nc ? Math.round((conta.ok / (conta.ok + conta.nc)) * 100) : null,
  }
}

// % conforme da obra: soma de todas as vistorias (não é a média das porcentagens).
export function conformidadeGeral(vistorias) {
  let ok = 0
  let nc = 0
  for (const v of vistorias) {
    const p = progressoDaVistoria(v.grupos, v.respostas)
    ok += p.ok
    nc += p.nc
  }
  return ok + nc ? Math.round((ok / (ok + nc)) * 100) : null
}

export const vistoriaConcluida = (v) => v.situacao === CONCLUIDA

export function errosDaNovaVistoria({ modelo_id, ambiente, data } = {}) {
  const erros = {}
  if (!modelo_id) erros.modelo_id = 'Escolha o modelo de FVS.'
  if (!ambiente?.trim()) erros.ambiente = 'Diga o ambiente (ex.: Banheiro social · Térreo).'
  if (!ehData(data)) erros.data = 'Diga a data da vistoria.'
  return erros
}

// Por que não dá para responder o item (ou null). NC se registra pelo painel, com a não conformidade.
export function motivoParaNaoResponder(v, itemId, resposta, ncsDaVistoria = []) {
  if (!v) return 'Vistoria não encontrada nesta obra.'
  if (vistoriaConcluida(v)) return 'Vistoria concluída: não muda mais.'
  if (!numerarItens(v.grupos).some((i) => i.id === itemId)) return 'Item não pertence a esta vistoria.'
  if (![OK, NA].includes(resposta)) return 'Para marcar NC, descreva a não conformidade.'
  const nc = ncsDaVistoria.find((n) => n.item_id === itemId)
  if (nc) return `Este item tem a ${nc.codigo}. Trate pela lista de não conformidades.`
  return null
}

export function motivoParaNaoFinalizar(v) {
  if (!v) return 'Vistoria não encontrada nesta obra.'
  if (vistoriaConcluida(v)) return 'Esta vistoria já foi concluída.'
  const p = progressoDaVistoria(v.grupos, v.respostas)
  if (p.pendentes === 1) return 'Falta 1 item para verificar.'
  if (p.pendentes > 1) return `Faltam ${p.pendentes} itens para verificar.`
  return null
}

// ── Não conformidades ───────────────────────────────────────

// NC-001, NC-002... por obra.
export function proximoCodigoDeNC(ncs) {
  const maior = ncs.reduce((m, x) => Math.max(m, Number(String(x.codigo).replace(/\D/g, '')) || 0), 0)
  return `NC-${String(maior + 1).padStart(3, '0')}`
}

export function errosDaNC({ descricao, severidade, responsavel } = {}) {
  const erros = {}
  if (!descricao?.trim()) erros.descricao = 'Descreva o problema encontrado.'
  if (!SEVERIDADES_NC.includes(severidade)) erros.severidade = 'Escolha a severidade.'
  if (!responsavel?.trim()) erros.responsavel = 'Diga quem corrige.'
  return erros
}

export const motivoParaNaoAbrirNC = (dados) => Object.values(errosDaNC(dados))[0] ?? null

// Os botões de cada situação. Reprovar volta para "Encaminhada" (reavaliação).
const PASSOS = {
  [ABERTA]: [{ para: ENCAMINHADA, rotulo: 'Encaminhar p/ correção' }],
  [ENCAMINHADA]: [{ para: CORRIGIDA, rotulo: 'Marcar corrigida' }],
  [CORRIGIDA]: [{ para: FECHADA, rotulo: 'Aprovar e fechar' }, { para: ENCAMINHADA, rotulo: 'Reprovar', reprovar: true }],
  [FECHADA]: [],
}
export const passosDaNC = (situacao) => PASSOS[situacao] ?? []

// Por que não dá para levar a NC para `para` (ou null). Reprovar pede o motivo.
export function motivoParaNaoMoverNC(nc, para, { motivo } = {}) {
  if (!nc) return 'Não conformidade não encontrada nesta obra.'
  const passo = passosDaNC(nc.situacao).find((p) => p.para === para)
  if (!passo) return nc.situacao === FECHADA ? 'Esta não conformidade já foi fechada.' : `De "${nc.situacao}" não dá para ir para "${para}".`
  if (passo.reprovar && !motivo?.trim()) return 'Diga por que a correção foi reprovada.'
  return null
}

// O texto que entra na linha do tempo.
export function textoDaTimeline(nc, para, { motivo } = {}) {
  if (para === ENCAMINHADA && nc.situacao === CORRIGIDA) return `Reprovada: ${motivo.trim()}. Volta para correção`
  if (para === ENCAMINHADA) return `Encaminhada a ${nc.responsavel}`
  if (para === CORRIGIDA) return 'Marcada como corrigida'
  if (para === FECHADA) return 'Aprovada e fechada'
  return para
}

// Dias em aberto: da abertura até hoje (ou até o fechamento).
export const diasEmAberto = (nc, hoje) => Math.max(0, diasEntre(nc.data_abertura, nc.data_fechamento ?? hoje))

export const ncEmAberto = (nc) => nc.situacao !== FECHADA

// Ordem da lista: abertas primeiro, Alta antes de Baixa, as mais antigas antes.
export function ordenarNCs(ncs) {
  const sev = (n) => SEVERIDADES_NC.length - SEVERIDADES_NC.indexOf(n.severidade)
  return [...ncs].sort((a, b) => Number(ncEmAberto(b)) - Number(ncEmAberto(a)) || sev(a) - sev(b)
    || a.data_abertura.localeCompare(b.data_abertura) || a.codigo.localeCompare(b.codigo))
}

export function contadoresDaFvs(vistorias, ncs) {
  return {
    conformidade: conformidadeGeral(vistorias),
    ncsAbertas: ncs.filter(ncEmAberto).length,
    concluidas: vistorias.filter(vistoriaConcluida).length,
    emAndamento: vistorias.filter((v) => !vistoriaConcluida(v)).length,
  }
}
