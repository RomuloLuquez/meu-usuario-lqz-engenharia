// Relatórios pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
import { definirObraAtual, dadosDoBi } from '../src/lib/dados.js'
import { painelExecutivo } from '../src/lib/bi.js'
import { hojeIso } from '../src/lib/formato.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const HOJE = hojeIso()
const tudoDaObra = (d, id) => [d.eap, d.atividades, d.contratos].every((l) => l.every((x) => x.obra_id === id))

definirObraAtual(null)
conferir('sem obra escolhida: recusa', (await dadosDoBi()).erro, 'Nenhuma obra escolhida.')

definirObraAtual('o-apto302')
const apto = (await dadosDoBi()).data
conferir('apartamento: só linhas dele', tudoDaObra(apto, 'o-apto302') && apto.obra.id === 'o-apto302', true)
const execApto = painelExecutivo(apto, HOJE)
conferir('apartamento: todos os painéis do executivo têm dado', Object.values(execApto).every((p) => p !== null), true)
conferir('apartamento: curva S com 8 semanas ou mais', execApto.curvaS.semanas.length >= 8, true)
conferir('apartamento: PPC conta as semanas passadas', execApto.ppc.total > 30, true)

definirObraAtual('o-emlr')
const escola = (await dadosDoBi()).data
conferir('escola: só linhas dela', tudoDaObra(escola, 'o-emlr') && escola.obra.id === 'o-emlr', true)
conferir('escola: custo medido zero (pintura ativa ainda sem boletim)', painelExecutivo(escola, HOJE).custo.medido, 0)
conferir('trocar de obra troca os números', painelExecutivo(escola, HOJE).ppc.total !== execApto.ppc.total, true)

console.log(`${ok}/${tot} — dados dos relatórios`)
process.exit(ok === tot ? 0 : 1)
