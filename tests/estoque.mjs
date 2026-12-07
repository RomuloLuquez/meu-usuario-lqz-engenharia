// Regras do estoque (src/lib/estoque.js). Node puro.
import {
  saldoDosMovimentos, insumoCritico, contarCriticos, filtrarInsumos, faltaNoEstoque, errosDaBaixa, motivoParaNaoBaixar,
  saidaNaEntrega, saldoDepoisDaBaixa, insumosComSaldo,
} from '../src/lib/estoque.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const ent = (quantidade) => ({ tipo: 'Entrada', quantidade })
const sai = (quantidade) => ({ tipo: 'Saída', quantidade })

// Saldo
conferir('sem movimento: zero', saldoDosMovimentos([]), 0)
conferir('entradas menos saídas', saldoDosMovimentos([ent(30), sai(12), ent(5)]), 23)
conferir('fração não acumula erro (0,1 + 0,2 = 0,3)', saldoDosMovimentos([ent(0.1), ent(0.2)]), 0.3)
conferir('tudo saiu: zero', saldoDosMovimentos([ent(15), sai(15)]), 0)

// Crítico
conferir('abaixo do mínimo: crítico', insumoCritico(6, 8), true)
conferir('igual ao mínimo: crítico', insumoCritico(10, 10), true)
conferir('acima do mínimo: não', insumoCritico(18, 10), false)
conferir('sem mínimo e saldo zero: crítico', insumoCritico(0, null), true)
conferir('conta os críticos', contarCriticos([
  { saldo: 6, saldo_minimo: 8 }, { saldo: 0, saldo_minimo: 10 }, { saldo: 18, saldo_minimo: 10 }]), 2)

// Busca e filtro
const insumos = [
  { material_nome: 'Placa de gesso acartonado', saldo: 18, saldo_minimo: 10 },
  { material_nome: 'Tubo PVC soldável 25 mm', saldo: 6, saldo_minimo: 8 },
  { material_nome: 'Cimento CP II 50 kg', saldo: 0, saldo_minimo: 10 },
]
const nomes = (l) => l.map((i) => i.material_nome.split(' ')[0])
conferir('busca sem acento e sem caixa', nomes(filtrarInsumos(insumos, { busca: 'SOLDAVEL' })), ['Tubo'])
conferir('busca vazia mostra tudo', filtrarInsumos(insumos, { busca: '  ' }).length, 3)
conferir('só críticos', nomes(filtrarInsumos(insumos, { soCriticos: true })), ['Tubo', 'Cimento'])
conferir('busca + só críticos', nomes(filtrarInsumos(insumos, { busca: 'gesso', soCriticos: true })), [])

// Saldo nunca negativo
conferir('tirar menos que o saldo: pode', faltaNoEstoque(18, 5), null)
conferir('tirar tudo: pode', faltaNoEstoque(18, 18), null)
conferir('tirar mais que o saldo: não', faltaNoEstoque(6, 7), 'O estoque tem 6; não dá para tirar 7.')
conferir('fração: 3,5 - 3,6 não pode', faltaNoEstoque(3.5, 3.6) !== null, true)

// Saída automática na entrega
conferir('lote inteiro no estoque: sai o lote', saidaNaEntrega(30, 40), 30)
conferir('parte já saiu à mão: sai o que sobrou', saidaNaEntrega(30, 18), 18)
conferir('nada sobrou: não sai nada', saidaNaEntrega(30, 0), 0)
conferir('fração', saidaNaEntrega(6, 3.5), 3.5)

// Baixa manual
const HOJE = '2026-12-07'
const baixa = { insumo_id: 'i1', quantidade: '4', frente: 'Banheiro', data: HOJE }
conferir('baixa completa pode', motivoParaNaoBaixar(baixa, 6, HOJE), null)
conferir('baixa maior que o saldo: bloqueia', motivoParaNaoBaixar({ ...baixa, quantidade: '7' }, 6, HOJE), 'O estoque tem 6; não dá para tirar 7.')
conferir('baixa com vírgula', motivoParaNaoBaixar({ ...baixa, quantidade: '2,5' }, 3.5, HOJE), null)
conferir('erros campo a campo', Object.keys(errosDaBaixa({ insumo_id: '', quantidade: 'x', frente: '', data: '' }, 0, HOJE)),
  ['insumo_id', 'quantidade', 'frente', 'data'])
conferir('data em formato errado', errosDaBaixa({ ...baixa, data: '07/12/2026' }, 6, HOJE).data, 'Diga a data da baixa.')
conferir('baixa com data passada pode', errosDaBaixa({ ...baixa, data: '2026-11-30' }, 6, HOJE).data, undefined)
conferir('baixa com data no futuro: não', errosDaBaixa({ ...baixa, data: '2026-12-08' }, 6, HOJE).data,
  'A data da baixa não pode ser depois de hoje.')

// Conta da baixa e quem aparece para baixar
conferir('saldo depois da baixa, sem erro de fração', saldoDepoisDaBaixa(0.3, 0.1), 0.2)
conferir('saldo depois da baixa inteira', saldoDepoisDaBaixa(18, 18), 0)
conferir('só aparece o que tem saldo', insumosComSaldo([{ saldo: 0 }, { saldo: 0.0001 }, { saldo: 2.5 }]).length, 1)

console.log(`${ok}/${tot} — estoque`)
process.exit(ok === tot ? 0 : 1)
