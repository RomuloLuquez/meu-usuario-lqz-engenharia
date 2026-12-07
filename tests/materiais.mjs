// Regras do quadro de pedidos de material (src/lib/materiais.js). Node puro.
import {
  proximaSituacao, diasNaColuna, prazoAteAlmoxarifado, pedidoAtrasado, chegaEstaSemana,
  recebimentoComProblema, contadoresDosPedidos, lerQuantidade, motivoParaNaoCriar, motivoParaNaoMover,
  errosDoNovoPedido, quantidadeComUnidade, SITUACAO_FINAL, pedeDadosAoMover, entrouEm, quantidadeNoAlmoxarifado,
} from '../src/lib/materiais.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const hoje = '2026-12-07' // segunda-feira

// Colunas
conferir('Solicitar vai para Em cotação', proximaSituacao('Solicitar'), 'Em cotação')
conferir('No almoxarifado vai para Entregue na frente', proximaSituacao('No almoxarifado'), 'Entregue na frente')
conferir('Entregue na frente é o fim', proximaSituacao('Entregue na frente'), null)
conferir('situação desconhecida não anda', proximaSituacao('Parada'), null)
conferir('a última coluna é Entregue na frente', SITUACAO_FINAL, 'Entregue na frente')
conferir('quais colunas pedem dados ao entrar',
  ['Em cotação', 'Comprado', 'No almoxarifado', 'Entregue na frente'].map(pedeDadosAoMover), [false, true, true, true])
conferir('entrou em: a última vez que entrou', entrouEm([
  { situacao: 'Comprado', data: '2026-12-01' }, { situacao: 'Comprado', data: '2026-12-04' }], 'Comprado'), '2026-12-04')
conferir('nunca entrou: null', entrouEm([], 'Comprado'), null)

// Dias na coluna e prazo
const hist = [
  { situacao: 'Solicitar', data: '2026-11-20' },
  { situacao: 'Em cotação', data: '2026-11-22' },
  { situacao: 'Comprado', data: '2026-11-25' },
  { situacao: 'No almoxarifado', data: '2026-11-30' },
]
conferir('há 7 dias no almoxarifado', diasNaColuna({ situacao: 'No almoxarifado' }, hist, hoje), 7)
conferir('entrou hoje: 0 dias', diasNaColuna({ situacao: 'Solicitar' }, [{ situacao: 'Solicitar', data: hoje }], hoje), 0)
conferir('sem histórico da coluna: null', diasNaColuna({ situacao: 'Comprado' }, [], hoje), null)
conferir('prazo de Solicitar até almoxarifado: 10 dias', prazoAteAlmoxarifado(hist), 10)
conferir('ainda não chegou: sem prazo', prazoAteAlmoxarifado(hist.slice(0, 3)), null)

// Atrasado e chegando esta semana
const comprado = (previsao_entrega) => ({ situacao: 'Comprado', previsao_entrega })
conferir('previsão de ontem, ainda comprado: atrasado', pedidoAtrasado(comprado('2026-12-06'), hoje), true)
conferir('previsão de hoje: não está atrasado', pedidoAtrasado(comprado(hoje), hoje), false)
conferir('já no almoxarifado: não está atrasado', pedidoAtrasado({ situacao: 'No almoxarifado', previsao_entrega: '2026-12-01' }, hoje), false)
conferir('comprado sem previsão: não está atrasado', pedidoAtrasado(comprado(null), hoje), false)
conferir('previsão no domingo: chega esta semana', chegaEstaSemana(comprado('2026-12-13'), hoje), true)
conferir('previsão na segunda seguinte: não', chegaEstaSemana(comprado('2026-12-14'), hoje), false)
conferir('atrasado não conta como chegando', chegaEstaSemana(comprado('2026-12-06'), hoje), false)

// Recebimento
conferir('tudo sim: sem alerta', recebimentoComProblema({ qtd_bate_nf: true, estado_ok: true }), false)
conferir('quantidade não bate: alerta', recebimentoComProblema({ qtd_bate_nf: false, estado_ok: true }), true)
conferir('avariado: alerta', recebimentoComProblema({ qtd_bate_nf: true, estado_ok: false }), true)
conferir('ainda sem conferência: sem alerta', recebimentoComProblema({ qtd_bate_nf: null, estado_ok: null }), false)

// Contadores
conferir('contadores', contadoresDosPedidos([
  { situacao: 'Em cotação' }, { situacao: 'Em cotação' }, comprado('2026-12-09'), comprado('2026-12-01'), { situacao: 'Solicitar' },
], hoje), { emCotacao: 2, chegandoEstaSemana: 1, atrasados: 1 })

// Quantidade e novo pedido
conferir('aceita vírgula', lerQuantidade('2,5'), 2.5)
conferir('zero não vale', lerQuantidade('0'), null)
conferir('negativo não vale', lerQuantidade('-3'), null)
conferir('texto não vale', lerQuantidade('muito'), null)
conferir('vazio não vale', lerQuantidade(''), null)
conferir('pedido completo pode', motivoParaNaoCriar({ material_id: 'm', quantidade: '50', frente: 'Banheiro' }), null)
conferir('sem material', motivoParaNaoCriar({ material_id: '', quantidade: '50', frente: 'Banheiro' }), 'Escolha o material.')
conferir('sem frente', motivoParaNaoCriar({ material_id: 'm', quantidade: '50', frente: '  ' }), 'Diga a frente de serviço.')

conferir('erros campo a campo', Object.keys(errosDoNovoPedido({ material_id: '', quantidade: 'x', frente: '' })), ['material_id', 'quantidade', 'frente'])

// Quantidade com unidade
conferir('plural de saco', quantidadeComUnidade(20, 'saco'), '20 sacos')
conferir('um saco, sem plural', quantidadeComUnidade(1, 'saco'), '1 saco')
conferir('m² não vai ao plural', quantidadeComUnidade(42, 'm²'), '42 m²')
conferir('kg não vai ao plural', quantidadeComUnidade(8, 'kg'), '8 kg')
conferir('decimal com vírgula', quantidadeComUnidade(2.5, 'm³'), '2,5 m³')

// Mover
const ped = (situacao) => ({ situacao })
conferir('pular coluna não pode', motivoParaNaoMover(ped('Solicitar'), 'Comprado', { fornecedor_id: 'f', previsao_entrega: hoje }) !== null, true)
conferir('voltar coluna não pode', motivoParaNaoMover(ped('Comprado'), 'Em cotação') !== null, true)
conferir('para cotação não pede nada', motivoParaNaoMover(ped('Solicitar'), 'Em cotação'), null)
conferir('comprado sem fornecedor', motivoParaNaoMover(ped('Em cotação'), 'Comprado', { previsao_entrega: hoje }), 'Escolha o fornecedor.')
conferir('comprado sem previsão', motivoParaNaoMover(ped('Em cotação'), 'Comprado', { fornecedor_id: 'f' }), 'Diga a previsão de entrega.')
conferir('almoxarifado sem quantidade recebida', motivoParaNaoMover(ped('Comprado'), 'No almoxarifado', { qtd_bate_nf: true, estado_ok: true }), 'Diga a quantidade recebida (um número maior que zero).')
conferir('almoxarifado com recebida zero', motivoParaNaoMover(ped('Comprado'), 'No almoxarifado', { qtd_recebida: '0', qtd_bate_nf: true, estado_ok: true }), 'Diga a quantidade recebida (um número maior que zero).')
conferir('almoxarifado sem conferência', motivoParaNaoMover(ped('Comprado'), 'No almoxarifado', { qtd_recebida: '12', qtd_bate_nf: true }), 'Responda se o material chegou em bom estado.')
conferir('almoxarifado com "não" pode (vira alerta)', motivoParaNaoMover(ped('Comprado'), 'No almoxarifado', { qtd_recebida: '10', qtd_bate_nf: false, estado_ok: false }), null)
conferir('no almoxarifado conta o que chegou', quantidadeNoAlmoxarifado({ quantidade: 12, qtd_recebida: 10 }), 10)
conferir('pedido antigo sem recebida: conta o pedido', quantidadeNoAlmoxarifado({ quantidade: 12, qtd_recebida: null }), 12)
conferir('entregue sem frente', motivoParaNaoMover(ped('No almoxarifado'), 'Entregue na frente', { frente: '' }), 'Confirme a frente de aplicação.')
conferir('pedido de outra obra (não achado)', motivoParaNaoMover(undefined, 'Em cotação'), 'Pedido não encontrado nesta obra.')

console.log(`${ok}/${tot} — materiais`)
process.exit(ok === tot ? 0 : 1)
