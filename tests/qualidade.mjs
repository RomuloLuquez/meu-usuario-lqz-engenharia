// Regras do módulo Qualidade (src/lib/qualidade.js). Node puro.
import {
  pendenciaVencida, contarPendencias, pendentesPorResponsavel, filtrarPendencias, ordenarPendencias,
  errosDaPendencia, motivoParaNaoMoverPendencia, proximaSituacaoDaPendencia,
  carimbo, anexarObservacao, notasDasObservacoes, responsaveisDasPendencias, caminhoDaFotoDaQualidade, ehCaminhoDeFoto,
} from '../src/lib/qualidade.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const HOJE = '2026-12-09' // quarta-feira; semana de 07/12 a 13/12
const pend = (numero, situacao, prazo, extra = {}) => ({ id: `p${numero}`, numero, situacao, prazo, responsavel: 'Josué', descricao: '', local: '', ...extra })

// Vencida
conferir('prazo ontem e pendente: vencida', pendenciaVencida(pend(1, 'Pendente', '2026-12-08'), HOJE), true)
conferir('prazo hoje: ainda não venceu', pendenciaVencida(pend(1, 'Pendente', HOJE), HOJE), false)
conferir('resolvida nunca vence', pendenciaVencida(pend(1, 'Resolvido', '2026-11-01'), HOJE), false)
conferir('em andamento atrasada: vencida', pendenciaVencida(pend(1, 'Em andamento', '2026-12-01'), HOJE), true)

// Contadores e responsáveis
const lista = [
  pend(1, 'Pendente', '2026-12-08', { responsavel: 'Camila', descricao: 'Infiltração no forro', local: 'Banheiro', empresa_nome: 'Hidráulica Gota' }),
  pend(2, 'Em andamento', HOJE, { responsavel: 'Josué', descricao: 'Rodapé solto', local: 'Sala 3' }),
  pend(3, 'Pendente', '2026-12-13', { responsavel: 'Josué', descricao: 'Tomada sem espelho', local: 'Corredor', pavimento: 'Térreo' }),
  pend(4, 'Resolvido', '2026-12-02', { responsavel: 'Camila', descricao: 'Porta raspando', local: 'Sala 1' }),
  pend(5, 'Pendente', '2026-12-20', { responsavel: ' ', descricao: 'Pintura manchada', local: 'Pátio' }),
]
conferir('contadores', contarPendencias(lista), { total: 5, pendentes: 3, emAndamento: 1, resolvidos: 1 })
conferir('por responsável: só abertas, maior primeiro, empate por nome',
  pendentesPorResponsavel(lista), [
    { responsavel: 'Josué', quantidade: 2 }, { responsavel: 'Camila', quantidade: 1 }, { responsavel: 'Sem responsável', quantidade: 1 },
  ])
conferir('lista de responsáveis sem vazio nem repetido', responsaveisDasPendencias(lista), ['Camila', 'Josué'])

// Filtros
const nums = (l) => l.map((p) => p.numero)
conferir('filtro: atrasados', nums(filtrarPendencias(lista, { prazo: 'Atrasados' }, HOJE)), [1])
conferir('filtro: hoje', nums(filtrarPendencias(lista, { prazo: 'Hoje' }, HOJE)), [2])
conferir('filtro: esta semana (segunda a domingo)', nums(filtrarPendencias(lista, { prazo: 'Esta semana' }, HOJE)), [1, 2, 3])
conferir('filtro: situação', nums(filtrarPendencias(lista, { situacao: 'Pendente' }, HOJE)), [1, 3, 5])
conferir('filtro: responsável', nums(filtrarPendencias(lista, { responsavel: 'Camila' }, HOJE)), [1, 4])
conferir('busca sem acento acha com acento (empresa)', nums(filtrarPendencias(lista, { busca: 'hidraulica' }, HOJE)), [1])
conferir('busca pelo pavimento', nums(filtrarPendencias(lista, { busca: 'terreo' }, HOJE)), [3])
conferir('busca pelo número', nums(filtrarPendencias(lista, { busca: '#4' }, HOJE)), [4])
conferir('filtros somam', nums(filtrarPendencias(lista, { situacao: 'Pendente', responsavel: 'Josué' }, HOJE)), [3])

// Ordem: vencidas, depois prazo, resolvidas no fim
conferir('ordem da grade', nums(ordenarPendencias(lista, HOJE)), [1, 2, 3, 5, 4])

// Numeração

// Validação
const bom = { descricao: 'Fissura', local: 'Fachada', responsavel: 'Josué', prazo: '2026-12-15', data_vistoria: HOJE }
conferir('pendência completa: sem erro', errosDaPendencia(bom), {})
conferir('campos obrigatórios', Object.keys(errosDaPendencia({ descricao: ' ', local: '', responsavel: '', prazo: '', data_vistoria: HOJE })), ['descricao', 'local', 'responsavel', 'prazo'])
conferir('prazo antes da vistoria', errosDaPendencia({ ...bom, prazo: '2026-12-01' }).prazo, 'O prazo não pode ser antes da vistoria.')

// Fluxo
conferir('próximo passo de Pendente', proximaSituacaoDaPendencia('Pendente'), 'Em andamento')
conferir('resolvida não anda mais', proximaSituacaoDaPendencia('Resolvido'), null)
conferir('não pula de Pendente para Resolvido', motivoParaNaoMoverPendencia(pend(1, 'Pendente'), 'Resolvido', { foto_evidencia_url: 'x' }), 'Daqui o próximo passo é "Em andamento".')
conferir('resolver sem foto: recusa', motivoParaNaoMoverPendencia(pend(1, 'Em andamento'), 'Resolvido', {}), 'Tire a foto da correção para resolver.')
conferir('resolver com foto: pode', motivoParaNaoMoverPendencia(pend(1, 'Em andamento'), 'Resolvido', { foto_evidencia_url: 'blob:x' }), null)
conferir('já resolvida', motivoParaNaoMoverPendencia(pend(1, 'Resolvido'), 'Em andamento'), 'Esta pendência já foi resolvida.')
conferir('de outra obra (não achada)', motivoParaNaoMoverPendencia(undefined, 'Em andamento'), 'Pendência não encontrada nesta obra.')

// Observações acumulativas
const quando = new Date(2026, 11, 9, 7, 5) // 09/12/2026 07:05, hora local
conferir('carimbo na hora local com zeros', carimbo(quando), '[09/12/2026 07:05]')
conferir('primeira nota', anexarObservacao('', '  Empresa avisada ', quando), '[09/12/2026 07:05] Empresa avisada')
conferir('nota nova entra em cima', anexarObservacao('[08/12/2026 18:00] Vistoria feita', 'Material chegou', quando),
  '[09/12/2026 07:05] Material chegou\n[08/12/2026 18:00] Vistoria feita')
conferir('nota vazia não muda nada', anexarObservacao('[08/12/2026 18:00] A', '   ', quando), '[08/12/2026 18:00] A')
conferir('separa as notas', notasDasObservacoes('[09/12/2026 07:05] B\n[08/12/2026 18:00] A'),
  [{ quando: '09/12/2026 07:05', texto: 'B' }, { quando: '08/12/2026 18:00', texto: 'A' }])

// Fotos da Qualidade: o que é arquivo do bucket e o que é prévia ou exemplo.
const OBRA = '75b8a980-20e0-a1e6-468d-cc3d02782f85'
conferir('caminho na pasta da obra', caminhoDaFotoDaQualidade(OBRA, 'abc'), `${OBRA}/abc.jpg`)
conferir('caminho do bucket é foto guardada', ehCaminhoDeFoto(`${OBRA}/abc.jpg`), true)
conferir('foto de exemplo (data:) não é', ehCaminhoDeFoto('data:image/svg+xml;utf8,<svg/>'), false)
conferir('prévia local (blob:) não é', ehCaminhoDeFoto('blob:http://localhost:5173/x'), false)
conferir('pasta que sobe de nível não é', ehCaminhoDeFoto(`${OBRA}/../x.jpg`), false)
conferir('vazio não é', ehCaminhoDeFoto(null), false)

console.log(`${ok}/${tot} — qualidade`)
process.exit(ok === tot ? 0 : 1)
