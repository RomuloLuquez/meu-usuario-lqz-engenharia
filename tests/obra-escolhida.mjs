// Regras da obra escolhida e dos alertas (src/lib/obras.js). Node puro.
import { escolherObraInicial, chaveObraEscolhida, alertaDeDevolucao, previstoParaHoje, servicoAtrasado } from '../src/lib/obras.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const obras = [
  { id: 'a', situacao: 'Paralisada' },
  { id: 'b', situacao: 'Em andamento' },
  { id: 'c', situacao: 'Em andamento' },
]

// Abrir o app na obra certa
conferir('volta para a obra escolhida da última vez', escolherObraInicial(obras, 'c'), 'c')
conferir('obra salva que a pessoa perdeu acesso é ignorada', escolherObraInicial(obras, 'z'), 'b')
conferir('sem nada salvo, abre a primeira Em andamento', escolherObraInicial(obras, null), 'b')
conferir('só obras paradas: abre a primeira', escolherObraInicial([{ id: 'x', situacao: 'Concluída' }], null), 'x')
conferir('sem obra nenhuma: null', escolherObraInicial([], 'a'), null)
conferir('a escolha é guardada por pessoa', chaveObraEscolhida('u1') === chaveObraEscolhida('u2'), false)

// Locação vencendo / vencida
const loc = (devolver_ate, extra = {}) => ({ origem: 'Locado', situacao: 'Em uso', devolver_ate, ...extra })
const hoje = '2026-12-06'
conferir('já passou da data: vencida', alertaDeDevolucao(loc('2026-12-01'), hoje), 'vencida')
conferir('vence em 2 dias: vencendo', alertaDeDevolucao(loc('2026-12-08'), hoje), 'vencendo')
conferir('vence em 3 dias: vencendo', alertaDeDevolucao(loc('2026-12-09'), hoje), 'vencendo')
conferir('vence em 4 dias: sem alerta', alertaDeDevolucao(loc('2026-12-10'), hoje), null)
conferir('devolvido não alerta', alertaDeDevolucao(loc('2026-12-01', { situacao: 'Devolvido' }), hoje), null)
conferir('próprio não alerta', alertaDeDevolucao({ origem: 'Próprio', devolver_ate: '2026-12-01' }, hoje), null)

// Cronograma: previsto para hoje e atraso
const servico = { inicio_previsto: '2026-12-01', fim_previsto: '2026-12-11', percentual_realizado: 30 }
conferir('metade do prazo: 50% previsto', previstoParaHoje(servico, hoje), 50)
conferir('antes de começar: 0%', previstoParaHoje(servico, '2026-11-20'), 0)
conferir('depois do fim: 100%', previstoParaHoje(servico, '2026-12-20'), 100)
conferir('realizado abaixo do previsto: atrasado', servicoAtrasado(servico, hoje), true)
conferir('realizado igual ao previsto: em dia', servicoAtrasado({ ...servico, percentual_realizado: 50 }, hoje), false)

console.log(`${ok}/${tot} — obra-escolhida`)
process.exit(ok === tot ? 0 : 1)
