// Contratos de empreiteiros pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
// Confere obra certa, contas do mock batendo e o valor gravado ao ativar.
import {
  definirObraAtual, listarContratosEmpreiteiro, criarContratoEmpreiteiro, moverContratoEmpreiteiro,
  buscarFichaEmpreiteiro, criarBoletimEmpreiteiro,
} from '../src/lib/dados.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

definirObraAtual(null)
conferir('sem obra escolhida: recusa', (await listarContratosEmpreiteiro()).erro, 'Nenhuma obra escolhida.')

definirObraAtual('o-emlr')
const escola = (await listarContratosEmpreiteiro()).data
conferir('escola vê só os contratos dela', [escola.length, escola.every((c) => c.obra_id === 'o-emlr')], [2, true])
conferir('pintura da escola: R$ 24.200,00, nada medido', (({ total, medido, percentual, saldo }) => [total, medido, percentual, saldo])(escola.find((c) => c.id === 'ce7')), [24200, 0, 0, 24200])
conferir('contrato de outra obra não se move daqui', (await moverContratoEmpreiteiro('ce3', 'Enviado p/ Aprovação')).erro, 'Contrato não encontrado nesta obra.')

definirObraAtual('o-apto302')
const apto = (await listarContratosEmpreiteiro()).data
const pega = (id) => apto.find((c) => c.id === id)
conferir('apartamento tem um contrato em cada coluna',
  ['Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído'].map((s) => apto.some((c) => c.situacao === s)), [true, true, true, true])
conferir('gesso: 30.000, 12.000 medido, 40%, saldo 18.000', (({ total, medido, percentual, saldo }) => [total, medido, percentual, saldo])(pega('ce1')), [30000, 12000, 40, 18000])
conferir('drywall: 30.000, 18.200 medido, 60,7%, saldo 11.800', (({ total, medido, percentual, saldo }) => [total, medido, percentual, saldo])(pega('ce2')), [30000, 18200, 60.7, 11800])
conferir('drywall traz os 3 itens em ordem', pega('ce2').itens.map((i) => i.descricao), ['Placas de drywall', 'Tratamento de juntas', 'Tabica'])
conferir('elétrica concluída está 100% medida', [pega('ce6').percentual, pega('ce6').medido_por_inteiro], [100, true])
conferir('nome do empreiteiro vem do cadastro', pega('ce2').fornecedor_nome, 'Drywall Prumo Certo')

// Novo contrato
conferir('empreiteiro fora do cadastro: recusa', (await criarContratoEmpreiteiro({ fornecedor_id: 'f-x', descricao: 'Algo' })).erro, 'Empreiteiro não está no cadastro de fornecedores.')
conferir('descrição vazia: recusa', (await criarContratoEmpreiteiro({ fornecedor_id: 'f-gesso', descricao: ' ' })).erro, 'Descreva o serviço contratado.')
const novo = (await criarContratoEmpreiteiro({ fornecedor_id: 'f-pintura', descricao: ' Textura da fachada ' })).data
conferir('novo nasce em Em Elaboração, sem valor', [novo.situacao, novo.obra_id, novo.descricao, novo.total], ['Em Elaboração', 'o-apto302', 'Textura da fachada', 0])

// Ativar pede valor
await moverContratoEmpreiteiro(novo.id, 'Enviado p/ Aprovação')
conferir('ativar sem valor: recusa', (await moverContratoEmpreiteiro(novo.id, 'Aprovado / Ativo')).erro, 'Escolha Global ou Por escopo.')
conferir('item inválido: recusa e não grava', (await moverContratoEmpreiteiro(novo.id, 'Aprovado / Ativo', {
  tipo_valor: 'Por escopo', itens: [{ descricao: 'Textura', unidade: 'm²', quantidade: '0', preco_unitario: '30' }] })).erro,
'Item 1: Quantidade maior que zero.')
conferir('depois da recusa continua em aprovação', (await listarContratosEmpreiteiro()).data.find((c) => c.id === novo.id).situacao, 'Enviado p/ Aprovação')
const ativo = (await moverContratoEmpreiteiro(novo.id, 'Aprovado / Ativo', {
  tipo_valor: 'Por escopo', itens: [
    { descricao: ' Textura acrílica ', unidade: 'm²', quantidade: '150,5', preco_unitario: '32,40' },
    { descricao: 'Andaime', unidade: 'vb', quantidade: '1', preco_unitario: '1.200' },
  ] })).data
conferir('ativado por escopo, total somado', [ativo.situacao, ativo.tipo_valor, ativo.total, ativo.itens.length], ['Aprovado / Ativo', 'Por escopo', 6076.2, 2])
conferir('itens gravados limpos e numéricos', ativo.itens.map((i) => [i.descricao, i.quantidade, i.preco_unitario]), [['Textura acrílica', 150.5, 32.4], ['Andaime', 1, 1200]])
conferir('ativo sem 100% não conclui', (await moverContratoEmpreiteiro(novo.id, 'Concluído')).erro, 'Só dá para concluir com 100% medido. Lance as medições que faltam.')

// Volta (sem boletim) e reativa como Global: os itens antigos saem
await moverContratoEmpreiteiro(novo.id, 'Enviado p/ Aprovação')
const global = (await moverContratoEmpreiteiro(novo.id, 'Aprovado / Ativo', { tipo_valor: 'Global', valor_global: 'R$ 8.000,00' })).data
conferir('reativado como Global: itens saem', [global.tipo_valor, global.total, global.itens.length], ['Global', 8000, 0])
conferir('gesso com medição não volta', (await moverContratoEmpreiteiro('ce1', 'Enviado p/ Aprovação')).erro, 'Este contrato já tem medição lançada e não pode voltar para aprovação.')
conferir('elétrica volta de Concluído para Ativo', (await moverContratoEmpreiteiro('ce6', 'Aprovado / Ativo')).data.situacao, 'Aprovado / Ativo')
conferir('e conclui de novo (já tem 100%)', (await moverContratoEmpreiteiro('ce6', 'Concluído')).data.situacao, 'Concluído')

// Ficha de medição
const hoje = (await import('../src/lib/formato.js')).hojeIso()
const ficha = (await buscarFichaEmpreiteiro('ce2')).data
conferir('ficha do drywall: boletins do mais recente ao mais antigo', ficha.boletins.map((b) => [b.numero, b.valor]), [[2, 9000], [1, 9200]])
conferir('ficha do drywall: já medido por item', ficha.itens.map((i) => i.qtd_medida), [140, 100, 25])
conferir('ficha de outra obra: recusa', (await buscarFichaEmpreiteiro('ce7')).erro, 'Contrato não encontrado nesta obra.')
conferir('boletim acima de 100% no item: recusa', (await criarBoletimEmpreiteiro('ce2', { data: hoje, linhas: { ie3: { fonte: 'quantidade', texto: '26' } } })).erro,
  'Tabica: Passa de 100%: falta medir 25 m.')
conferir('a recusa não gravou boletim', (await buscarFichaEmpreiteiro('ce2')).data.boletins.length, 2)
const depois = (await criarBoletimEmpreiteiro('ce2', { data: hoje, linhas: {
  ie1: { fonte: 'quantidade', texto: '60' }, ie2: { fonte: 'percentual', texto: '50' }, ie3: { fonte: 'valor', texto: '3.000' } } })).data
conferir('boletim nº 3 fecha o drywall em 100%', [depois.boletins[0].numero, depois.boletins[0].valor, depois.contrato.medido, depois.contrato.percentual, depois.contrato.saldo],
  [3, 11800, 30000, 100, 0])
conferir('agora o drywall pode ir para Concluído', (await moverContratoEmpreiteiro('ce2', 'Concluído')).data.situacao, 'Concluído')
conferir('concluído não recebe medição', (await criarBoletimEmpreiteiro('ce2', { data: hoje, linhas: { ie1: { fonte: 'quantidade', texto: '1' } } })).erro,
  'Só contrato “Aprovado / Ativo” recebe medição.')
const gesso = (await criarBoletimEmpreiteiro('ce1', { data: hoje, global: { fonte: 'percentual', texto: '20' } })).data
conferir('gesso: boletim nº 2 de 20% = R$ 6.000,00, acumulado 60%', [gesso.boletins[0].numero, gesso.boletins[0].valor, gesso.contrato.percentual], [2, 6000, 60])
conferir('gesso: passar do saldo é recusado', (await criarBoletimEmpreiteiro('ce1', { data: hoje, global: { fonte: 'valor', texto: '12.000,01' } })).erro,
  'Passa de 100%: o saldo do contrato é R$ 12.000,00.')

console.log(`dados-empreiteiros: ${ok}/${tot}`)
process.exit(ok === tot ? 0 : 1)
