// Pedidos de material pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
// Confere o que a tela não consegue garantir sozinha: obra certa e cadastro certo.
import {
  definirObraAtual, listarPedidos, criarPedido, moverPedido, listarInsumos, listarMovimentos, darBaixa,
} from '../src/lib/dados.js'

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
conferir('escola vê só os pedidos dela', daEscola.every((p) => p.obra_id === 'o-emlr') && daEscola.length === 3, true)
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

// Estoque: entrada automática, saída automática e baixa manual
const saldoDe = async (materialId) => (await listarInsumos()).data.find((i) => i.material_id === materialId)?.saldo
conferir('areia ainda não tem insumo no apartamento', await saldoDe('mat-areia'), undefined)
const recebido = (await moverPedido(novo.id, 'No almoxarifado', {
  qtd_recebida: '2', qtd_bate_nf: false, estado_ok: true, avarias: 'Faltou meio metro', observacao: ' Pilha ao lado do portão ',
})).data
conferir('recebimento guarda quantidade e observação', [recebido.qtd_recebida, recebido.observacao_recebimento], [2, 'Pilha ao lado do portão'])
conferir('chegou no almoxarifado: cria o insumo e dá entrada do que chegou', await saldoDe('mat-areia'), 2)

const insumoAreia = (await listarInsumos()).data.find((i) => i.material_id === 'mat-areia')
const baixaDemais = await darBaixa({ insumo_id: insumoAreia.id, quantidade: '3', frente: 'Varanda', data: '2026-12-07' })
conferir('baixa maior que o saldo: recusa', baixaDemais.erro, 'O estoque tem 2; não dá para tirar 3.')
conferir('recusa não mexe no saldo', await saldoDe('mat-areia'), 2)
await darBaixa({ insumo_id: insumoAreia.id, quantidade: '1,5', frente: 'Varanda', data: '2026-12-07' })
conferir('baixa manual tira do saldo', await saldoDe('mat-areia'), 0.5)

const entregueParcial = (await moverPedido(novo.id, 'Entregue na frente', { frente: 'Varanda' })).data
conferir('entregar depois de baixa manual: vai para a frente', entregueParcial.situacao, 'Entregue na frente')
conferir('sai só o que sobrou do lote (0,5), saldo zera sem ficar negativo', await saldoDe('mat-areia'), 0)

// Gesso de exemplo (pd7): 30 entraram, 12 saíram à mão, sobram 18
conferir('gesso de exemplo tem 18', await saldoDe('mat-gesso'), 18)
conferir('histórico do insumo: mais recente primeiro',
  (await listarMovimentos((await listarInsumos()).data.find((i) => i.material_id === 'mat-gesso').id)).data.map((m) => m.tipo),
  ['Saída', 'Entrada'])

// Escola: só os insumos dela; a areia tem 3,5 (6 entraram, 2,5 saíram à mão)
definirObraAtual('o-emlr')
conferir('insumo de outra obra não aparece aqui', (await listarInsumos()).data.map((i) => i.material_id), ['mat-areia'])
conferir('baixa em insumo de outra obra: recusa', (await darBaixa({ insumo_id: insumoAreia.id, quantidade: '1', frente: 'x', data: '2026-12-07' })).erro,
  'Insumo não encontrado nesta obra.')
await moverPedido('pd12', 'Entregue na frente', { frente: 'Muro do pátio' })
conferir('escola: entregar a areia tira os 3,5 que sobraram, não os 6', (await listarInsumos()).data[0].saldo, 0)

console.log(`${ok}/${tot} — dados-materiais`)
process.exit(ok === tot ? 0 : 1)
