// Regras da conciliação (src/lib/conciliacao.js). Node puro: `node tests/conciliacao.mjs`.
import {
  falta, situacaoDoPagamento, montarPagamento, montarNota, mensagemDoDinheiro, somaDosVinculos, situacaoDaNota, valorSugeridoDoVinculo, motivoParaNaoVincular, ordenarNotas,
} from '../src/lib/conciliacao.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

// Situação do pagamento
conferir('pagamento sem vínculo é Sem nota', situacaoDoPagamento({ valor: 1500, vinculado: 0 }), 'Sem nota')
conferir('pagamento com parte vinculada é Parcial', situacaoDoPagamento({ valor: 1500, vinculado: 1000 }), 'Parcial')
conferir('pagamento todo vinculado é Conciliado', situacaoDoPagamento({ valor: 1500, vinculado: 1500 }), 'Conciliado')
conferir('dispensa vence qualquer vínculo', situacaoDoPagamento({ valor: 1200, vinculado: 0, dispensa: true }), 'Dispensa nota')
conferir('centavo de float não deixa Parcial', situacaoDoPagamento({ valor: 0.3, vinculado: 0.1 + 0.2 }), 'Conciliado')

// Situação da nota
conferir('nota sem vínculo é Sem pagamento', situacaoDaNota({ valor: 2340 }), 'Sem pagamento')
conferir('nota com parte é Parcial', situacaoDaNota({ valor: 2340, vinculado: 340 }), 'Parcial')
conferir('nota toda vinculada é Paga', situacaoDaNota({ valor: 2340, vinculado: 2340 }), 'Paga')

// Quanto falta e valor sugerido
conferir('falta nunca é negativa', falta(100, 150), 0)
conferir('falta arredonda centavos', falta(1500.1, 1000.05), 500.05)
conferir('vínculo sugerido é o menor que falta',
  valorSugeridoDoVinculo({ falta: 500 }, { falta: 3150 }), 500)

// Vincular: obra diferente é recusado (regra multi-obra)
const pag = { obra_id: 'A', falta: 500 }
conferir('não vincula entre obras diferentes',
  motivoParaNaoVincular(pag, { obra_id: 'B', falta: 500 }, 500), 'Pagamento e nota são de obras diferentes.')
conferir('não vincula acima do que falta no pagamento',
  motivoParaNaoVincular(pag, { obra_id: 'A', falta: 900 }, 600), 'O valor passa do que falta vincular no pagamento.')
conferir('não vincula valor zero',
  motivoParaNaoVincular(pag, { obra_id: 'A', falta: 900 }, 0), 'O valor do vínculo precisa ser maior que zero.')
conferir('vínculo certo passa', motivoParaNaoVincular(pag, { obra_id: 'A', falta: 900 }, 500), null)

// Sugestão: mesmo fornecedor primeiro, valor mais próximo primeiro
const notas = [
  { id: 'n1', fornecedor_id: 'f2', falta: 2340, data_emissao: '2026-12-01' },
  { id: 'n2', fornecedor_id: 'f1', falta: 9000, data_emissao: '2026-11-20' },
  { id: 'n3', fornecedor_id: 'f1', falta: 3150, data_emissao: '2026-11-26' },
]
const pagF1 = { fornecedor_id: 'f1', falta: 3150 }
conferir('com pagamento: mesmo fornecedor e valor mais perto no topo',
  ordenarNotas(notas, pagF1).map((n) => `${n.id}:${n.sugestao}`), ['n3:true', 'n2:true', 'n1:false'])
conferir('sem pagamento: mais antigas primeiro, sem sugestão',
  ordenarNotas(notas, null).map((n) => `${n.id}:${n.sugestao}`), ['n2:false', 'n3:false', 'n1:false'])
conferir('pagamento sem fornecedor não sugere nada',
  ordenarNotas(notas, { fornecedor_id: null, falta: 100 }).some((n) => n.sugestao), false)

// Montar a partir das linhas do banco (valor vem como número ou texto)
const vincs = [
  { pagamento_id: 'p1', nota_id: 'n1', valor: 0.1 }, { pagamento_id: 'p1', nota_id: 'n2', valor: '0.2' },
  { pagamento_id: 'p2', nota_id: 'n2', valor: 100 },
]
const nomeDe = (id) => (id === 'f1' ? 'Casa do Cimento' : 'Sem fornecedor')
conferir('soma dos vínculos em centavos', somaDosVinculos(vincs, 'pagamento_id', 'p1'), 0.3)
const pm = montarPagamento({ id: 'p1', valor: '0.30', fornecedor_id: 'f1', dispensa_motivo: null }, vincs, nomeDe)
conferir('pagamento montado fica Conciliado', [pm.situacao, pm.falta, pm.valor, pm.fornecedor_nome], ['Conciliado', 0, 0.3, 'Casa do Cimento'])
const nm = montarNota({ id: 'n2', valor: 500, fornecedor_id: null }, vincs, nomeDe)
conferir('nota montada fica Parcial com a falta certa', [nm.situacao, nm.falta, nm.fornecedor_nome], ['Parcial', 399.8, 'Sem fornecedor'])
conferir('nota sem vínculo é Sem pagamento', montarNota({ id: 'n9', valor: 10 }, vincs, nomeDe).situacao, 'Sem pagamento')

// Mensagens do banco
conferir('trava do banco passa o texto', mensagemDoDinheiro({ code: '23514', message: 'O valor passa do que falta vincular na nota.' }), 'O valor passa do que falta vincular na nota.')
conferir('RLS vira frase de permissão', mensagemDoDinheiro({ code: '42501', message: 'new row violates row-level security policy' }), 'Você não tem permissão para fazer isso nesta obra.')
conferir('42501 nosso passa o texto', mensagemDoDinheiro({ code: '42501', message: 'Só o Admin mestre e o Gerente marcam "Dispensa nota".' }), 'Só o Admin mestre e o Gerente marcam "Dispensa nota".')
conferir('vínculo repetido', mensagemDoDinheiro({ code: '23505', message: 'duplicate key' }), 'Este pagamento já está vinculado a esta nota.')
conferir('sem internet', mensagemDoDinheiro({ message: 'TypeError: Failed to fetch' }).startsWith('Sem conexão'), true)
conferir('sem erro, sem mensagem', mensagemDoDinheiro(null), null)

console.log(`${ok}/${tot} — conciliacao`)
process.exit(ok === tot ? 0 : 1)
