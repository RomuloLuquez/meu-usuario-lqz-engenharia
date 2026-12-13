// Permissões (src/lib/permissoes.js) contra o quadro (docs/permissoes/quadro.json). Node puro.
import fs from 'node:fs'
import { MODULOS, TELAS_DO_MODULO, moduloVisivel, moduloPadrao, pode, telaPermitida, telaInicial, comModulo } from '../src/lib/permissoes.js'
import { PAPEIS, ROTULOS_PAPEL } from '../src/lib/situacoes.js'

const quadro = JSON.parse(fs.readFileSync(new URL('../docs/permissoes/quadro.json', import.meta.url), 'utf8'))
let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}
const p = (role, extra = {}) => ({ id: 'eu', role, status: 'ativo', module_permissions: {}, ...extra })
const admin = p('admin_master'), gerente = p('gerente'), usuario = p('usuario'), cliente = p('cliente')

// O quadro está inteiro: as colunas são os papéis, os valores são da lista, todo assunto tem módulo (ou é sem módulo).
conferir('colunas do quadro = rótulos dos papéis', quadro.perfis, ROTULOS_PAPEL)
const semValor = Object.entries(quadro.acoes).flatMap(([k, v]) => quadro.perfis.filter((c) => !quadro.valores.includes(v[c])).map((c) => `${k}/${c}`))
conferir('toda célula tem um valor da lista', semValor, [])
const comModuloOuSem = new Set([...MODULOS.flatMap((m) => m.assuntos), ...quadro.assuntos_sem_modulo])
conferir('todo assunto tem módulo ou é sem módulo', [...new Set(Object.keys(quadro.acoes).map((k) => k.split('.')[0]))].filter((a) => !comModuloOuSem.has(a)), [])
conferir('todo módulo abre alguma tela', MODULOS.filter((m) => !TELAS_DO_MODULO[m.id]).map((m) => m.id), [])

// O código responde o que o quadro diz, célula por célula (sem dono e com o módulo no padrão).
const divergentes = []
for (const [acao, linha] of Object.entries(quadro.acoes)) {
  for (const [i, role] of PAPEIS.entries()) {
    const valor = linha[ROTULOS_PAPEL[i]]
    const modulo = MODULOS.find((m) => m.assuntos.includes(acao.split('.')[0]))
    const esperado = valor === 'pode' && (!modulo || role === 'cliente' || moduloPadrao(role, modulo.id))
    if (pode(acao, p(role)) !== esperado) divergentes.push(`${acao}/${role}`)
  }
}
conferir('pode() bate com o quadro em toda célula', divergentes, [])

// Regras do curso
conferir('usuário não apaga nada', Object.keys(quadro.acoes).filter((k) => /apagar/.test(k) && pode(k, p('usuario', { module_permissions: Object.fromEntries(MODULOS.map((m) => [m.id, true])) }))), [])
conferir('usuário não aprova medição nem NC', [pode('medicao.aprovar', usuario), pode('nao_conformidades.aprovar', usuario)], [false, false])
conferir('gerente aprova medição e fecha NC', [pode('medicao.aprovar', gerente), pode('nao_conformidades.aprovar', gerente)], [true, true])
conferir('gerente não mexe em contas', pode('usuarios.liberar', gerente), false)
conferir('só admin vê a Equipe', [admin, gerente, usuario, cliente].map((x) => moduloVisivel(x, 'equipe')), [true, false, false, false])
conferir('pendente e bloqueado não podem nada', [pode('obra.ver', p('admin_master', { status: 'pendente' })), pode('diario.ver', p('usuario', { status: 'bloqueado' }))], [false, false])

// Módulos ligados e desligados
conferir('dinheiro nasce desligado para o usuário', moduloVisivel(usuario, 'pagamentos'), false)
const comPagamentos = p('usuario', { module_permissions: { pagamentos: true } })
conferir('admin liga pagamentos: usuário vê e lança, não apaga', [pode('pagamentos.ver', comPagamentos), pode('pagamentos.criar', comPagamentos), pode('pagamentos.apagar', comPagamentos)], [true, true, false])
const semDiario = p('usuario', { module_permissions: { diario: false } })
conferir('módulo desligado: some a tela e a ação', [telaPermitida(semDiario, 'diarios'), pode('diario.criar', semDiario)], [false, false])
conferir('gerente com módulo desligado', moduloVisivel(p('gerente', { module_permissions: { relatorios: false } }), 'relatorios'), false)
conferir('admin não perde módulo', moduloVisivel(p('admin_master', { module_permissions: { relatorios: false } }), 'relatorios'), true)
conferir('módulo inventado não aparece', moduloVisivel(p('usuario', { module_permissions: { foguete: true } }), 'foguete'), false)
conferir('"só os dele" exige ser o dono', [pode('diario.editar', usuario, 'eu'), pode('diario.editar', usuario, 'outro'), pode('diario.editar', usuario)], [true, false, false])
conferir('cliente vê fotos sem módulo', pode('fotos.ver', cliente), true)

// Telas
const soConciliacao = p('usuario', { module_permissions: { conciliacao: true } })
conferir('lançar pagamento e nota segue Pagamentos e Notas, não a Conciliação', [telaPermitida(comPagamentos, 'novo-pagamento'), telaPermitida(comPagamentos, 'nova-nota'), telaPermitida(soConciliacao, 'novo-pagamento'), telaPermitida(soConciliacao, 'conciliacao')], [true, false, false, true])
conferir('perfil sempre abre', telaPermitida(p('usuario', { module_permissions: Object.fromEntries(MODULOS.map((m) => [m.id, false])) }), 'perfil'), true)
conferir('início do usuário é o diário', telaInicial(usuario), 'diario-hoje')
conferir('início da gestão é o painel', telaInicial(gerente), 'painel')
conferir('sem módulo nenhum, cai no perfil', telaInicial(p('usuario', { module_permissions: Object.fromEntries(MODULOS.map((m) => [m.id, false])) })), 'perfil')

// Ligar e desligar grava só o que foge do padrão
conferir('ligar dinheiro grava a escolha', comModulo(usuario, 'pagamentos', true), { pagamentos: true })
conferir('voltar ao padrão apaga a chave', comModulo(comPagamentos, 'pagamentos', false), {})
conferir('desligar módulo do padrão grava false', comModulo(usuario, 'diario', false), { diario: false })

console.log(`${ok}/${tot} — permissoes`)
process.exit(ok === tot ? 0 : 1)
