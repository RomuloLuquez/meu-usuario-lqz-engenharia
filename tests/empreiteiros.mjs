// Regras dos contratos e medições de empreiteiros (src/lib/empreiteiros.js). Node puro.
import {
  proximaSituacao, situacaoAnterior, lerNumero, valorDaLinha, totalDoContrato, valorDoBoletim,
  medidoDoContrato, percentualMedido, medidoPorInteiro, errosDoNovoContrato, errosDoValor, motivoDoValor,
  totalDoFormulario, motivoParaNaoMover, pedeValorAoMover, quantidadeMedidaDoItem, valorTemErro,
} from '../src/lib/empreiteiros.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

// Colunas
conferir('Em Elaboração vai para Enviado', proximaSituacao('Em Elaboração'), 'Enviado p/ Aprovação')
conferir('Concluído é o fim', proximaSituacao('Concluído'), null)
conferir('Em Elaboração é o começo', situacaoAnterior('Em Elaboração'), null)
conferir('Ativo volta para Enviado', situacaoAnterior('Aprovado / Ativo'), 'Enviado p/ Aprovação')

// Números digitados
conferir('aceita vírgula', lerNumero('2,5'), 2.5)
conferir('aceita milhar com ponto e R$', lerNumero('R$ 30.000,00'), 30000)
conferir('ponto solto é decimal', lerNumero('80.5'), 80.5)
conferir('ponto em grupo de três é milhar', [lerNumero('1.200'), lerNumero('30.000'), lerNumero('1.234.567')], [1200, 30000, 1234567])
conferir('ponto com dois dígitos é decimal', lerNumero('12.50'), 12.5)
conferir('começando com zero nunca é milhar', [lerNumero('0.500'), lerNumero('0.250')], [0.5, 0.25])
conferir('zero não vale', lerNumero('0'), null)
conferir('texto não vale', lerNumero('abc'), null)
conferir('negativo não vale', lerNumero('-3'), null)

// Totais
const gesso = { id: 'g', tipo_valor: 'Global', valor_global: 30000, situacao: 'Aprovado / Ativo' }
const drywall = { id: 'd', tipo_valor: 'Por escopo', valor_global: null, situacao: 'Aprovado / Ativo' }
const itens = [
  { id: 'i1', contrato_id: 'd', descricao: 'Placas', unidade: 'm²', quantidade: 200, preco_unitario: 80 },
  { id: 'i2', contrato_id: 'd', descricao: 'Juntas', unidade: 'm²', quantidade: 200, preco_unitario: 40 },
  { id: 'i3', contrato_id: 'd', descricao: 'Tabica', unidade: 'm', quantidade: 50, preco_unitario: 120 },
]
conferir('total global', totalDoContrato(gesso), 30000)
conferir('total por escopo soma os itens', totalDoContrato(drywall, itens), 30000)
conferir('sem valor cadastrado: 0', totalDoContrato({ tipo_valor: null }), 0)
conferir('linha arredonda ao centavo', valorDaLinha(3.333, 0.1), 0.33)
conferir('0,1 + 0,2 no escopo dá 0,30', totalDoContrato(drywall, [
  { quantidade: 1, preco_unitario: 0.1 }, { quantidade: 1, preco_unitario: 0.2 }]), 0.3)

// Boletins e % medido
const boletins = [
  { id: 'b1', contrato_id: 'g', numero: 1, valor: 12000 },
  { id: 'b2', contrato_id: 'd', numero: 1, valor: null },
  { id: 'b3', contrato_id: 'd', numero: 2, valor: null },
]
const linhas = [
  { boletim_id: 'b2', item_id: 'i1', quantidade: 80 }, { boletim_id: 'b2', item_id: 'i2', quantidade: 40 },
  { boletim_id: 'b2', item_id: 'i3', quantidade: 10 },
  { boletim_id: 'b3', item_id: 'i1', quantidade: 60 }, { boletim_id: 'b3', item_id: 'i2', quantidade: 60 },
  { boletim_id: 'b3', item_id: 'i3', quantidade: 15 },
]
conferir('boletim global vale o digitado', valorDoBoletim(gesso, boletins[0]), 12000)
conferir('boletim 1 do drywall', valorDoBoletim(drywall, boletins[1], linhas, itens, boletins), 9200)
conferir('boletim 2 do drywall', valorDoBoletim(drywall, boletins[2], linhas, itens, boletins), 9000)

// Centavos: medir aos pedaços bate com o total do item, centavo a centavo
{
  const c = { id: 'k', tipo_valor: 'Por escopo' }
  const it = [{ id: 'x', contrato_id: 'k', quantidade: 0.5, preco_unitario: 0.05 }]
  const bs = [{ id: 'p1', contrato_id: 'k', numero: 1 }, { id: 'p2', contrato_id: 'k', numero: 2 }]
  const ls = [{ boletim_id: 'p1', item_id: 'x', quantidade: 0.25 }, { boletim_id: 'p2', item_id: 'x', quantidade: 0.25 }]
  conferir('total do item 0,5 × 0,05', totalDoContrato(c, it), 0.03)
  conferir('dois pedaços somam o total, não 0,02', [valorDoBoletim(c, bs[0], ls, it, bs), valorDoBoletim(c, bs[1], ls, it, bs), medidoDoContrato(c, bs, ls, it)], [0.01, 0.02, 0.03])
  const tres = [1, 2, 3].map((n) => ({ id: `t${n}`, contrato_id: 'k', numero: n }))
  const it3 = [{ id: 'y', contrato_id: 'k', quantidade: 1, preco_unitario: 10 }]
  const ls3 = tres.map((b, n) => ({ boletim_id: b.id, item_id: 'y', quantidade: n < 2 ? 0.3333 : 0.3334 }))
  const soma = tres.reduce((s, b) => s + Math.round(valorDoBoletim(c, b, ls3, it3, tres) * 100), 0) / 100
  conferir('três terços de R$ 10 somam R$ 10,00', [soma, medidoDoContrato(c, tres, ls3, it3)], [10, 10])
}
conferir('medido do gesso', medidoDoContrato(gesso, boletins), 12000)
conferir('medido do drywall', medidoDoContrato(drywall, boletins, linhas, itens), 18200)
conferir('% do gesso', percentualMedido(12000, 30000), 40)
conferir('% do drywall com uma casa', percentualMedido(18200, 30000), 60.7)
conferir('% sem total é 0', percentualMedido(100, 0), 0)
conferir('% nunca passa de 100', percentualMedido(30000.01, 30000), 100)
conferir('quantidade medida soma sem lixo de vírgula', quantidadeMedidaDoItem('x', [
  { item_id: 'x', quantidade: 0.1 }, { item_id: 'x', quantidade: 0.2 }]), 0.3)

// Medido por inteiro
conferir('gesso em 40% não está inteiro', medidoPorInteiro(gesso, { boletins }), false)
conferir('gesso com 30.000 medido está inteiro',
  medidoPorInteiro(gesso, { boletins: [{ id: 'x', contrato_id: 'g', valor: 17999.99 }, { id: 'y', contrato_id: 'g', valor: 12000.01 }] }), true)
conferir('drywall pela metade não está inteiro', medidoPorInteiro(drywall, { boletins, linhas, itens }), false)
const linhasCompletas = [
  { boletim_id: 'b2', item_id: 'i1', quantidade: 200 }, { boletim_id: 'b2', item_id: 'i2', quantidade: 200 },
  { boletim_id: 'b2', item_id: 'i3', quantidade: 50 },
]
conferir('drywall com toda a quantidade está inteiro', medidoPorInteiro(drywall, { boletins, linhas: linhasCompletas, itens }), true)
conferir('linha de boletim de outro contrato não conta', medidoPorInteiro(drywall, {
  boletins: [{ id: 'b9', contrato_id: 'outro' }], linhas: linhasCompletas.map((l) => ({ ...l, boletim_id: 'b9' })), itens }), false)

// Novo contrato
conferir('novo contrato sem nada', errosDoNovoContrato({ fornecedor_id: '', descricao: '  ' }),
  { fornecedor_id: 'Escolha o empreiteiro.', descricao: 'Descreva o serviço contratado.' })
conferir('novo contrato certo', errosDoNovoContrato({ fornecedor_id: 'f', descricao: 'Forro' }), {})

// Cadastro do valor
conferir('sem tipo', motivoDoValor({}), 'Escolha Global ou Por escopo.')
conferir('global sem valor', motivoDoValor({ tipo_valor: 'Global', valor_global: '' }), 'Digite o valor total do contrato (maior que zero).')
conferir('global certo', motivoDoValor({ tipo_valor: 'Global', valor_global: '30.000' }), null)
conferir('escopo sem itens', motivoDoValor({ tipo_valor: 'Por escopo', itens: [] }), 'Inclua pelo menos um item do escopo.')
const errosItem = errosDoValor({ tipo_valor: 'Por escopo', itens: [
  { descricao: 'Placas', unidade: 'm²', quantidade: '200', preco_unitario: '80' },
  { descricao: '', unidade: 'kg', quantidade: '0', preco_unitario: 'x' },
] })
conferir('escopo aponta o item e o campo com erro', Object.keys(errosItem.itens), ['1'])
conferir('escopo: quatro erros no item 2', Object.keys(errosItem.itens[1]), ['descricao', 'unidade', 'quantidade', 'preco_unitario'])
conferir('escopo: motivo diz o item', motivoDoValor({ tipo_valor: 'Por escopo', itens: [
  { descricao: 'A', unidade: 'vb', quantidade: '1', preco_unitario: '' }] }), 'Item 1: Preço maior que zero.')
conferir('valorTemErro sem erro', valorTemErro({}), false)
conferir('total do formulário ignora linha incompleta', totalDoFormulario([
  { quantidade: '200', preco_unitario: '80' }, { quantidade: '50', preco_unitario: '' }, { quantidade: '1,5', preco_unitario: '10' }]), 16015)

// Mover
const elaboracao = { id: 'e', situacao: 'Em Elaboração', tipo_valor: null }
conferir('Em Elaboração vai para Enviado sem valor', motivoParaNaoMover(elaboracao, 'Enviado p/ Aprovação'), null)
conferir('não pula coluna', motivoParaNaoMover(elaboracao, 'Aprovado / Ativo'),
  'O contrato está em "Em Elaboração" e não pode ir para "Aprovado / Ativo".')
const enviado = { id: 'v', situacao: 'Enviado p/ Aprovação', tipo_valor: null }
conferir('não ativa sem valor', motivoParaNaoMover(enviado, 'Aprovado / Ativo'), 'Cadastre o valor do contrato antes de ativá-lo.')
conferir('ativa com valor', motivoParaNaoMover({ ...enviado, tipo_valor: 'Global', valor_global: 10 }, 'Aprovado / Ativo'), null)
conferir('ir para Ativo pede o valor', pedeValorAoMover(enviado, 'Aprovado / Ativo'), true)
conferir('voltar de Concluído para Ativo não pede valor', pedeValorAoMover({ situacao: 'Concluído' }, 'Aprovado / Ativo'), false)
conferir('não conclui abaixo de 100%', motivoParaNaoMover(gesso, 'Concluído', { boletins }),
  'Só dá para concluir com 100% medido. Lance as medições que faltam.')
conferir('conclui com 100%', motivoParaNaoMover(drywall, 'Concluído', { boletins, linhas: linhasCompletas, itens }), null)
conferir('ativo com medição não volta', motivoParaNaoMover(gesso, 'Enviado p/ Aprovação', { boletins }),
  'Este contrato já tem medição lançada e não pode voltar para aprovação.')
conferir('ativo sem medição volta', motivoParaNaoMover(gesso, 'Enviado p/ Aprovação', { boletins: [] }), null)
conferir('concluído volta para ativo', motivoParaNaoMover({ ...gesso, situacao: 'Concluído' }, 'Aprovado / Ativo', { boletins }), null)
conferir('contrato inexistente', motivoParaNaoMover(null, 'Concluído'), 'Contrato não encontrado nesta obra.')

console.log(`empreiteiros: ${ok}/${tot}`)
process.exit(ok === tot ? 0 : 1)
