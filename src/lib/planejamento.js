// Regras do Planejamento (Last Planner): EAP, dias úteis e, nas próximas
// abas, cronograma, restrições e PPC. Regra pura: sem React, sem banco.
// As quatro abas leem a MESMA lista de atividades (a EAP da obra).
import { paraData, somarDias, diasEntre, segundaDaSemana } from './formato.js'
import { TIPOS_RESTRICAO } from './situacoes.js'

// ── Dias úteis ────────────────────────────────────────────────
// Calendário padrão: segunda a sexta, sem os feriados nacionais.
// Carnaval (segunda e terça) entra como feriado: obra não trabalha.
export const DIAS_DE_TRABALHO_PADRAO = [1, 2, 3, 4, 5] // 0 = domingo

// Domingo de Páscoa (algoritmo de Meeus), base do Carnaval e da Sexta-feira Santa.
function pascoa(ano) {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

const nacionaisPorAno = new Map()
export function feriadosNacionais(ano) {
  if (!nacionaisPorAno.has(ano)) {
    const p = pascoa(ano)
    const fixos = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']
    nacionaisPorAno.set(ano, [...fixos.map((md) => `${ano}-${md}`), somarDias(p, -48), somarDias(p, -47), somarDias(p, -2)].sort())
  }
  return [...nacionaisPorAno.get(ano)]
}

// calendario da obra: { dias: [1..5], feriados: ['AAAA-MM-DD', ...] }.
// `feriados` são os da obra (municipais, ponto da empresa) e SOMAM aos nacionais.
export function ehDiaUtil(iso, calendario = {}) {
  const dias = calendario.dias ?? DIAS_DE_TRABALHO_PADRAO
  if (!dias.includes(paraData(iso).getDay())) return false
  if ((calendario.feriados ?? []).includes(iso)) return false
  return !feriadosNacionais(Number(iso.slice(0, 4))).includes(iso)
}

export const NOMES_DOS_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

// "segunda a sexta", "segunda a sábado" ou a lista ("Seg, Qua, Sex").
export function textoDosDias(dias = DIAS_DE_TRABALHO_PADRAO) {
  const d = [...dias].sort((a, b) => a - b)
  const LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  const seguidos = d.length > 1 && d.every((x, i) => i === 0 || x === d[i - 1] + 1)
  if (seguidos) return `${LONGOS[d[0]]} a ${LONGOS[d[d.length - 1]]}`
  return d.map((x) => NOMES_DOS_DIAS[x]).join(', ')
}

export function errosDoCalendario({ dias, feriados }) {
  const erros = {}
  if (!Array.isArray(dias) || dias.length === 0) erros.dias = 'Marque pelo menos um dia de trabalho.'
  else if (dias.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) erros.dias = 'Dia da semana inválido.'
  if (!Array.isArray(feriados) || feriados.some((f) => !dataValida(f))) erros.feriados = 'Há um feriado com data inválida.'
  return erros
}

// Feriados sem repetição e em ordem de data.
export const arrumarFeriados = (feriados) => [...new Set(feriados)].sort()

// Dias úteis de `inicio` a `fim`, contando os dois. Fim antes do início: 0.
export function diasUteis(inicio, fim, calendario = {}) {
  if (!dataValida(inicio) || !dataValida(fim) || fim < inicio) return 0
  let n = 0
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) if (ehDiaUtil(d, calendario)) n++
  return n
}

export const textoDiasUteis = (n) => `${n} ${n === 1 ? 'dia útil' : 'dias úteis'}`

export function dataValida(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [a, m, d] = iso.split('-').map(Number)
  const dt = paraData(iso)
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d
}

// ── A árvore da EAP ───────────────────────────────────────────
const porOrdem = (a, b) => (a.ordem - b.ordem) || a.titulo.localeCompare(b.titulo, 'pt-BR')

// Pai que não está na lista (apagado, de outra obra) vira raiz: nada some da tela.
const paiDe = (lista, item) => (item.pai_id && lista.some((x) => x.id === item.pai_id) ? item.pai_id : null)

// A lista em ordem de leitura (pai, depois os filhos), com código automático
// (1, 1.1, 1.1.1), nível e se tem filhos. Arquivada não ganha código nem
// empurra a numeração; os filhos de uma arquivada saem junto com ela.
// Com `mostrarArquivadas`, elas aparecem no lugar delas, sem código.
export function montarArvore(lista, { mostrarArquivadas = false } = {}) {
  const saida = []
  const visitar = (paiId, prefixo, nivel, dentroDeArquivada) => {
    let n = 0
    for (const item of lista.filter((x) => paiDe(lista, x) === paiId).sort(porOrdem)) {
      const arquivada = dentroDeArquivada || item.arquivada
      if (arquivada && !mostrarArquivadas) continue
      const codigo = arquivada ? null : `${prefixo}${++n}`
      const temFilhos = lista.some((x) => x.pai_id === item.id)
      // arquivadaPelaMae: alguma de cima está arquivada; desarquivar esta sozinha não a traz de volta.
      saida.push({ ...item, codigo, nivel, temFilhos, arquivada, arquivadaPelaMae: dentroDeArquivada })
      visitar(item.id, codigo ? `${codigo}.` : prefixo, nivel + 1, arquivada)
    }
  }
  visitar(null, '', 0, false)
  return saida
}

export function descendentes(lista, id) {
  const achados = new Set()
  const pilha = [id]
  while (pilha.length) {
    const atual = pilha.pop()
    for (const x of lista) {
      if (x.pai_id === atual && !achados.has(x.id)) { achados.add(x.id); pilha.push(x.id) }
    }
  }
  return achados
}

// Quantas filhas (em qualquer nível) ainda estão ativas: as que saem junto ao arquivar.
export function filhasAtivas(lista, id) {
  const ativas = new Set(montarArvore(lista).map((x) => x.id))
  return [...descendentes(lista, id)].filter((x) => ativas.has(x)).length
}

// Onde a atividade `id` pode ficar: qualquer ativa que não seja ela nem uma
// das filhas dela (senão ela ficaria dentro de si mesma). Sem `id`: todas.
export function paisPossiveis(lista, id = null) {
  const proibidos = id ? new Set([id, ...descendentes(lista, id)]) : new Set()
  return montarArvore(lista).filter((x) => !proibidos.has(x.id))
}

export function proximaOrdem(lista, paiId) {
  const irmas = lista.filter((x) => paiDe(lista, x) === (paiId ?? null))
  return irmas.reduce((maior, x) => Math.max(maior, x.ordem), 0) + 1
}

// ── Formulário da atividade ──────────────────────────────────
export const TITULO_MAXIMO = 120

export function errosDaAtividade(dados) {
  const erros = {}
  const titulo = (dados.titulo ?? '').trim()
  if (!titulo) erros.titulo = 'Escreva o nome da atividade.'
  else if (titulo.length > TITULO_MAXIMO) erros.titulo = `Use até ${TITULO_MAXIMO} letras.`
  if (!dados.inicio) erros.inicio = 'Informe a data de início.'
  else if (!dataValida(dados.inicio)) erros.inicio = 'Data de início inválida.'
  if (!dados.fim) erros.fim = 'Informe a data de término.'
  else if (!dataValida(dados.fim)) erros.fim = 'Data de término inválida.'
  else if (dataValida(dados.inicio) && dados.fim < dados.inicio) erros.fim = 'O término não pode ser antes do início.'
  return erros
}

export const motivoParaNaoSalvarAtividade = (dados) => Object.values(errosDaAtividade(dados))[0] ?? null

// ── Avanço: previsto x real ───────────────────────────────────
// Previsto para hoje, em linha reta pelos DIAS ÚTEIS: antes do início 0,
// depois do fim 100. Atividade sem dia útil no período: 100 quando acaba.
export function previstoHoje(inicio, fim, hoje, calendario = {}) {
  if (hoje < inicio) return 0
  if (hoje >= fim) return 100
  const total = diasUteis(inicio, fim, calendario)
  if (total === 0) return 0
  return Math.round((diasUteis(inicio, hoje, calendario) / total) * 100)
}

// A árvore (montarArvore) com o avanço de cada linha:
//   - atividade sem filhas ativas: real = o % lançado; previsto pelas datas dela;
//   - grupo: real e previsto são a média das atividades de dentro (as sem
//     filhas), pesada pelos dias úteis de cada uma. O % do grupo não se digita.
//   - atrasada: o real está abaixo do previsto para hoje.
export function comAvanco(arvore, hoje, calendario = {}) {
  const ativas = arvore.filter((x) => !x.arquivada)
  const filhasDe = (id) => ativas.filter((x) => x.pai_id === id)
  const folhasDe = (item) => {
    const filhas = filhasDe(item.id)
    return filhas.length === 0 ? [item] : filhas.flatMap(folhasDe)
  }
  const media = (folhas, valor) => {
    const pesos = folhas.map((f) => Math.max(diasUteis(f.inicio, f.fim, calendario), 1))
    const soma = pesos.reduce((s, p) => s + p, 0)
    return Math.round(folhas.reduce((s, f, i) => s + valor(f) * pesos[i], 0) / soma)
  }
  const prev = (f) => previstoHoje(f.inicio, f.fim, hoje, calendario)
  return arvore.map((item) => {
    if (item.arquivada) return { ...item, ehGrupo: false, real: item.percentual, previsto: null, atrasada: false }
    const folhas = folhasDe(item)
    const ehGrupo = folhas.length > 1 || folhas[0] !== item
    const real = ehGrupo ? media(folhas, (f) => f.percentual) : item.percentual
    const previsto = ehGrupo ? media(folhas, prev) : prev(item)
    return { ...item, ehGrupo, real, previsto, atrasada: real < previsto }
  })
}

// Avanço da obra inteira (linhas de comAvanco): a média das atividades sem
// filhas, pesada pelos dias úteis de cada uma, a mesma conta do grupo. Pesar
// pelos grupos daria outro número quando há folga entre as de dentro.
export function avancoGeral(linhas, calendario = {}) {
  const folhas = linhas.filter((x) => !x.arquivada && !x.ehGrupo)
  if (folhas.length === 0) return null
  const pesos = folhas.map((f) => Math.max(diasUteis(f.inicio, f.fim, calendario), 1))
  const soma = pesos.reduce((s, p) => s + p, 0)
  const media = (campo) => Math.round(folhas.reduce((s, f, i) => s + f[campo] * pesos[i], 0) / soma)
  const real = media('real')
  const previsto = media('previsto')
  return { real, previsto, atrasada: real < previsto, atrasadas: folhas.filter((f) => f.atrasada).length }
}

// O que se digita no campo de avanço: só número inteiro de 0 a 100.
export function lerPercentual(texto) {
  const t = String(texto ?? '').trim()
  if (!/^\d{1,3}$/.test(t)) return null
  const n = Number(t)
  return n <= 100 ? n : null
}
export const ERRO_PERCENTUAL = 'Digite um número de 0 a 100.'

// ── Escala do cronograma em barras ────────────────────────────
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const primeiroDoMes = (iso) => `${iso.slice(0, 7)}-01`
const ultimoDoMes = (iso) => {
  const [a, m] = iso.split('-').map(Number)
  const d = new Date(a, m, 0) // dia 0 do mês seguinte
  return `${a}-${String(m).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const contarDias = (de, ate) => diasEntre(de, ate) + 1

// visao: 'Semanas' | 'Meses'. Devolve as colunas e a posição de hoje, em %
// da largura; `barra(inicio, fim)` dá a posição de cada barra. null sem atividade.
export function escalaDoCronograma(atividades, visao, hoje) {
  const validas = atividades.filter((a) => dataValida(a.inicio) && dataValida(a.fim))
  if (validas.length === 0) return null
  const menor = validas.reduce((m, a) => (a.inicio < m ? a.inicio : m), validas[0].inicio)
  const maior = validas.reduce((m, a) => (a.fim > m ? a.fim : m), validas[0].fim)
  const porMes = visao === 'Meses'
  const comeco = porMes ? primeiroDoMes(menor) : segundaDaSemana(menor)
  const final = porMes ? ultimoDoMes(maior) : somarDias(segundaDaSemana(maior), 6)
  const total = contarDias(comeco, final)
  const pct = (dias) => (dias / total) * 100
  const colunas = []
  for (let c = comeco; c <= final;) {
    const fimDaColuna = porMes ? ultimoDoMes(c) : somarDias(c, 6)
    const [, m, d] = c.split('-')
    colunas.push({
      inicio: c,
      rotulo: porMes ? `${MESES_CURTOS[Number(m) - 1]}/${c.slice(2, 4)}` : `${d}/${m}`,
      esquerda: pct(contarDias(comeco, c) - 1), largura: pct(contarDias(c, fimDaColuna)),
    })
    c = somarDias(fimDaColuna, 1)
  }
  return {
    colunas,
    hoje: hoje >= comeco && hoje <= final ? pct(contarDias(comeco, hoje) - 0.5) : null,
    barra: (inicio, fim) => ({ esquerda: pct(contarDias(comeco, inicio) - 1), largura: pct(contarDias(inicio, fim)) }),
  }
}

// ── Médio prazo (Lookahead): restrições por semana ────────────
// Restrição = o que impede uma atividade da EAP de começar. Fica na coluna
// da semana em que a atividade precisa dela (semana_inicio, uma segunda).
export const SEMANAS_DO_LOOKAHEAD = [3, 4, 5, 6]
export const SEMANAS_PADRAO = 4
export const DESCRICAO_MAXIMA = 160

// As segundas-feiras das `n` semanas a partir da semana de hoje.
export function semanasDoLookahead(hoje, n = SEMANAS_PADRAO) {
  const primeira = segundaDaSemana(hoje)
  return Array.from({ length: n }, (_, i) => somarDias(primeira, i * 7))
}

// Semana em que uma restrição nova entra: a da atividade, nunca antes desta.
export function semanaDaRestricao(atividade, hoje) {
  const daAtividade = segundaDaSemana(atividade.inicio)
  const atual = segundaDaSemana(hoje)
  return daAtividade > atual ? daAtividade : atual
}

// Pode ir para a semana anterior? Não antes da semana de hoje.
export const podeVoltarSemana = (restricao, hoje) => segundaDaSemana(restricao.semana_inicio) > segundaDaSemana(hoje)

// A semana de onde a restrição parte: a aberta de semana passada já está
// nesta (é onde o quadro a mostra), então mover ou resolver conta daqui.
export function semanaAtualDaRestricao(restricao, hoje) {
  const propria = segundaDaSemana(restricao.semana_inicio)
  const atual = segundaDaSemana(hoje)
  return propria > atual ? propria : atual
}

// passo -1 ou +1. Devolve a segunda nova, ou null se não pode voltar.
export function semanaAoMover(restricao, passo, hoje) {
  if (passo === -1 && !podeVoltarSemana(restricao, hoje)) return null
  return somarDias(semanaAtualDaRestricao(restricao, hoje), passo * 7)
}

// Restrição aberta com prazo vencido.
export const restricaoVencida = (r, hoje) => !r.resolvida && r.prazo < hoje

// O quadro: uma coluna por semana. Regras:
//   - só restrições de atividades ativas (arquivada sai junto com a atividade);
//   - aberta de semana passada vem para a primeira coluna (`carregada`);
//   - resolvida de semana passada não aparece; a da janela só com mostrarResolvidas;
//   - depois da última coluna: só a contagem (`depois`);
//   - em cada coluna, abertas primeiro, pelo prazo.
// `atividades`: a EAP (com ou sem código); a restrição ganha `atividade` (o item).
export function quadroDeRestricoes(restricoes, atividades, { hoje, semanas = SEMANAS_PADRAO, responsavel = '', mostrarResolvidas = false } = {}) {
  const ativas = new Map(montarArvore(atividades).map((a) => [a.id, a]))
  const inicios = semanasDoLookahead(hoje, semanas)
  const primeira = inicios[0]
  const ultima = inicios[inicios.length - 1]
  const colunas = inicios.map((inicio) => ({ inicio, restricoes: [] }))
  let depois = 0
  for (const r of restricoes) {
    const atividade = ativas.get(r.atividade_id)
    if (!atividade) continue
    if (responsavel && r.responsavel !== responsavel) continue
    const semana = segundaDaSemana(r.semana_inicio)
    if (r.resolvida && (!mostrarResolvidas || semana < primeira)) continue
    if (semana > ultima) { depois++; continue }
    const carregada = semana < primeira
    const coluna = colunas.find((c) => c.inicio === (carregada ? primeira : semana))
    coluna.restricoes.push({ ...r, atividade, carregada, vencida: restricaoVencida(r, hoje) })
  }
  for (const c of colunas) {
    c.restricoes.sort((a, b) => Number(a.resolvida) - Number(b.resolvida) || a.prazo.localeCompare(b.prazo))
  }
  const abertas = colunas.reduce((s, c) => s + c.restricoes.filter((r) => !r.resolvida).length, 0)
  const vencidas = colunas.reduce((s, c) => s + c.restricoes.filter((r) => r.vencida).length, 0)
  return { colunas, depois, abertas, vencidas }
}

// Quem responde por alguma restrição (para o filtro), sem repetir.
export const responsaveisDasRestricoes = (restricoes) =>
  [...new Set(restricoes.map((r) => r.responsavel).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))

export function errosDaRestricao(dados) {
  const erros = {}
  const descricao = (dados.descricao ?? '').trim()
  if (!dados.atividade_id) erros.atividade_id = 'Escolha a atividade que está impedida.'
  if (!descricao) erros.descricao = 'Escreva o que está impedindo.'
  else if (descricao.length > DESCRICAO_MAXIMA) erros.descricao = `Use no máximo ${DESCRICAO_MAXIMA} letras.`
  if (!TIPOS_RESTRICAO.includes(dados.tipo)) erros.tipo = 'Escolha o tipo.'
  if (!dataValida(dados.prazo)) erros.prazo = 'Informe até quando precisa estar resolvida.'
  if (!(dados.responsavel ?? '').trim()) erros.responsavel = 'Diga quem vai resolver.'
  return erros
}

export const motivoParaNaoSalvarRestricao = (dados) => Object.values(errosDaRestricao(dados))[0] ?? null

// ── Onde a atividade da EAP pode ficar ───────────────────────────
// A mãe nova tem que estar ativa (nem arquivada, nem dentro de uma arquivada)
// e não pode ser a própria atividade nem uma filha dela (a árvore viraria laço).
export function motivoParaNaoPendurar(lista, atual, paiId) {
  if (paiId && paiId !== atual?.pai_id && !montarArvore(lista).some((x) => x.id === paiId)) {
    return 'A atividade escolhida para ficar dentro não está nesta obra.'
  }
  if (atual && paiId && (paiId === atual.id || descendentes(lista, atual.id).has(paiId))) {
    return 'Uma atividade não pode ficar dentro dela mesma.'
  }
  return null
}

// Erro do banco ao gravar no Planejamento → frase para a tela.
// As travas do banco (gatilhos) já falam português; as regras CHECK e a RLS não.
export function mensagemDoPlanejamento(erro) {
  if (!erro) return null
  const texto = erro.message ?? ''
  if (erro.code === '42501' && /permission denied|row-level security/i.test(texto)) return 'Você não tem permissão para fazer isso nesta obra.'
  if (erro.code === '23514' && /check constraint/i.test(texto)) return 'Algum campo está com valor inválido. Confira e tente de novo.'
  if (['23514', '42501'].includes(erro.code)) return texto
  if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. Nada foi gravado; confira a internet e tente de novo.'
  return 'Não foi possível gravar. Nada foi gravado; tente de novo.'
}
