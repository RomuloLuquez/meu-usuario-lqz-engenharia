// ============================================================
// CAMADA DE DADOS — a única porta do banco.
// Nenhuma tela lê o mock nem chama o Supabase direto: tudo passa por aqui.
//
// MULTI-OBRA: a obra escolhida fica guardada aqui dentro (definirObraAtual).
// Toda função de lançamento filtra por ela sozinha; as telas NÃO passam
// obra_id. Assim nenhuma tela consegue esquecer o filtro.
// Exceções, todas com o nome dizendo o que são:
//   - listarObrasPermitidas: a lista de obras do seletor;
//   - listarFornecedores: cadastro compartilhado, sem obra_id;
//   - listarCatalogoDeMateriais: cadastro compartilhado, sem obra_id;
//   - listarEmpresasParaPendencia: só id e nome dos fornecedores, sem obra_id;
//   - listarModelosFvs: modelos de FVS, cadastro compartilhado, sem obra_id;
//   - listarContas e alterarConta: as contas (profiles), da tela Equipe;
//   - comparativoDasObras: a ÚNICA tela que mostra obras lado a lado.
//
// Toda função devolve { data, erro }. A tela nunca vê erro cru.
// Na Etapa 7 o miolo vira Supabase (USAR_MOCK = false) e nenhuma tela muda.
// ============================================================
import * as mock from './mockData.js'
import { supabase } from './supabase.js'
import { mensagemDoLogin, mensagemDaConta } from './acesso.js'
import { hojeIso, paraIso, arredondar, centavos, momentoLocal } from './formato.js'
import { pagamentoPendente, notaPendente, montarPagamento, montarNota, mensagemDoDinheiro } from './conciliacao.js'
import { alertaDeDevolucao, ponteDasObras } from './obras.js'
import { motivoParaNaoSalvarDiario, mensagemDoDiario, caminhoDaFoto, mensagemDaFoto } from './diario.js'
import { motivoParaNaoCriar, motivoParaNaoMover, lerQuantidade } from './materiais.js'
import { mensagemDoBanco } from './erros.js'
import { saldoDosMovimentos, insumoCritico, motivoParaNaoBaixar } from './estoque.js'
import {
  motivoParaNaoSalvarAtividade, motivoParaNaoPendurar, mensagemDoPlanejamento, proximaOrdem, montarArvore, lerPercentual, ERRO_PERCENTUAL,
  errosDoCalendario, arrumarFeriados, DIAS_DE_TRABALHO_PADRAO,
  motivoParaNaoSalvarRestricao, semanaDaRestricao, semanaAoMover, semanaAtualDaRestricao,
} from './planejamento.js'
import {
  errosDoNovoContrato, motivoDoValor, motivoParaNaoMover as motivoParaNaoMoverContrato, pedeValorAoMover,
  lerNumero, totalDoContrato, medidoDoContrato, percentualMedido, medidoPorInteiro, GLOBAL,
  quantidadeMedidaDoItem, valorDoBoletim, motivoDoBoletim, resumoDoBoletim,
} from './empreiteiros.js'
import { motivoParaNaoSalvarPendencia, motivoParaNaoMoverPendencia, proximoNumero, anexarObservacao } from './qualidade.js'
import {
  motivoParaNaoSalvarModelo, limparGrupos, proximoCodigoDeModelo, errosDaNovaVistoria, motivoParaNaoResponder,
  motivoParaNaoFinalizar, motivoParaNaoAbrirNC, proximoCodigoDeNC, motivoParaNaoMoverNC, textoDaTimeline, numerarItens, modeloMudou,
} from './fvs.js'
import { motivoParaNaoSalvarObservacao, motivoParaNaoMoverObservacao } from './gemba.js'
import { SITUACOES_PENDENCIA, SITUACOES_VISTORIA_FVS, SITUACOES_NC, SITUACOES_GEMBA } from './situacoes.js'

// Situações da Qualidade, pela lista oficial (texto idêntico ao CHECK do banco).
const [PENDENCIA_ABERTA, , PENDENCIA_RESOLVIDA] = SITUACOES_PENDENCIA
const [VISTORIA_EM_ANDAMENTO, VISTORIA_CONCLUIDA] = SITUACOES_VISTORIA_FVS
const [NC_ABERTA, , , NC_FECHADA] = SITUACOES_NC
const [GEMBA_PENDENTE, , GEMBA_RESOLVIDO] = SITUACOES_GEMBA

// Cópia mexível do mock, para salvar durante a sessão (some ao recarregar).
const banco = structuredClone({
  profiles: mock.mockProfiles, obras: mock.mockObras,
  membros: mock.mockMembros, fornecedores: mock.mockFornecedores,
  pendencias: mock.mockPendencias,
  modelosFvs: mock.mockModelosFvs, vistoriasFvs: mock.mockVistoriasFvs, naoConformidades: mock.mockNaoConformidades,
  observacoesGemba: mock.mockObservacoesGemba,
})

const ok = (data) => Promise.resolve({ data: structuredClone(data), erro: null })
const falha = (erro) => Promise.resolve({ data: null, erro })
const novoId = (prefixo) => `${prefixo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

// ── Obra escolhida ────────────────────────────────────────────
let obraAtualId = null
// Fase 4: a obra escolhida é do banco (obraAtualBanco). Os módulos que ainda leem o exemplo
// usam obraAtualId, o id da mesma obra no exemplo, achado pela ponte (mesmo código).
let obraAtualBanco = null
let ponte = new Map()
export function definirObraAtual(id) { obraAtualBanco = id; obraAtualId = ponte.get(id) ?? id }
const idNoBanco = (idExemplo) => [...ponte].find(([, e]) => e === idExemplo)?.[0] ?? idExemplo

const SEM_OBRA = 'Nenhuma obra escolhida.'
const daObra = (lista) => lista.filter((x) => x.obra_id === obraAtualId)

// ── Login (Supabase Auth, desde a Fase 2) ─────────────────────
// Devolvem { data, erro } como o resto; o erro já vem em português.
const SEM_SERVIDOR = 'O app não está ligado ao servidor (falta o .env.local).'
const doAuth = (erro) => mensagemDoLogin(erro)

export async function sessaoAtual() {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.auth.getSession()
  return { data: data?.session ?? null, erro: doAuth(error) }
}

// Avisa a cada entrada, saída e retorno do link de senha. Devolve a função que desliga.
export function aoMudarSessao(aviso) {
  if (!supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((evento, sessao) => aviso(evento, sessao))
  return () => data.subscription.unsubscribe()
}

// A linha de profiles de quem está logado (a RLS só deixa ler a própria).
export async function buscarMeuPerfil(usuarioId) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('profiles')
    .select('id, nome, email, role, status, module_permissions').eq('id', usuarioId).maybeSingle()
  if (error) return { data: null, erro: 'Não foi possível carregar a sua conta. Confira a internet e tente de novo.' }
  if (!data) return { data: null, erro: 'Conta sem cadastro no app. Fale com o administrador.' }
  return { data, erro: null }
}

export async function entrar(email, senha) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
  return { data: data?.session ?? null, erro: doAuth(error) }
}

// O nome vai junto; papel e situação quem decide é o banco (gatilho do cadastro).
export async function cadastrar({ nome, email, senha, voltarPara }) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(), password: senha,
    options: { data: { nome: nome.trim() }, emailRedirectTo: voltarPara },
  })
  if (error) return { data: null, erro: doAuth(error) }
  // Com confirmação de e-mail ligada, não volta sessão: a pessoa precisa abrir o link.
  return { data: { precisaConfirmar: !data.session }, erro: null }
}

// `voltarPara`: o endereço do app, para onde o link do e-mail leva.
export async function pedirLinkDeSenha(email, voltarPara) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: voltarPara })
  return { data: !error, erro: doAuth(error) }
}

export async function definirNovaSenha(senha) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { error } = await supabase.auth.updateUser({ password: senha })
  return { data: !error, erro: doAuth(error) }
}

export async function sairDaConta() {
  if (!supabase) return { data: null, erro: null }
  const { error } = await supabase.auth.signOut()
  return { data: !error, erro: doAuth(error) }
}

// ── Equipe: as contas (só o Admin mestre) ─────────────────────
// A RLS de profiles só deixa o Admin mestre ler e mudar as contas dos outros,
// e o gatilho do banco recusa qualquer um mudar a própria. A tela só pede.
const CAMPOS_CONTA = 'id, nome, email, role, status, module_permissions, created_at'

export async function listarContas() {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('profiles').select(CAMPOS_CONTA).order('nome')
  if (error) return { data: null, erro: 'Não foi possível carregar a equipe. Confira a internet e tente de novo.' }
  return { data, erro: null }
}

// Muda papel, situação ou módulos de uma conta. Só essas três colunas saem daqui.
export async function alterarConta(id, { role, status, module_permissions }) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const campos = Object.fromEntries(Object.entries({ role, status, module_permissions }).filter(([, v]) => v !== undefined))
  const { data, error } = await supabase.from('profiles').update(campos).eq('id', id).select(CAMPOS_CONTA).maybeSingle()
  if (error) return { data: null, erro: mensagemDaConta(error) }
  if (!data) return { data: null, erro: 'Você não tem permissão para mudar esta conta.' }
  return { data, erro: null }
}

// ── Obras (do banco desde a Fase 4) ───────────────────────────
// A RLS decide quais obras voltam: Admin mestre e Gerente, todas; os outros, as de membros.
const CAMPOS_OBRA = 'id, codigo, nome, tipo, situacao, contratante, endereco, data_inicio, data_prevista_termino, percentual_avanco'
const ERRO_OBRAS = 'Não foi possível carregar as obras. Confira a internet e tente de novo.'

export async function listarObrasPermitidas(perfil) {
  if (!perfil || perfil.status !== 'ativo') return { data: [], erro: null }
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('obras').select(CAMPOS_OBRA).order('nome')
  if (error) return { data: null, erro: ERRO_OBRAS }
  ponte = ponteDasObras(data, banco.obras)
  return { data, erro: null }
}

export async function buscarObraAtual() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('obras').select(CAMPOS_OBRA).eq('id', obraAtualBanco).maybeSingle()
  if (error) return { data: null, erro: ERRO_OBRAS }
  return data ? { data, erro: null } : falha(SEM_OBRA)
}

// Quem está na obra escolhida (ficha da obra). Só id, nome e papel: o e-mail é só do admin.
export async function listarEquipeDaObra() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.rpc('equipe_da_obra', { p_obra: obraAtualBanco })
  if (error) return { data: null, erro: 'Não foi possível carregar a equipe da obra.' }
  return { data: data.map((m) => ({ id: m.membro_id, profile_id: m.profile_id, nome: m.nome, role: m.role })), erro: null }
}

// ── Obras de cada pessoa (tela Equipe, só o Admin mestre) ─────
export async function listarMembros() {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('membros').select('id, obra_id, profile_id')
  if (error) return { data: null, erro: 'Não foi possível carregar quem está em cada obra.' }
  return { data, erro: null }
}

export async function incluirNaObra(profileId, obraId) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('membros').insert({ profile_id: profileId, obra_id: obraId })
    .select('id, obra_id, profile_id').single()
  if (error) return { data: null, erro: error.code === '23505' ? 'Esta pessoa já está nesta obra.' : mensagemDaConta(error) }
  return { data, erro: null }
}

export async function tirarDaObra(membroId) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('membros').delete().eq('id', membroId).select('id')
  if (error) return { data: null, erro: mensagemDaConta(error) }
  if (!data.length) return { data: null, erro: 'Você não tem permissão para tirar pessoas da obra.' }
  return { data: true, erro: null }
}

// ── Dinheiro: contrato, pagamentos, notas e vínculos (do banco desde a Fase 4) ──
// A RLS decide quem vê (módulo de dinheiro ligado) e quem grava; o gatilho do banco garante
// que a soma dos vínculos nunca passa do valor, em centavos. A situação é calculada aqui, a partir
// dos vínculos, pela mesma regra de src/lib/conciliacao.js.
const ERRO_DINHEIRO = 'Não foi possível carregar pagamentos e notas. Confira a internet e tente de novo.'
const CAMPOS_PAGAMENTO = 'id, obra_id, fornecedor_id, data_pagamento, valor, forma, categoria, descricao, comprovante_caminho, dispensa_motivo'
const CAMPOS_NOTA = 'id, obra_id, fornecedor_id, numero, data_emissao, valor, recebida_por, arquivo_caminho'
const CAMPOS_VINCULO = 'id, obra_id, pagamento_id, nota_id, valor, created_at'

// Nome de quem recebeu, sem CNPJ nem telefone (a ficha completa é do módulo Fornecedores).
async function nomesDosFornecedores() {
  const { data, error } = await supabase.rpc('nomes_dos_fornecedores')
  if (error) return { data: null, error }
  const nome = new Map(data.map((f) => [f.id, f.nome]))
  return { data: (id) => nome.get(id) ?? 'Sem fornecedor', error: null }
}

// Tudo de dinheiro da obra escolhida, já montado: pagamentos, notas e vínculos.
async function dinheiroDaObra() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const daObraNoBanco = (tabela, campos) => todasAsLinhas(() =>
    supabase.from(tabela).select(campos).eq('obra_id', obraAtualBanco).order('id'))
  const [pags, notas, vincs, nomes] = await Promise.all([
    daObraNoBanco('pagamentos', CAMPOS_PAGAMENTO), daObraNoBanco('notas_fiscais', CAMPOS_NOTA),
    daObraNoBanco('pagamento_notas', CAMPOS_VINCULO), nomesDosFornecedores(),
  ])
  if (pags.error || notas.error || vincs.error || nomes.error) return { data: null, erro: ERRO_DINHEIRO }
  const vinculos = vincs.data.map((v) => ({ ...v, valor: Number(v.valor) }))
  return { data: {
    pagamentos: pags.data.map((p) => montarPagamento(p, vinculos, nomes.data)),
    notas: notas.data.map((n) => montarNota(n, vinculos, nomes.data)),
    vinculos,
  }, erro: null }
}

// Contrato da obra: só quem tem módulo de dinheiro recebe (RLS de obras_contratos).
export async function buscarContratoDaObra() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('obras_contratos').select('id, obra_id, valor_contrato, observacao')
    .eq('obra_id', obraAtualBanco).maybeSingle()
  if (error) return { data: null, erro: ERRO_DINHEIRO }
  return { data: data && { ...data, valor_contrato: Number(data.valor_contrato) }, erro: null }
}

export async function listarPagamentos({ situacao, soPendentes } = {}) {
  const lido = await dinheiroDaObra()
  if (lido.erro) return lido
  let lista = lido.data.pagamentos
  if (soPendentes) lista = lista.filter(pagamentoPendente)
  if (situacao) lista = lista.filter((p) => p.situacao === situacao)
  const ordem = soPendentes ? 1 : -1 // pendentes: mais antigos primeiro
  return ok(lista.sort((a, b) => ordem * a.data_pagamento.localeCompare(b.data_pagamento)))
}

export async function listarNotas({ situacao, soPendentes } = {}) {
  const lido = await dinheiroDaObra()
  if (lido.erro) return lido
  let lista = lido.data.notas
  if (soPendentes) lista = lista.filter(notaPendente)
  if (situacao) lista = lista.filter((n) => n.situacao === situacao)
  const ordem = soPendentes ? 1 : -1
  return ok(lista.sort((a, b) => ordem * a.data_emissao.localeCompare(b.data_emissao)))
}

export async function buscarPagamento(id) {
  const lido = await dinheiroDaObra()
  if (lido.erro) return lido
  const { pagamentos, notas, vinculos } = lido.data
  const p = pagamentos.find((x) => x.id === id)
  if (!p) return falha('Pagamento não encontrado nesta obra.')
  return ok({ ...p, vinculos: vinculos.filter((v) => v.pagamento_id === id).map((v) => {
    const n = notas.find((x) => x.id === v.nota_id)
    return { ...v, rotulo: `Nota ${n?.numero}`, data: n?.data_emissao }
  }) })
}

export async function buscarNota(id) {
  const lido = await dinheiroDaObra()
  if (lido.erro) return lido
  const { pagamentos, notas, vinculos } = lido.data
  const n = notas.find((x) => x.id === id)
  if (!n) return falha('Nota não encontrada nesta obra.')
  return ok({ ...n, vinculos: vinculos.filter((v) => v.nota_id === id).map((v) => {
    const p = pagamentos.find((x) => x.id === v.pagamento_id)
    return { ...v, rotulo: `Pagamento — ${p?.descricao ?? p?.fornecedor_nome}`, data: p?.data_pagamento }
  }) })
}

// O mês do vínculo é o do relógio do Brasil, não o do UTC gravado no banco.
const diaLocal = (momento) => paraIso(new Date(momento))

export async function resumoDaConciliacao() {
  const lido = await dinheiroDaObra()
  if (lido.erro) return lido
  const pags = lido.data.pagamentos.filter(pagamentoPendente)
  const notas = lido.data.notas.filter(notaPendente)
  const inicioMes = hojeIso().slice(0, 8) + '01'
  const conciliadoNoMes = lido.data.vinculos
    .filter((v) => diaLocal(v.created_at) >= inicioMes).reduce((s, v) => s + centavos(v.valor), 0) / 100
  return ok({
    pagamentosSemNota: pags.length, valorPagamentosSemNota: pags.reduce((s, p) => s + centavos(p.falta), 0) / 100,
    notasSemPagamento: notas.length, valorNotasSemPagamento: notas.reduce((s, n) => s + centavos(n.falta), 0) / 100,
    conciliadoNoMes,
  })
}

export async function vincular(pagamentoId, notaId, valor) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  if (!pagamentoId || !notaId) return falha('Escolha um pagamento e uma nota.')
  if (!(centavos(valor) > 0)) return falha('O valor do vínculo precisa ser maior que zero.')
  const { data: { user } } = await supabase.auth.getUser()
  const { error } = await supabase.from('pagamento_notas').insert({
    obra_id: obraAtualBanco, pagamento_id: pagamentoId, nota_id: notaId,
    valor: centavos(valor) / 100, created_by: user?.id,
  })
  if (error) return { data: null, erro: mensagemDoDinheiro(error) }
  return ok(true)
}

export async function dispensarNota(pagamentoId, motivo) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  if (!motivo?.trim()) return falha('Escreva o motivo da dispensa.')
  const { data, error } = await supabase.from('pagamentos').update({ dispensa_motivo: motivo.trim() })
    .eq('id', pagamentoId).eq('obra_id', obraAtualBanco).select('id')
  if (error) return { data: null, erro: mensagemDoDinheiro(error) }
  if (!data.length) return falha('Você não tem permissão para fazer isso nesta obra.')
  return ok(true)
}

// ── Campo: diário e fotos (do banco desde a Fase 4) ──────────
// A RLS decide: quem vê a obra e tem o módulo Diário lê; o Usuário edita só o dele, até 7 dias.
const CAMPOS_DIARIO = 'id, obra_id, data, clima, efetivo_proprio, efetivo_terceiros, atividades, ocorrencias, created_by'
const CAMPOS_FOTO = 'id, obra_id, diario_id, caminho, legenda, visivel_cliente, data, cor'
const ERRO_DIARIO = 'Não foi possível carregar o diário. Confira a internet e tente de novo.'

// O Supabase devolve no máximo 1.000 linhas por pedido, sem avisar. Lê em páginas até acabar.
// montar() cria o pedido de novo a cada página (o mesmo pedido não pode ser usado duas vezes).
const PAGINA = 1000
async function todasAsLinhas(montar) {
  const linhas = []
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await montar().range(de, de + PAGINA - 1)
    if (error) return { data: null, error }
    linhas.push(...data)
    if (data.length < PAGINA) return { data: linhas, error: null }
  }
}

export async function listarDiarios() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  // fotos(count): o banco conta as fotos de cada diário; nada de trazer todas só para contar.
  const [diarios, autores] = await Promise.all([
    todasAsLinhas(() => supabase.from('diarios').select(`${CAMPOS_DIARIO}, fotos(count)`)
      .eq('obra_id', obraAtualBanco).order('data', { ascending: false })),
    supabase.rpc('autores_dos_diarios', { p_obra: obraAtualBanco }),
  ])
  if (diarios.error || autores.error) return { data: null, erro: ERRO_DIARIO }
  const nome = new Map(autores.data.map((a) => [a.id, a.nome]))
  return { data: diarios.data.map(({ fotos, ...d }) => ({
    ...d, autor_nome: nome.get(d.created_by) ?? '—', fotos: fotos[0]?.count ?? 0,
  })), erro: null }
}

export async function buscarDiarioDoDia(data) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data: d, error } = await supabase.from('diarios').select(CAMPOS_DIARIO)
    .eq('obra_id', obraAtualBanco).eq('data', data).maybeSingle()
  if (error) return { data: null, erro: ERRO_DIARIO }
  if (!d) return { data: null, erro: null }
  const fotos = await supabase.from('fotos').select(CAMPOS_FOTO).eq('diario_id', d.id).order('created_at')
  if (fotos.error) return { data: null, erro: ERRO_DIARIO }
  return { data: { ...d, fotos: await comEndereco(fotos.data) }, erro: null }
}

// Grava o diário do dia: cria se ainda não existe (id vazio), senão edita o que já está lá.
export async function salvarDiario(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const motivo = motivoParaNaoSalvarDiario(dados)
  if (motivo) return falha(motivo)
  const campos = {
    clima: dados.clima, efetivo_proprio: dados.efetivo_proprio, efetivo_terceiros: dados.efetivo_terceiros,
    atividades: dados.atividades.trim(), ocorrencias: dados.ocorrencias?.trim() || null,
  }
  const pedido = dados.id
    ? supabase.from('diarios').update(campos).eq('id', dados.id).select('id')
    : supabase.from('diarios').insert({ ...campos, obra_id: obraAtualBanco, data: dados.data }).select('id')
  const { data, error } = await pedido
  if (error) return { data: null, erro: mensagemDoDiario(error) }
  if (!data.length) return falha('Você só pode editar o diário que lançou, até 7 dias depois do dia.')
  return { data: true, erro: null }
}

export async function listarFotos({ soVisiveisAoCliente } = {}) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await todasAsLinhas(() => {
    const consulta = supabase.from('fotos').select(CAMPOS_FOTO).eq('obra_id', obraAtualBanco)
    return (soVisiveisAoCliente ? consulta.eq('visivel_cliente', true) : consulta).order('data', { ascending: false }).order('id')
  })
  if (error) return { data: null, erro: 'Não foi possível carregar as fotos.' }
  return { data: await comEndereco(data), erro: null }
}

// O bucket é privado: cada foto ganha um endereço assinado que vale 1 hora, só para quem
// pode ver a linha da foto. Foto de exemplo (sem arquivo) fica sem endereço e a tela pinta a cor.
const VALIDADE_DO_ENDERECO = 60 * 60
async function comEndereco(fotos) {
  if (!fotos.length) return fotos
  const { data } = await supabase.storage.from('fotos').createSignedUrls(fotos.map((f) => f.caminho), VALIDADE_DO_ENDERECO)
  const url = new Map((data ?? []).filter((u) => u.signedUrl).map((u) => [u.path, u.signedUrl]))
  return fotos.map((f) => ({ ...f, url: url.get(f.caminho) ?? null }))
}

// Envia a foto (já reduzida pela tela) e grava a linha. A foto nasce escondida do cliente.
// Se a linha não gravar, o arquivo enviado é apagado: nada de arquivo órfão no bucket.
export async function enviarFoto({ foto, diarioId, dia, legenda }) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const id = crypto.randomUUID()
  const caminho = caminhoDaFoto(obraAtualBanco, dia, id)
  const envio = await supabase.storage.from('fotos').upload(caminho, foto, { contentType: 'image/jpeg', upsert: false })
  if (envio.error) return { data: null, erro: mensagemDaFoto(envio.error) }
  const { data, error } = await supabase.from('fotos')
    .insert({ id, obra_id: obraAtualBanco, diario_id: diarioId, caminho, legenda: legenda?.trim() || null, data: dia })
    .select(CAMPOS_FOTO).single()
  if (error) {
    await supabase.storage.from('fotos').remove([caminho])
    return { data: null, erro: mensagemDaFoto(error) }
  }
  return { data, erro: null }
}

// Liberar ou esconder para o cliente (só a gestão; o banco recusa os outros).
export async function liberarFotoAoCliente(id, visivel) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('fotos').update({ visivel_cliente: visivel }).eq('id', id).select('id')
  if (error) return { data: null, erro: mensagemDaFoto(error) }
  if (!data.length) return { data: null, erro: 'Você não tem permissão para mudar esta foto.' }
  return { data: true, erro: null }
}

// Apagar a foto: a linha primeiro (quem não pode é recusado aqui), depois o arquivo.
export async function apagarFoto(foto) {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('fotos').delete().eq('id', foto.id).select('id')
  if (error) return { data: null, erro: mensagemDaFoto(error) }
  if (!data.length) return { data: null, erro: 'Você não tem permissão para apagar esta foto.' }
  await supabase.storage.from('fotos').remove([foto.caminho])
  return { data: true, erro: null }
}

// ── Equipamentos (do banco desde a Fase 4) ────────────────────
// A RLS decide: quem vê a obra e tem o módulo Equipamentos. A locadora vem por uma função que
// devolve só o nome (a ficha do fornecedor, com CNPJ e telefone, é de outro módulo).
const CAMPOS_EQUIPAMENTO = 'id, obra_id, nome, codigo, origem, fornecedor_id, situacao, data_chegada, devolver_ate, observacao'
const ERRO_EQUIPAMENTOS = 'Não foi possível carregar os equipamentos. Confira a internet e tente de novo.'

export async function listarEquipamentos({ incluirDevolvidos = false } = {}) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const [equipamentos, locadoras] = await Promise.all([
    todasAsLinhas(() => {
      const consulta = supabase.from('equipamentos').select(CAMPOS_EQUIPAMENTO).eq('obra_id', obraAtualBanco)
      return (incluirDevolvidos ? consulta : consulta.neq('situacao', 'Devolvido')).order('nome').order('id')
    }),
    supabase.rpc('locadoras_dos_equipamentos'),
  ])
  if (equipamentos.error || locadoras.error) return { data: null, erro: ERRO_EQUIPAMENTOS }
  const hoje = hojeIso()
  const nome = new Map(locadoras.data.map((l) => [l.id, l.nome]))
  return { data: equipamentos.data.map((e) => ({
    ...e, locadora_nome: e.fornecedor_id ? (nome.get(e.fornecedor_id) ?? 'Sem fornecedor') : null,
    alerta: alertaDeDevolucao(e, hoje),
  })), erro: null }
}

// ── Planejamento, serviços e medição (do banco desde a Fase 4) ──
// A RLS decide: Planejamento para quem tem o módulo; as atividades da semana também para quem
// tem o Diário (o Diário de hoje marca feito/não feito); medição e preços só com o módulo Obras.
// Os gatilhos do banco garantem que nada muda de obra nem aponta para linha de outra obra.
const ERRO_PLANEJAMENTO = 'Não foi possível carregar o planejamento. Confira a internet e tente de novo.'
const CAMPOS_EAP = 'id, obra_id, pai_id, ordem, titulo, inicio, fim, percentual, situacao, responsavel, servico_id, motivo, arquivada'
const CAMPOS_ATIVIDADE = 'id, obra_id, semana_inicio, servico_id, descricao, responsavel, dia_previsto, situacao, motivo, servico:servicos(item)'
const CAMPOS_RESTRICAO = 'id, obra_id, atividade_id, descricao, tipo, prazo, responsavel, semana_inicio, resolvida'
const naoGravou = (error) => ({ data: null, erro: mensagemDoPlanejamento(error) })
const daEap = (a) => ({ ...a, percentual: Number(a.percentual) })
const daAtividade = ({ servico, ...a }) => ({ ...a, servico_item: servico?.item ?? null })

// Atividades da semana (curto prazo); sem semana, todas da obra (relatórios).
async function lerAtividades(semanaInicio) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lidas = await todasAsLinhas(() => {
    const consulta = supabase.from('atividades').select(CAMPOS_ATIVIDADE).eq('obra_id', obraAtualBanco)
    return (semanaInicio ? consulta.eq('semana_inicio', semanaInicio) : consulta).order('dia_previsto').order('id')
  })
  if (lidas.error) return { data: null, erro: ERRO_PLANEJAMENTO }
  return { data: lidas.data.map(daAtividade), erro: null }
}

export const listarAtividadesDaSemana = (semanaInicio) => lerAtividades(semanaInicio)

export async function mudarSituacaoDaAtividade(id, situacao, motivo = null) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  if (situacao === 'Não feita' && !motivo?.trim()) return falha('Diga o motivo de não ter sido feita.')
  const { data, error } = await supabase.from('atividades')
    .update({ situacao, motivo: situacao === 'Não feita' ? motivo.trim() : null })
    .eq('id', id).eq('obra_id', obraAtualBanco).select('id')
  if (error) return naoGravou(error)
  if (!data.length) return falha('Atividade não encontrada nesta obra.')
  return ok(true)
}

// Sem preço: quem vê o planejamento ou o diário também lê as quantidades.
export async function listarServicos() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lidos = await todasAsLinhas(() => supabase.from('servicos')
    .select('id, obra_id, item, descricao, unidade, quantidade, inicio_previsto, fim_previsto, percentual_realizado')
    .eq('obra_id', obraAtualBanco).order('id'))
  if (lidos.error) return { data: null, erro: ERRO_PLANEJAMENTO }
  return ok(lidos.data
    .map((s) => ({ ...s, quantidade: Number(s.quantidade), percentual_realizado: Number(s.percentual_realizado) }))
    .sort((a, b) => a.item.localeCompare(b.item, 'pt-BR', { numeric: true })))
}

// ── Planejamento: a EAP ──
// Uma lista só por obra, lida pelas quatro abas. A árvore e o código
// (1, 1.1...) são montados em src/lib/planejamento.js.
export async function listarEap() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lidas = await todasAsLinhas(() => supabase.from('eap_atividades').select(CAMPOS_EAP)
    .eq('obra_id', obraAtualBanco).order('ordem').order('id'))
  if (lidas.error) return { data: null, erro: ERRO_PLANEJAMENTO }
  return { data: lidas.data.map(daEap), erro: null }
}

// Cria (sem `id`) ou edita (com `id`) título, datas e onde a atividade fica.
export async function salvarAtividadeDaEap(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  const motivo = motivoParaNaoSalvarAtividade(dados)
  if (motivo) return falha(motivo)
  const lida = await listarEap()
  if (lida.erro) return lida
  const lista = lida.data
  const paiId = dados.pai_id || null
  const atual = dados.id ? lista.find((x) => x.id === dados.id) : null
  if (dados.id && !atual) return falha('Atividade não encontrada nesta obra.')
  const naoPendura = motivoParaNaoPendurar(lista, atual, paiId)
  if (naoPendura) return falha(naoPendura)
  const campos = { titulo: dados.titulo.trim(), inicio: dados.inicio, fim: dados.fim, pai_id: paiId }
  const gravado = atual
    ? await supabase.from('eap_atividades')
      .update(paiId !== atual.pai_id ? { ...campos, ordem: proximaOrdem(lista, paiId) } : campos)
      .eq('id', atual.id).eq('obra_id', obraAtualBanco).select(CAMPOS_EAP).maybeSingle()
    : await supabase.from('eap_atividades')
      .insert({ obra_id: obraAtualBanco, ordem: proximaOrdem(lista, paiId), ...campos })
      .select(CAMPOS_EAP).single()
  if (gravado.error) return naoGravou(gravado.error)
  if (!gravado.data) return falha('Atividade não encontrada nesta obra.')
  return ok(daEap(gravado.data))
}

// Arquivar não apaga: a atividade e as filhas saem das listas e voltam ao desarquivar.
export async function arquivarAtividadeDaEap(id, arquivada) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('eap_atividades').update({ arquivada: Boolean(arquivada) })
    .eq('id', id).eq('obra_id', obraAtualBanco).select(CAMPOS_EAP).maybeSingle()
  if (error) return naoGravou(error)
  if (!data) return falha('Atividade não encontrada nesta obra.')
  return ok(daEap(data))
}

// Avanço real (%) de uma atividade sem filhas ativas. O do grupo é calculado
// pelas de dentro (comAvanco) e não se digita.
export async function atualizarPercentualDaEap(id, texto) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  const lida = await listarEap()
  if (lida.erro) return lida
  const lista = lida.data
  if (!montarArvore(lista).some((x) => x.id === id)) return falha('Atividade não encontrada nesta obra.')
  if (lista.some((x) => x.pai_id === id && !x.arquivada)) {
    return falha('O avanço do grupo é calculado pelas subatividades.')
  }
  const percentual = lerPercentual(texto)
  if (percentual === null) return falha(ERRO_PERCENTUAL)
  const { data, error } = await supabase.from('eap_atividades').update({ percentual })
    .eq('id', id).eq('obra_id', obraAtualBanco).select(CAMPOS_EAP).maybeSingle()
  if (error) return naoGravou(error)
  if (!data) return falha('Atividade não encontrada nesta obra.')
  return ok(daEap(data))
}

// Calendário de trabalho da obra (dias da semana e feriados próprios).
// Obra sem calendário salvo usa o padrão: segunda a sexta.
export async function buscarCalendario() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('obras_calendario').select('dias, feriados')
    .eq('obra_id', obraAtualBanco).maybeSingle()
  if (error) return { data: null, erro: ERRO_PLANEJAMENTO }
  return ok({ dias: data?.dias ?? DIAS_DE_TRABALHO_PADRAO, feriados: data?.feriados ?? [] })
}

// Um calendário por obra: salvar de novo atualiza o mesmo (unique no banco).
export async function salvarCalendario(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const motivo = Object.values(errosDoCalendario(dados))[0]
  if (motivo) return falha(motivo)
  const campos = { dias: [...new Set(dados.dias)].sort((a, b) => a - b), feriados: arrumarFeriados(dados.feriados) }
  const { data, error } = await supabase.from('obras_calendario')
    .upsert({ obra_id: obraAtualBanco, ...campos }, { onConflict: 'obra_id' }).select('dias, feriados').single()
  if (error) return naoGravou(error)
  return ok(data)
}

// ── Restrições do Lookahead (Médio prazo) ─────────────────────
export async function listarRestricoes() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lidas = await todasAsLinhas(() => supabase.from('restricoes').select(CAMPOS_RESTRICAO)
    .eq('obra_id', obraAtualBanco).order('id'))
  if (lidas.error) return { data: null, erro: ERRO_PLANEJAMENTO }
  return { data: lidas.data, erro: null }
}

async function lerRestricao(id) {
  const { data, error } = await supabase.from('restricoes').select(CAMPOS_RESTRICAO)
    .eq('id', id).eq('obra_id', obraAtualBanco).maybeSingle()
  if (error) return { data: null, erro: ERRO_PLANEJAMENTO }
  if (!data) return falha('Restrição não encontrada nesta obra.')
  return { data, erro: null }
}

async function gravarRestricao(id, campos) {
  const { data, error } = await supabase.from('restricoes').update(campos)
    .eq('id', id).eq('obra_id', obraAtualBanco).select(CAMPOS_RESTRICAO).maybeSingle()
  if (error) return naoGravou(error)
  if (!data) return falha('Restrição não encontrada nesta obra.')
  return ok(data)
}

// Cria ou edita. A atividade tem de ser ativa e desta obra. A semana da
// restrição nova é a da atividade (nunca antes desta); editar não muda a semana.
export async function salvarRestricao(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  const motivo = motivoParaNaoSalvarRestricao(dados)
  if (motivo) return falha(motivo)
  const lida = await listarEap()
  if (lida.erro) return lida
  const atividade = montarArvore(lida.data).find((a) => a.id === dados.atividade_id)
  if (!atividade) return falha('A atividade escolhida não está ativa nesta obra.')
  const campos = {
    atividade_id: atividade.id, descricao: dados.descricao.trim(), tipo: dados.tipo,
    prazo: dados.prazo, responsavel: dados.responsavel.trim(),
  }
  if (dados.id) return gravarRestricao(dados.id, campos)
  const { data, error } = await supabase.from('restricoes')
    .insert({ obra_id: obraAtualBanco, ...campos, semana_inicio: semanaDaRestricao(atividade, hojeIso()), resolvida: false })
    .select(CAMPOS_RESTRICAO).single()
  if (error) return naoGravou(error)
  return ok(data)
}

export async function resolverRestricao(id, resolvida) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lida = await lerRestricao(id)
  if (lida.erro) return lida
  // Resolvida em semana passada sumiria do quadro (e não daria para reabrir):
  // ela foi resolvida nesta semana, então fica nesta.
  const campos = { resolvida: Boolean(resolvida) }
  if (resolvida) campos.semana_inicio = semanaAtualDaRestricao(lida.data, hojeIso())
  return gravarRestricao(id, campos)
}

// passo: -1 (semana anterior) ou +1 (próxima). Não volta para antes desta semana.
export async function moverRestricao(id, passo) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  if (passo !== 1 && passo !== -1) return falha('Movimento inválido.')
  const lida = await lerRestricao(id)
  if (lida.erro) return lida
  const semana = semanaAoMover(lida.data, passo, hojeIso())
  if (!semana) return falha('A restrição já está na semana atual.')
  return gravarRestricao(id, { semana_inicio: semana })
}

// Apagar de vez: só para restrição lançada por engano (a tela pede confirmação), e só a gestão.
// A resolvida fica no histórico: marque como resolvida em vez de excluir.
export async function excluirRestricao(id) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('restricoes').delete()
    .eq('id', id).eq('obra_id', obraAtualBanco).select('id')
  if (error) return naoGravou(error)
  if (!data.length) return falha('Só o Admin mestre e o Gerente excluem restrição. Marque como resolvida.')
  return ok({ id })
}

// Medições do cliente: só com o módulo Obras (é dinheiro).
export async function listarMedicoes() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.from('medicoes').select('id, obra_id, mes_referencia, situacao')
    .eq('obra_id', obraAtualBanco).order('mes_referencia', { ascending: false })
  if (error) return { data: null, erro: ERRO_PLANEJAMENTO }
  return ok(data)
}

// ── Contratos de empreiteiros (do banco desde a Fase 4) ───────
// O que a obra paga a quem executa. Não é a medição do cliente (listarMedicoes).
// Total, medido e % não são guardados: saem dos itens e dos boletins (src/lib/empreiteiros.js).
// A RLS decide quem vê (módulo Empreiteiros ou Relatórios) e quem grava (só a gestão). Ativar o
// contrato e lançar o boletim são uma função só no banco cada, numa transação.
const ERRO_EMPREITEIROS = 'Não foi possível carregar os contratos de empreiteiros. Confira a internet e tente de novo.'
const CAMPOS_CONTRATO_EMP = 'id, obra_id, fornecedor_id, descricao, situacao, tipo_valor, valor_global'
const numeroOuNulo = (v) => (v === null || v === undefined ? null : Number(v))

// Contratos da obra (ou só um, com `contratoId`) com itens, boletins, linhas e o nome do fornecedor.
async function lerEmpreiteiros(contratoId) {
  const doContrato = (consulta, campo) => (contratoId ? consulta.eq(campo, contratoId) : consulta)
  const [contratos, itens, boletins, linhas, nomes] = await Promise.all([
    todasAsLinhas(() => doContrato(supabase.from('empreiteiro_contratos').select(CAMPOS_CONTRATO_EMP)
      .eq('obra_id', obraAtualBanco), 'id').order('created_at').order('id')),
    todasAsLinhas(() => doContrato(supabase.from('empreiteiro_itens')
      .select('id, contrato_id, descricao, unidade, quantidade, preco_unitario, ordem').eq('obra_id', obraAtualBanco), 'contrato_id')
      .order('ordem').order('id')),
    todasAsLinhas(() => doContrato(supabase.from('empreiteiro_boletins').select('id, contrato_id, numero, data, valor')
      .eq('obra_id', obraAtualBanco), 'contrato_id').order('id')),
    todasAsLinhas(() => supabase.from('empreiteiro_boletim_linhas').select('id, boletim_id, item_id, quantidade')
      .eq('obra_id', obraAtualBanco).order('id')),
    nomesDosFornecedores(),
  ])
  if ([contratos, itens, boletins, linhas, nomes].some((r) => r.error)) return { data: null, erro: ERRO_EMPREITEIROS }
  return {
    data: {
      contratos: contratos.data.map((c) => ({ ...c, valor_global: numeroOuNulo(c.valor_global) })),
      itens: itens.data.map((i) => ({ ...i, quantidade: Number(i.quantidade), preco_unitario: Number(i.preco_unitario) })),
      boletins: boletins.data.map((b) => ({ ...b, valor: numeroOuNulo(b.valor) })),
      linhas: linhas.data.map((l) => ({ ...l, quantidade: Number(l.quantidade) })),
      nomeDoFornecedor: nomes.data,
    },
    erro: null,
  }
}

function contextoDoContrato(c, lido) {
  const itens = lido.itens.filter((i) => i.contrato_id === c.id).sort((a, b) => a.ordem - b.ordem)
  const boletins = lido.boletins.filter((b) => b.contrato_id === c.id)
  const ids = boletins.map((b) => b.id)
  const linhas = lido.linhas.filter((l) => ids.includes(l.boletim_id))
  return { itens, boletins, linhas }
}

function montarContratoEmpreiteiro(c, lido) {
  const ctx = contextoDoContrato(c, lido)
  const total = totalDoContrato(c, ctx.itens)
  const medido = medidoDoContrato(c, ctx.boletins, ctx.linhas, ctx.itens)
  return {
    ...c, fornecedor_nome: lido.nomeDoFornecedor(c.fornecedor_id), itens: ctx.itens,
    total, medido, percentual: percentualMedido(medido, total), saldo: arredondar(total - medido),
    qtd_boletins: ctx.boletins.length, medido_por_inteiro: medidoPorInteiro(c, ctx),
  }
}

export async function listarContratosEmpreiteiro() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await lerEmpreiteiros()
  if (lido.erro) return lido
  return ok(lido.data.contratos.map((c) => montarContratoEmpreiteiro(c, lido.data)))
}

// Nasce em "Em Elaboração", sem valor (o valor entra ao ativar).
export async function criarContratoEmpreiteiro(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const motivo = Object.values(errosDoNovoContrato(dados))[0]
  if (motivo) return falha(motivo)
  const gravado = await supabase.from('empreiteiro_contratos')
    .insert({ obra_id: obraAtualBanco, fornecedor_id: dados.fornecedor_id, descricao: dados.descricao.trim() })
    .select(CAMPOS_CONTRATO_EMP).single()
  if (gravado.error) {
    return { data: null, erro: mensagemDoBanco(gravado.error, { naoExiste: 'Empreiteiro não está no cadastro de fornecedores.' }) }
  }
  const lido = await lerEmpreiteiros(gravado.data.id)
  if (lido.erro) return lido
  return ok(montarContratoEmpreiteiro(lido.data.contratos[0], lido.data))
}

// Leva o contrato para a coluna vizinha. Indo para "Aprovado / Ativo", `valor`
// traz o cadastro do valor ({ tipo_valor, valor_global, itens }), que substitui o anterior.
export async function moverContratoEmpreiteiro(id, para, valor = null) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await lerEmpreiteiros(id)
  if (lido.erro) return lido
  const c = lido.data.contratos[0]
  if (!c) return falha('Contrato não encontrado nesta obra.')
  const pedeValor = pedeValorAoMover(c, para)
  if (pedeValor) {
    const motivoValor = motivoDoValor(valor ?? {})
    if (motivoValor) return falha(motivoValor)
  }
  // Confere o movimento já com o valor novo, antes de gravar qualquer coisa.
  const novo = pedeValor
    ? { ...c, tipo_valor: valor.tipo_valor, valor_global: valor.tipo_valor === GLOBAL ? lerNumero(valor.valor_global) : null }
    : c
  const itensNovos = pedeValor && valor.tipo_valor !== GLOBAL
    ? valor.itens.map((i) => ({
      descricao: i.descricao.trim(), unidade: i.unidade, quantidade: lerNumero(i.quantidade), preco_unitario: lerNumero(i.preco_unitario),
    }))
    : null
  const ctx = contextoDoContrato(c, lido.data)
  const motivo = motivoParaNaoMoverContrato(novo, para, pedeValor ? { ...ctx, itens: itensNovos ?? [] } : ctx)
  if (motivo) return falha(motivo)
  if (pedeValor) {
    const { error } = await supabase.rpc('ativar_contrato_empreiteiro', {
      p_contrato: c.id, p_tipo: novo.tipo_valor, p_valor_global: novo.valor_global, p_itens: itensNovos ?? [],
    })
    if (error) return { data: null, erro: mensagemDoBanco(error) }
  } else {
    const { data, error } = await supabase.from('empreiteiro_contratos').update({ situacao: para })
      .eq('id', c.id).eq('obra_id', obraAtualBanco).select('id')
    if (error) return { data: null, erro: mensagemDoBanco(error) }
    if (!data.length) return falha('Só o Admin mestre e o Gerente mudam contratos de empreiteiros.')
  }
  const depois = await lerEmpreiteiros(id)
  if (depois.erro) return depois
  return ok(montarContratoEmpreiteiro(depois.data.contratos[0], depois.data))
}

// Ficha de medição de um contrato: o contrato, os itens com o já medido de
// cada um e os boletins, do mais recente para o mais antigo.
export async function buscarFichaEmpreiteiro(id) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await lerEmpreiteiros(id)
  if (lido.erro) return lido
  const c = lido.data.contratos[0]
  if (!c) return falha('Contrato não encontrado nesta obra.')
  return ok(montarFicha(c, lido.data))
}

function montarFicha(c, lido) {
  const ctx = contextoDoContrato(c, lido)
  return {
    contrato: montarContratoEmpreiteiro(c, lido),
    itens: ctx.itens.map((i) => ({ ...i, qtd_medida: quantidadeMedidaDoItem(i.id, ctx.linhas) })),
    boletins: ctx.boletins
      .map((b) => ({ ...b, valor: valorDoBoletim(c, b, ctx.linhas, ctx.itens, ctx.boletins) }))
      .sort((a, b) => b.numero - a.numero),
  }
}

// Grava um boletim novo (o banco dá o nº seguinte). `entrada` é a mesma da
// tela (src/lib/empreiteiros.js, errosDoBoletim): quem confere é a regra, aqui também, e o banco de novo.
export async function criarBoletimEmpreiteiro(id, entrada) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await lerEmpreiteiros(id)
  if (lido.erro) return lido
  const c = lido.data.contratos[0]
  if (!c) return falha('Contrato não encontrado nesta obra.')
  const ficha = montarFicha(c, lido.data)
  const motivo = motivoDoBoletim(ficha.contrato, ficha.itens, entrada, hojeIso())
  if (motivo) return falha(motivo)
  const resumo = resumoDoBoletim(ficha.contrato, ficha.itens, entrada)
  const linhas = c.tipo_valor === GLOBAL ? [] : Object.entries(resumo.linhas)
    .filter(([, l]) => l && l.quantidade > 0).map(([itemId, l]) => ({ item_id: itemId, quantidade: l.quantidade }))
  const { error } = await supabase.rpc('lancar_boletim_empreiteiro', {
    p_contrato: c.id, p_data: entrada.data, p_valor: c.tipo_valor === GLOBAL ? resumo.valor : null, p_linhas: linhas,
  })
  if (error) return { data: null, erro: mensagemDoBanco(error) }
  const depois = await lerEmpreiteiros(id)
  if (depois.erro) return depois
  return ok(montarFicha(depois.data.contratos[0], depois.data))
}

// ── Materiais: pedidos (do banco desde a Fase 4) ──────────────
// A RLS decide: quem vê a obra e tem o módulo Materiais. Mover o pedido grava a situação, o
// histórico e o movimento de estoque juntos (gatilho no banco, uma transação só):
//   - chegou "No almoxarifado": ENTRADA do que chegou de fato;
//   - foi "Entregue na frente": SAÍDA do que sobrou do lote (saidaNaEntrega, também no banco).
const ERRO_MATERIAIS = 'Não foi possível carregar os materiais. Confira a internet e tente de novo.'
const CAMPOS_PEDIDO = 'id, obra_id, material_id, quantidade, frente, prioridade, situacao, fornecedor_id, previsao_entrega, ' +
  'qtd_recebida, qtd_bate_nf, estado_ok, avarias, observacao_recebimento, ' +
  'material:materiais(nome, unidade, categoria), historico:pedido_historico(situacao, data, created_at)'
const numeroOuNada = (v) => (v === null || v === undefined ? null : Number(v))

function montarPedido({ material, historico, ...p }, nomeDoFornecedor) {
  return {
    ...p, quantidade: Number(p.quantidade), qtd_recebida: numeroOuNada(p.qtd_recebida),
    material_nome: material?.nome ?? 'Material removido', unidade: material?.unidade ?? '', categoria: material?.categoria ?? null,
    fornecedor_nome: p.fornecedor_id ? nomeDoFornecedor(p.fornecedor_id) : null,
    historico: [...(historico ?? [])]
      .sort((a, b) => a.data.localeCompare(b.data) || a.created_at.localeCompare(b.created_at))
      .map(({ situacao, data }) => ({ situacao, data })),
  }
}

export async function listarPedidos() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const [pedidos, nomes] = await Promise.all([
    todasAsLinhas(() => supabase.from('pedidos').select(CAMPOS_PEDIDO).eq('obra_id', obraAtualBanco).order('id')),
    nomesDosFornecedores(),
  ])
  if (pedidos.error || nomes.error) return { data: null, erro: ERRO_MATERIAIS }
  return ok(pedidos.data.map((p) => montarPedido(p, nomes.data)))
}

async function devolverPedido(gravado, naoExiste) {
  if (gravado.error) return { data: null, erro: mensagemDoBanco(gravado.error, { naoExiste }) }
  if (!gravado.data) return falha('Pedido não encontrado nesta obra.')
  const nomes = await nomesDosFornecedores()
  if (nomes.error) return { data: null, erro: ERRO_MATERIAIS }
  return ok(montarPedido(gravado.data, nomes.data))
}

export async function criarPedido(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const motivo = motivoParaNaoCriar(dados)
  if (motivo) return falha(motivo)
  const gravado = await supabase.from('pedidos').insert({
    obra_id: obraAtualBanco, material_id: dados.material_id, quantidade: lerQuantidade(dados.quantidade),
    frente: dados.frente.trim(), prioridade: dados.prioridade === 'Crítico' ? 'Crítico' : 'Normal',
  }).select(CAMPOS_PEDIDO).single()
  return devolverPedido(gravado, 'Material não está no catálogo.')
}

// Leva o pedido para a próxima coluna. `dados` traz o que a coluna pede
// (fornecedor e previsão; conferência do recebimento; frente de aplicação).
export async function moverPedido(id, para, dados = {}) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await supabase.from('pedidos').select(CAMPOS_PEDIDO).eq('id', id).eq('obra_id', obraAtualBanco).maybeSingle()
  if (lido.error) return { data: null, erro: ERRO_MATERIAIS }
  const motivo = motivoParaNaoMover(lido.data, para, dados)
  if (motivo) return falha(motivo)
  const campos = { situacao: para }
  if (para === 'Comprado') Object.assign(campos, { fornecedor_id: dados.fornecedor_id, previsao_entrega: dados.previsao_entrega })
  if (para === 'No almoxarifado') {
    Object.assign(campos, {
      qtd_recebida: lerQuantidade(dados.qtd_recebida), qtd_bate_nf: dados.qtd_bate_nf, estado_ok: dados.estado_ok,
      avarias: dados.avarias?.trim() || null, observacao_recebimento: dados.observacao?.trim() || null,
    })
  }
  if (para === 'Entregue na frente') campos.frente = dados.frente.trim()
  const gravado = await supabase.from('pedidos').update(campos).eq('id', id).eq('obra_id', obraAtualBanco)
    .select(CAMPOS_PEDIDO).maybeSingle()
  return devolverPedido(gravado, 'Fornecedor não está no cadastro.')
}

// ── Materiais: estoque (do banco desde a Fase 4) ──────────────
// O saldo não é guardado: entradas menos saídas (src/lib/estoque.js). O banco confere o mesmo
// saldo antes de aceitar uma saída, com o insumo travado (duas baixas ao mesmo tempo não furam).
const CAMPOS_MOVIMENTO = 'id, obra_id, insumo_id, tipo, quantidade, data, frente, origem, pedido_id, observacao, created_at'
const comoMovimento = (m) => ({ ...m, quantidade: Number(m.quantidade) })

function montarInsumo({ material, ...i }, movimentos) {
  const saldo = saldoDosMovimentos(movimentos.filter((m) => m.insumo_id === i.id))
  return {
    ...i, saldo_minimo: Number(i.saldo_minimo),
    material_nome: material?.nome ?? 'Material removido', unidade: material?.unidade ?? '', categoria: material?.categoria ?? null,
    saldo, critico: insumoCritico(saldo, i.saldo_minimo),
  }
}

// Insumos (e os movimentos para o saldo) da obra; com `insumoId`, só daquele.
async function lerEstoque(insumoId) {
  const doInsumo = (consulta, campo) => (insumoId ? consulta.eq(campo, insumoId) : consulta)
  const [insumos, movimentos] = await Promise.all([
    todasAsLinhas(() => {
      const consulta = supabase.from('insumos').select('id, obra_id, material_id, saldo_minimo, material:materiais(nome, unidade, categoria)')
        .eq('obra_id', obraAtualBanco)
      return doInsumo(consulta, 'id').order('id')
    }),
    todasAsLinhas(() => doInsumo(supabase.from('movimentos').select(CAMPOS_MOVIMENTO).eq('obra_id', obraAtualBanco), 'insumo_id').order('id')),
  ])
  if (insumos.error || movimentos.error) return { data: null, erro: ERRO_MATERIAIS }
  return { data: { insumos: insumos.data, movimentos: movimentos.data.map(comoMovimento) }, erro: null }
}

export async function listarInsumos() {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await lerEstoque()
  if (lido.erro) return lido
  return ok(lido.data.insumos.map((i) => montarInsumo(i, lido.data.movimentos))
    .sort((a, b) => a.material_nome.localeCompare(b.material_nome)))
}

// Histórico de um insumo: do mais recente para o mais antigo (no mesmo dia, o lançado por último primeiro).
export async function listarMovimentos(insumoId) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lido = await lerEstoque(insumoId)
  if (lido.erro) return lido
  if (!lido.data.insumos.length) return falha('Insumo não encontrado nesta obra.')
  return ok(lido.data.movimentos.sort((a, b) => b.data.localeCompare(a.data) || b.created_at.localeCompare(a.created_at)))
}

// Baixa manual: saída do almoxarifado sem pedido. O saldo nunca fica negativo (o banco confere de novo).
export async function darBaixa(dados) {
  if (!obraAtualBanco) return falha(SEM_OBRA)
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  let saldo = 0
  if (dados.insumo_id) {
    const lido = await lerEstoque(dados.insumo_id)
    if (lido.erro) return lido
    if (!lido.data.insumos.length) return falha('Insumo não encontrado nesta obra.')
    saldo = saldoDosMovimentos(lido.data.movimentos)
  }
  const motivo = motivoParaNaoBaixar(dados, saldo, hojeIso())
  if (motivo) return falha(motivo)
  const { error } = await supabase.from('movimentos').insert({
    obra_id: obraAtualBanco, insumo_id: dados.insumo_id, tipo: 'Saída', quantidade: lerQuantidade(dados.quantidade),
    data: dados.data, frente: dados.frente.trim(), origem: 'Manual', observacao: dados.observacao?.trim() || null,
  })
  if (error) return { data: null, erro: mensagemDoBanco(error) }
  const depois = await lerEstoque(dados.insumo_id)
  if (depois.erro) return depois
  return ok(montarInsumo(depois.data.insumos[0], depois.data.movimentos))
}

// ── Painel do dia (uma obra) ──────────────────────────────────
export async function resumoDoPainel(semanaInicio) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const hoje = hojeIso()
  let diario = null
  if (supabase && obraAtualBanco) {
    const lido = await supabase.from('diarios').select(CAMPOS_DIARIO).eq('obra_id', obraAtualBanco).eq('data', hoje).maybeSingle()
    if (lido.error) return { data: null, erro: ERRO_DIARIO }
    diario = lido.data
  }
  const lidos = await listarEquipamentos()
  if (lidos.erro) return lidos
  const equipamentos = lidos.data
  const lidasAtividades = await lerAtividades(semanaInicio)
  if (lidasAtividades.erro) return lidasAtividades
  const atividades = lidasAtividades.data
  const lidaConciliacao = await resumoDaConciliacao()
  if (lidaConciliacao.erro) return lidaConciliacao
  const conciliacao = lidaConciliacao.data
  const obra = banco.obras.find((o) => o.id === obraAtualId)
  return ok({
    diario,
    efetivo: diario ? diario.efetivo_proprio + diario.efetivo_terceiros : null,
    equipamentosEmUso: equipamentos.filter((e) => e.situacao === 'Em uso').length,
    equipamentosNaObra: equipamentos.length,
    alertasLocacao: equipamentos.filter((e) => e.alerta),
    semanaFeitas: atividades.filter((a) => a.situacao === 'Concluída').length,
    semanaTotal: atividades.length,
    naoFeitas: atividades.filter((a) => a.situacao === 'Não feita'),
    avanco: obra.percentual_avanco,
    conciliacao,
  })
}

// ── Relatórios (BI): só o gestor ──────────────────────────────
// Uma busca só com as listas da obra escolhida que os painéis usam. As contas
// ficam em src/lib/bi.js. Tem valor em reais (contratos de empreiteiros):
// a RLS dessas tabelas devolve lista vazia para quem não tem Empreiteiros nem Relatórios.
export async function dadosDoBi() {
  if (!obraAtualId) return falha(SEM_OBRA)
  const obra = banco.obras.find((o) => o.id === obraAtualId)
  const [eap, calendario, atividades, contratos] = await Promise.all([listarEap(), buscarCalendario(), lerAtividades(), listarContratosEmpreiteiro()])
  const comErro = [eap, calendario, atividades, contratos].find((r) => r.erro)
  if (comErro) return comErro
  return ok({
    obra,
    eap: eap.data,
    calendario: calendario.data,
    atividades: atividades.data,
    contratos: contratos.data,
  })
}

// ── Qualidade: pendências da vistoria rápida (Fase 5) ─────────
// Gestor e engenheiro de campo. A empresa que corrige vem do cadastro de
// fornecedores, mas o campo só recebe o NOME (nunca documento nem telefone):
// no Supabase, uma view só com id e nome, porque o campo não lê `fornecedores`.
function montarPendencia(p) {
  return {
    ...p,
    empresa_nome: banco.fornecedores.find((f) => f.id === p.empresa_id)?.nome ?? null,
    vistoriado_por: banco.profiles.find((x) => x.id === p.vistoriado_por_id)?.nome ?? null,
  }
}

export function listarPendencias() {
  if (!obraAtualId) return falha(SEM_OBRA)
  return ok(daObra(banco.pendencias).map(montarPendencia))
}

export const listarEmpresasParaPendencia = () => ok(
  [...banco.fornecedores].map(({ id, nome }) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome)),
)

export function criarPendencia(dados, autorId) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const motivo = motivoParaNaoSalvarPendencia(dados)
  if (motivo) return falha(motivo)
  if (dados.empresa_id && !banco.fornecedores.some((f) => f.id === dados.empresa_id)) return falha('Empresa não está no cadastro.')
  const p = {
    id: novoId('pq'), obra_id: obraAtualId, numero: proximoNumero(daObra(banco.pendencias)),
    descricao: dados.descricao.trim(), local: dados.local.trim(), pavimento: dados.pavimento?.trim() || null,
    empresa_id: dados.empresa_id || null, prazo: dados.prazo, responsavel: dados.responsavel.trim(),
    data_vistoria: dados.data_vistoria, vistoriado_por_id: autorId ?? null, situacao: PENDENCIA_ABERTA,
    foto_url: dados.foto_url || null, foto_evidencia_url: null, data_resolucao: null,
    observacoes: anexarObservacao('', dados.observacao, new Date()),
  }
  banco.pendencias.push(p)
  return ok(montarPendencia(p))
}

// Pendente → Em andamento → Resolvido. Resolver guarda a foto da correção e a data.
export function moverPendencia(id, para, dados = {}) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const p = daObra(banco.pendencias).find((x) => x.id === id)
  const motivo = motivoParaNaoMoverPendencia(p, para, dados)
  if (motivo) return falha(motivo)
  p.situacao = para
  if (para === PENDENCIA_RESOLVIDA) Object.assign(p, { foto_evidencia_url: dados.foto_evidencia_url, data_resolucao: hojeIso() })
  return ok(montarPendencia(p))
}

// Nota nova entra em cima do histórico, com data e hora.
export function anotarPendencia(id, texto) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const p = daObra(banco.pendencias).find((x) => x.id === id)
  if (!p) return falha('Pendência não encontrada nesta obra.')
  if (!texto?.trim()) return falha('Escreva a observação.')
  p.observacoes = anexarObservacao(p.observacoes, texto, new Date())
  return ok(montarPendencia(p))
}

// Só o gestor (a tela esconde o botão; no Supabase, a RLS recusa).
export function excluirPendencia(id) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const i = banco.pendencias.findIndex((x) => x.id === id && x.obra_id === obraAtualId)
  if (i < 0) return falha('Pendência não encontrada nesta obra.')
  banco.pendencias.splice(i, 1)
  return ok(true)
}

// ── Qualidade: FVS (Fase 5) ───────────────────────────────────
// Modelos: cadastro compartilhado (sem obra_id); só o gestor cria e edita.
// Vistorias e não conformidades: lançamento, com obra_id.
const nomeDe = (id) => banco.profiles.find((x) => x.id === id)?.nome ?? null

export const listarModelosFvs = () => ok([...banco.modelosFvs].sort((a, b) => a.codigo.localeCompare(b.codigo)))

// Sem `id`: cria com o próximo código. Com `id`: edita e sobe a versão.
// Item novo (sem id ou com id provisório da tela) ganha id definitivo aqui.
export function salvarModeloFvs(dados) {
  const motivo = motivoParaNaoSalvarModelo(dados)
  if (motivo) return falha(motivo)
  const grupos = limparGrupos(dados.grupos).map((g) => ({
    ...g, itens: g.itens.map((i) => ({ id: i.id && !i.id.startsWith('novo-') ? i.id : novoId('fi'), titulo: i.titulo })),
  }))
  if (dados.id) {
    const m = banco.modelosFvs.find((x) => x.id === dados.id)
    if (!m) return falha('Modelo não encontrado.')
    if (!modeloMudou(m, { ...dados, grupos })) return ok(m)
    Object.assign(m, { nome: dados.nome.trim(), categoria: dados.categoria, grupos, versao: m.versao + 1 })
    return ok(m)
  }
  const m = { id: novoId('fvs'), codigo: proximoCodigoDeModelo(banco.modelosFvs), nome: dados.nome.trim(), categoria: dados.categoria, versao: 1, grupos }
  banco.modelosFvs.push(m)
  return ok(m)
}

const montarVistoria = (v) => ({ ...v, inspetor: nomeDe(v.inspetor_id) })

export function listarVistoriasFvs() {
  if (!obraAtualId) return falha(SEM_OBRA)
  return ok(daObra(banco.vistoriasFvs).map(montarVistoria).sort((a, b) => b.data.localeCompare(a.data)))
}

export function criarVistoriaFvs(dados, autorId) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const motivo = Object.values(errosDaNovaVistoria(dados))[0]
  if (motivo) return falha(motivo)
  const m = banco.modelosFvs.find((x) => x.id === dados.modelo_id)
  if (!m) return falha('Modelo de FVS não encontrado.')
  const v = {
    id: novoId('vf'), obra_id: obraAtualId, modelo_id: m.id, modelo_codigo: m.codigo, modelo_nome: m.nome, modelo_versao: m.versao,
    ambiente: dados.ambiente.trim(), data: dados.data, inspetor_id: autorId ?? null, situacao: VISTORIA_EM_ANDAMENTO, data_conclusao: null,
    grupos: structuredClone(m.grupos), respostas: {},
  }
  banco.vistoriasFvs.push(v)
  return ok(montarVistoria(v))
}

const vistoriaDaObra = (id) => daObra(banco.vistoriasFvs).find((x) => x.id === id)
const ncsDaVistoria = (id) => daObra(banco.naoConformidades).filter((n) => n.vistoria_id === id)

// OK ou N.A. NC entra só por registrarNaoConformidade (com a descrição).
export function responderItemFvs(vistoriaId, itemId, resposta) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const v = vistoriaDaObra(vistoriaId)
  const motivo = motivoParaNaoResponder(v, itemId, resposta, ncsDaVistoria(vistoriaId))
  if (motivo) return falha(motivo)
  v.respostas = { ...v.respostas, [itemId]: resposta }
  return ok(montarVistoria(v))
}

// Marca o item como NC e abre a não conformidade, juntos (no Supabase, uma função só).
export function registrarNaoConformidade(vistoriaId, itemId, dados, autorId) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const v = vistoriaDaObra(vistoriaId)
  if (!v) return falha('Vistoria não encontrada nesta obra.')
  if (v.situacao === VISTORIA_CONCLUIDA) return falha('Vistoria concluída: não muda mais.')
  const item = numerarItens(v.grupos).find((i) => i.id === itemId)
  if (!item) return falha('Item não pertence a esta vistoria.')
  if (ncsDaVistoria(vistoriaId).some((n) => n.item_id === itemId)) return falha('Este item já tem uma não conformidade.')
  const motivo = motivoParaNaoAbrirNC(dados)
  if (motivo) return falha(motivo)
  const agora = momentoLocal(new Date())
  const nc = {
    id: novoId('nc'), obra_id: obraAtualId, codigo: proximoCodigoDeNC(daObra(banco.naoConformidades)),
    vistoria_id: v.id, item_id: itemId, titulo: item.titulo, descricao: dados.descricao.trim(),
    solucao: dados.solucao?.trim() || null, severidade: dados.severidade, responsavel: dados.responsavel.trim(),
    fotos: dados.fotos ?? [], situacao: NC_ABERTA, data_abertura: agora.slice(0, 10), data_fechamento: null,
    timeline: [{ situacao: NC_ABERTA, texto: `Aberta na vistoria ${v.modelo_codigo}`, por: nomeDe(autorId), quando: agora }],
  }
  banco.naoConformidades.push(nc)
  v.respostas = { ...v.respostas, [itemId]: 'NC' }
  return ok({ vistoria: montarVistoria(v), nc: montarNC(nc) })
}

export function finalizarVistoriaFvs(id) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const v = vistoriaDaObra(id)
  const motivo = motivoParaNaoFinalizar(v)
  if (motivo) return falha(motivo)
  Object.assign(v, { situacao: VISTORIA_CONCLUIDA, data_conclusao: hojeIso() })
  return ok(montarVistoria(v))
}

function montarNC(n) {
  const v = banco.vistoriasFvs.find((x) => x.id === n.vistoria_id)
  return { ...n, ambiente: v?.ambiente ?? null, modelo_codigo: v?.modelo_codigo ?? null, modelo_nome: v?.modelo_nome ?? null }
}

export function listarNaoConformidades() {
  if (!obraAtualId) return falha(SEM_OBRA)
  return ok(daObra(banco.naoConformidades).map(montarNC))
}

// Aberta → Encaminhada → Corrigida → Fechada (ou Reprovar: volta para Encaminhada).
export function moverNaoConformidade(id, para, dados = {}, autorId) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const n = daObra(banco.naoConformidades).find((x) => x.id === id)
  const motivo = motivoParaNaoMoverNC(n, para, dados)
  if (motivo) return falha(motivo)
  const agora = momentoLocal(new Date())
  n.timeline = [...n.timeline, { situacao: para, texto: textoDaTimeline(n, para, dados), por: nomeDe(autorId), quando: agora }]
  n.situacao = para
  n.data_fechamento = para === NC_FECHADA ? agora.slice(0, 10) : null
  return ok(montarNC(n))
}

// ── Qualidade: Gemba Walk (Fase 5) ────────────────────────────
// Observações de desperdício, com obra_id. Gestor e engenheiro de campo.
const montarObservacao = (o) => ({ ...o, observado_por: nomeDe(o.autor_id) })

export function listarObservacoesGemba() {
  if (!obraAtualId) return falha(SEM_OBRA)
  return ok(daObra(banco.observacoesGemba).map(montarObservacao))
}

export function criarObservacaoGemba(dados, autorId) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const motivo = motivoParaNaoSalvarObservacao(dados)
  if (motivo) return falha(motivo)
  const o = {
    id: novoId('gw'), obra_id: obraAtualId, data: dados.data, local: dados.local.trim(), descricao: dados.descricao.trim(),
    causa_raiz: dados.causa_raiz?.trim() || null, acao: dados.acao?.trim() || null,
    desperdicios: [...new Set(dados.desperdicios)], responsavel: dados.responsavel.trim(), prazo: dados.prazo || null,
    situacao: GEMBA_PENDENTE, autor_id: autorId ?? null, foto_url: dados.foto_url || null, data_resolucao: null,
  }
  banco.observacoesGemba.push(o)
  return ok(montarObservacao(o))
}

// Vai e volta entre as colunas. Resolvido guarda a data; sair de Resolvido apaga.
export function moverObservacaoGemba(id, para) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const o = daObra(banco.observacoesGemba).find((x) => x.id === id)
  const motivo = motivoParaNaoMoverObservacao(o, para)
  if (motivo) return falha(motivo)
  o.situacao = para
  o.data_resolucao = para === GEMBA_RESOLVIDO ? hojeIso() : null
  return ok(montarObservacao(o))
}

// Só o gestor (a tela esconde o botão; no Supabase, a RLS recusa).
export function excluirObservacaoGemba(id) {
  if (!obraAtualId) return falha(SEM_OBRA)
  const i = banco.observacoesGemba.findIndex((x) => x.id === id && x.obra_id === obraAtualId)
  if (i < 0) return falha('Observação não encontrada nesta obra.')
  banco.observacoesGemba.splice(i, 1)
  return ok(true)
}

// ── Cadastros compartilhados ──────────────────────────────────
export const listarFornecedores = () => ok([...banco.fornecedores].sort((a, b) => a.nome.localeCompare(b.nome)))
// Catálogo de materiais (compartilhado entre as obras; do banco).
export async function listarCatalogoDeMateriais() {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const lidos = await todasAsLinhas(() => supabase.from('materiais').select('id, nome, unidade, categoria').order('nome').order('id'))
  if (lidos.error) return { data: null, erro: ERRO_MATERIAIS }
  return ok(lidos.data.sort((a, b) => a.nome.localeCompare(b.nome)))
}

// Fornecedores para escolher (pedido de material, contrato de empreiteiro): só id e nome, do banco (a ficha completa é do módulo Fornecedores).
export async function listarNomesDosFornecedores() {
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const { data, error } = await supabase.rpc('nomes_dos_fornecedores')
  if (error) return { data: null, erro: 'Não foi possível carregar os fornecedores. Confira a internet e tente de novo.' }
  return ok([...data].sort((a, b) => a.nome.localeCompare(b.nome)))
}

// ── Comparativo: a ÚNICA consulta que junta obras ──────────────
// Uma consulta agregada, uma linha por obra (no Supabase vira uma view/rpc,
// nunca um laço chamando o banco obra por obra). Só o gestor.
export async function comparativoDasObras() {
  const hoje = hojeIso()
  // Diário de hoje de todas as obras que a pessoa vê: uma consulta só (a RLS filtra).
  if (!supabase) return { data: null, erro: SEM_SERVIDOR }
  const doDia = await supabase.from('diarios').select('obra_id, efetivo_proprio, efetivo_terceiros').eq('data', hoje)
  if (doDia.error) return { data: null, erro: ERRO_DIARIO }
  // Equipamentos ainda na obra, de todas as obras que a pessoa vê: outra consulta só.
  const emObra = await todasAsLinhas(() => supabase.from('equipamentos')
    .select('id, obra_id, origem, situacao, devolver_ate').not('obra_id', 'is', null).neq('situacao', 'Devolvido').order('id'))
  if (emObra.error) return { data: null, erro: ERRO_EQUIPAMENTOS }
  // Dinheiro de todas as obras que a pessoa vê (a RLS filtra): uma consulta por tabela, nunca por obra.
  const todas = (tabela, campos) => todasAsLinhas(() => supabase.from(tabela).select(campos).order('id'))
  const [pagsT, notasT, vincsT, contratos] = await Promise.all([
    todas('pagamentos', 'id, obra_id, fornecedor_id, valor, dispensa_motivo'), todas('notas_fiscais', 'id, obra_id, fornecedor_id, valor'),
    todas('pagamento_notas', 'obra_id, pagamento_id, nota_id, valor'), todas('obras_contratos', 'id, obra_id, valor_contrato'),
  ])
  if (pagsT.error || notasT.error || vincsT.error || contratos.error) return { data: null, erro: ERRO_DINHEIRO }
  const semNome = () => null
  // Só as obras que a pessoa vê: a ponte guarda as que o banco devolveu (RLS) e têm par no exemplo.
  const liberadas = new Set(ponte.values())
  return ok(banco.obras.filter((o) => liberadas.has(o.id)).map((o) => {
    const doObra = (lista) => lista.filter((x) => x.obra_id === idNoBanco(o.id))
    const diario = doDia.data.find((d) => d.obra_id === idNoBanco(o.id))
    const vincs = doObra(vincsT.data)
    const pags = doObra(pagsT.data).map((p) => montarPagamento(p, vincs, semNome)).filter(pagamentoPendente)
    const notas = doObra(notasT.data).map((n) => montarNota(n, vincs, semNome)).filter(notaPendente)
    const equip = emObra.data.filter((e) => e.obra_id === idNoBanco(o.id))
    return {
      id: idNoBanco(o.id), codigo: o.codigo, nome: o.nome, tipo: o.tipo, situacao: o.situacao,
      avanco: o.percentual_avanco,
      valor_contrato: Number(doObra(contratos.data)[0]?.valor_contrato ?? 0),
      diario_hoje: Boolean(diario),
      efetivo_hoje: diario ? diario.efetivo_proprio + diario.efetivo_terceiros : null,
      pagamentos_sem_nota: pags.length, notas_sem_pagamento: notas.length,
      alertas_locacao: equip.filter((e) => alertaDeDevolucao(e, hoje)).length,
    }
  }))
}
