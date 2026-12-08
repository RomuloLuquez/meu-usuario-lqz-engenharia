// Ficha de medição de empreiteiro (src/lib/empreiteiros.js). Node puro.
import {
  proximoNumeroDoBoletim, lerCampoDoBoletim, calcularLinha, calcularGlobal, resumoDoBoletim,
  errosDoBoletim, boletimTemErro, motivoDoBoletim, faltaDoItem, percentualDoItem, somarReais,
} from '../src/lib/empreiteiros.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const hoje = '2026-12-08'
conferir('primeiro boletim é o nº 1', proximoNumeroDoBoletim([]), 1)
conferir('depois do 2 vem o 3', proximoNumeroDoBoletim([{ numero: 1 }, { numero: 2 }]), 3)

conferir('vazio vale 0', lerCampoDoBoletim(''), 0)
conferir('zero vale 0', lerCampoDoBoletim('0,00'), 0)
conferir('texto inválido', lerCampoDoBoletim('abc'), null)

// Por escopo: a quantidade manda
const placas = { id: 'i1', descricao: 'Placas', unidade: 'm²', quantidade: 200, preco_unitario: 80, qtd_medida: 140 }
conferir('pela quantidade', calcularLinha(placas, { fonte: 'quantidade', texto: '20' }), { quantidade: 20, percentual: 10, valor: 1600 })
conferir('pelo %: vira quantidade', calcularLinha(placas, { fonte: 'percentual', texto: '15' }), { quantidade: 30, percentual: 15, valor: 2400 })
conferir('pelo R$: vira quantidade', calcularLinha(placas, { fonte: 'valor', texto: '1.000' }), { quantidade: 12.5, percentual: 6.25, valor: 1000 })
const tabica = { id: 'i3', quantidade: 50, preco_unitario: 120, qtd_medida: 25 }
conferir('R$ quebrado: quantidade com 4 casas, valor sai dela', calcularLinha(tabica, { fonte: 'valor', texto: '100' }), { quantidade: 0.8333, percentual: 1.67, valor: 100 })
conferir('linha vazia', calcularLinha(placas, {}), { quantidade: 0, percentual: 0, valor: 0 })

// Global
conferir('global pelo %', calcularGlobal(30000, { fonte: 'percentual', texto: '20' }), { valor: 6000, percentual: 20 })
conferir('global pelo R$', calcularGlobal(30000, { fonte: 'valor', texto: '4.500' }), { valor: 4500, percentual: 15 })
conferir('global % quebrado arredonda ao centavo', calcularGlobal(1000, { fonte: 'percentual', texto: '33,333' }), { valor: 333.33, percentual: 33.33 })

// Resumo
const gesso = { situacao: 'Aprovado / Ativo', tipo_valor: 'Global', total: 30000, medido: 12000 }
conferir('rodapé do global', (({ valor, novoMedido, novoPercentual, novoSaldo }) => [valor, novoMedido, novoPercentual, novoSaldo])(
  resumoDoBoletim(gesso, [], { global: { fonte: 'percentual', texto: '20' } })), [6000, 18000, 60, 12000])
const drywall = { situacao: 'Aprovado / Ativo', tipo_valor: 'Por escopo', total: 30000, medido: 18200 }
const itens = [placas, { id: 'i2', descricao: 'Juntas', unidade: 'm²', quantidade: 200, preco_unitario: 40, qtd_medida: 100 }, { ...tabica, descricao: 'Tabica', unidade: 'm' }]
const entrada = { data: hoje, linhas: { i1: { fonte: 'quantidade', texto: '60' }, i2: { fonte: 'percentual', texto: '50' }, i3: { fonte: 'valor', texto: '3.000' } } }
const r = resumoDoBoletim(drywall, itens, entrada)
conferir('rodapé do escopo: 4.800 + 4.000 + 3.000', [r.valor, r.novoMedido, r.novoPercentual, r.novoSaldo], [11800, 30000, 100, 0])
conferir('escopo fechando 100% não tem erro', errosDoBoletim(drywall, itens, entrada, hoje), {})

// Bloqueios
conferir('global acima do saldo', errosDoBoletim(gesso, [], { data: hoje, global: { fonte: 'valor', texto: '18.000,01' } }, hoje).global,
  'Passa de 100%: o saldo do contrato é R$ 18.000,00.')
conferir('global no saldo exato passa', errosDoBoletim(gesso, [], { data: hoje, global: { fonte: 'percentual', texto: '60' } }, hoje), {})
conferir('global vazio', errosDoBoletim(gesso, [], { data: hoje, global: { fonte: 'valor', texto: '' } }, hoje).global, 'Digite o % ou o valor medido (maior que zero).')
conferir('item acima de 100%', errosDoBoletim(drywall, itens, { data: hoje, linhas: { i1: { fonte: 'quantidade', texto: '61' } } }, hoje).itens,
  { i1: 'Passa de 100%: falta medir 60 m².' })
conferir('item por % acima de 100%', errosDoBoletim(drywall, itens, { data: hoje, linhas: { i3: { fonte: 'percentual', texto: '51' } } }, hoje).itens,
  { i3: 'Passa de 100%: falta medir 25 m.' })
conferir('nenhum item medido', errosDoBoletim(drywall, itens, { data: hoje, linhas: {} }, hoje).geral, 'Meça pelo menos um item.')
conferir('número inválido no item', errosDoBoletim(drywall, itens, { data: hoje, linhas: { i2: { fonte: 'valor', texto: '1,2,3' } } }, hoje).itens, { i2: 'Digite um número.' })
conferir('sem data', errosDoBoletim(gesso, [], { data: '', global: { fonte: 'valor', texto: '10' } }, hoje).data, 'Diga a data da medição.')
conferir('data que não existe', errosDoBoletim(gesso, [], { data: '2026-02-31', global: { fonte: 'valor', texto: '10' } }, hoje).data, 'Data inválida.')
conferir('data fora do formato', errosDoBoletim(gesso, [], { data: '1', global: { fonte: 'valor', texto: '10' } }, hoje).data, 'Data inválida.')
conferir('linha conta a partir do já medido: 0,25 m a R$ 0,05 depois de 0,25', calcularLinha({ quantidade: 0.5, preco_unitario: 0.05, qtd_medida: 0.25 }, { fonte: 'quantidade', texto: '0,25' }).valor, 0.02)
conferir('falta e % do item', [faltaDoItem(placas), percentualDoItem(placas), faltaDoItem({ quantidade: 1, qtd_medida: 1.00001 })], [60, 70, 0])
conferir('somar reais em centavos', somarReais([{ v: 0.1 }, { v: 0.2 }], 'v'), 0.3)
conferir('data no futuro', errosDoBoletim(gesso, [], { data: '2026-12-09', global: { fonte: 'valor', texto: '10' } }, hoje).data, 'A data da medição não pode ser no futuro.')
conferir('contrato não ativo', errosDoBoletim({ ...gesso, situacao: 'Concluído' }, [], {}, hoje).geral, 'Só contrato “Aprovado / Ativo” recebe medição.')
conferir('boletimTemErro', [boletimTemErro({}), boletimTemErro({ data: 'x' })], [false, true])
conferir('motivo diz o item', motivoDoBoletim(drywall, itens, { data: hoje, linhas: { i1: { fonte: 'quantidade', texto: '61' } } }, hoje), 'Placas: Passa de 100%: falta medir 60 m².')

console.log(`medicao-empreiteiro: ${ok}/${tot}`)
process.exit(ok === tot ? 0 : 1)
