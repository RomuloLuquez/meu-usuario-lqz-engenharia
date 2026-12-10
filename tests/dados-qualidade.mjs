// Pendências da Qualidade pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
// Confere o que a tela não consegue garantir sozinha: obra certa, número certo, fluxo certo.
import {
  definirObraAtual, listarPendencias, criarPendencia, moverPendencia, anotarPendencia, excluirPendencia,
  listarEmpresasParaPendencia,
} from '../src/lib/dados.js'
import { hojeIso, somarDias } from '../src/lib/formato.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const HOJE = hojeIso()

definirObraAtual(null)
conferir('sem obra escolhida: recusa', (await listarPendencias()).erro, 'Nenhuma obra escolhida.')

definirObraAtual('o-emlr')
const escola = (await listarPendencias()).data
conferir('escola vê só as dela', escola.length === 6 && escola.every((p) => p.obra_id === 'o-emlr'), true)
conferir('vem com o nome da empresa e de quem vistoriou', [escola[0].empresa_nome, escola[0].vistoriado_por], ['Hidráulica Gota', 'Ricardo Alves'])
conferir('pendência do apartamento não se move daqui', (await moverPendencia('pq7', 'Em andamento')).erro, 'Pendência não encontrada nesta obra.')
conferir('nem recebe nota daqui', (await anotarPendencia('pq7', 'oi')).erro, 'Pendência não encontrada nesta obra.')
conferir('nem se exclui daqui', (await excluirPendencia('pq7')).erro, 'Pendência não encontrada nesta obra.')

const empresas = (await listarEmpresasParaPendencia()).data
conferir('empresas: só id e nome (nada de documento ou telefone)', Object.keys(empresas[0]), ['id', 'nome'])

definirObraAtual('o-apto302')
const base = { descricao: ' Fissura no reboco ', local: 'Sala', pavimento: '', empresa_id: 'f-gesso', responsavel: 'Josué Pereira', prazo: somarDias(HOJE, 5), data_vistoria: HOJE, observacao: 'Vista na ronda' }
const nova = (await criarPendencia(base, 'u-josue')).data
conferir('numeração é por obra (apto tinha #1)', nova.numero, 2)
conferir('nasce Pendente, na obra escolhida, com texto limpo', [nova.situacao, nova.obra_id, nova.descricao, nova.pavimento], ['Pendente', 'o-apto302', 'Fissura no reboco', null])
conferir('observação inicial ganha carimbo', /^\[\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}\] Vista na ronda$/.test(nova.observacoes), true)
conferir('empresa fora do cadastro: recusa', (await criarPendencia({ ...base, empresa_id: 'f-inventada' }, 'u-josue')).erro, 'Empresa não está no cadastro.')
conferir('sem descrição: recusa', (await criarPendencia({ ...base, descricao: '' }, 'u-josue')).erro, 'Descreva o problema.')

conferir('não pula para Resolvido', (await moverPendencia(nova.id, 'Resolvido', { foto_evidencia_url: 'x' })).erro, 'Daqui o próximo passo é "Em andamento".')
await moverPendencia(nova.id, 'Em andamento')
conferir('resolver sem foto: recusa', (await moverPendencia(nova.id, 'Resolvido', {})).erro, 'Tire a foto da correção para resolver.')
const resolvida = (await moverPendencia(nova.id, 'Resolvido', { foto_evidencia_url: 'blob:evidencia' })).data
conferir('resolvida guarda evidência e data', [resolvida.situacao, resolvida.foto_evidencia_url, resolvida.data_resolucao], ['Resolvido', 'blob:evidencia', HOJE])

const anotada = (await anotarPendencia(nova.id, 'Cliente conferiu')).data
conferir('nota nova fica em cima', anotada.observacoes.split('\n').map((l) => l.replace(/^\[[^\]]+\] /, '')), ['Cliente conferiu', 'Vista na ronda'])
conferir('nota vazia: recusa', (await anotarPendencia(nova.id, '  ')).erro, 'Escreva a observação.')

await excluirPendencia(nova.id)
const depois = (await criarPendencia(base, 'u-josue')).data
conferir('depois de excluir o último, segue do maior que existe', depois.numero, 2)
definirObraAtual('o-emlr')
conferir('a escola continua com as seis dela', (await listarPendencias()).data.length, 6)

console.log(`${ok}/${tot} — dados da qualidade`)
process.exit(ok === tot ? 0 : 1)
