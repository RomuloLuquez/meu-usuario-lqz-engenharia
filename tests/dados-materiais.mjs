// Pedidos de material pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
// Confere o que a tela não consegue garantir sozinha: obra certa e cadastro certo.
import { definirObraAtual, listarPedidos, criarPedido, moverPedido } from '../src/lib/dados.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

definirObraAtual(null)
conferir('sem obra escolhida: recusa', (await listarPedidos()).erro, 'Nenhuma obra escolhida.')

definirObraAtual('o-emlr')
const daEscola = (await listarPedidos()).data
conferir('escola vê só os pedidos dela', daEscola.every((p) => p.obra_id === 'o-emlr') && daEscola.length === 2, true)
conferir('pedido de outra obra não se move daqui', (await moverPedido('pd1', 'Em cotação')).erro, 'Pedido não encontrado nesta obra.')

definirObraAtual('o-apto302')
const novo = (await criarPedido({ material_id: 'mat-areia', quantidade: '2,5', frente: ' Varanda ', prioridade: 'Crítico' })).data
conferir('novo pedido nasce em Solicitar, na obra escolhida', [novo.situacao, novo.obra_id, novo.quantidade, novo.frente], ['Solicitar', 'o-apto302', 2.5, 'Varanda'])
conferir('material fora do catálogo: recusa', (await criarPedido({ material_id: 'mat-ouro', quantidade: '1', frente: 'Sala' })).erro, 'Material não está no catálogo.')

await moverPedido(novo.id, 'Em cotação')
conferir('fornecedor fora do cadastro: recusa',
  (await moverPedido(novo.id, 'Comprado', { fornecedor_id: 'f-inventado', previsao_entrega: '2026-12-10' })).erro,
  'Fornecedor não está no cadastro.')
const comprado = (await moverPedido(novo.id, 'Comprado', { fornecedor_id: 'f-pedra', previsao_entrega: '2026-12-10' })).data
conferir('com fornecedor do cadastro: vira Comprado', [comprado.situacao, comprado.fornecedor_nome], ['Comprado', 'Depósito Pedra Branca'])
conferir('cada mudança grava no histórico', comprado.historico.map((h) => h.situacao), ['Solicitar', 'Em cotação', 'Comprado'])

console.log(`${ok}/${tot} — dados-materiais`)
process.exit(ok === tot ? 0 : 1)
