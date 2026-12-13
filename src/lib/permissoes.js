// Quem pode o quê, num lugar só. A fonte é docs/permissoes/quadro.json (o quadro decidido pelo Rômulo);
// este arquivo só lê o quadro. Mudou permissão? Muda o quadro (e o banco), não este código.
// Duas portas: o PAPEL (a célula do quadro) e o MÓDULO (ligado ou não para a pessoa).
import quadro from '../../docs/permissoes/quadro.json' with { type: 'json' }
import { PAPEIS, ROTULOS_PAPEL } from './situacoes.js'

export const MODULOS = quadro.modulos

const MODULO_DO_ASSUNTO = Object.fromEntries(MODULOS.flatMap((m) => m.assuntos.map((a) => [a, m.id])))

// Que telas cada módulo abre. Telas fora daqui (perfil, campo, mais) todo mundo abre.
export const TELAS_DO_MODULO = {
  painel: ['painel'],
  conciliacao: ['conciliacao'],
  obras: ['obras', 'obra', 'servicos', 'medicao'],
  comparativo: ['comparativo'],
  relatorios: ['relatorios'],
  diario: ['diario-hoje', 'diarios', 'dia'],
  planejamento: ['planejamento'],
  equipamentos: ['equipamentos'],
  materiais: ['materiais'],
  qualidade: ['qualidade'],
  pagamentos: ['pagamentos', 'pagamento', 'novo-pagamento'],
  notas: ['notas', 'nota', 'nova-nota'],
  empreiteiros: ['empreiteiros', 'empreiteiro'],
  fornecedores: ['fornecedores'],
  equipe: ['equipe'],
}
const MODULO_DA_TELA = Object.fromEntries(Object.entries(TELAS_DO_MODULO).flatMap(([m, telas]) => telas.map((t) => [t, m])))

const ativo = (perfil) => perfil?.status === 'ativo'

// Padrão quando o admin não escolheu: Gerente tudo; Usuário tudo menos dinheiro.
export function moduloPadrao(role, moduloId) {
  const m = MODULOS.find((x) => x.id === moduloId)
  if (!m) return false
  if (role === 'admin_master' || role === 'gerente') return true
  if (role === 'usuario') return !m.dinheiro
  return false
}

// O módulo aparece para esta pessoa? (menu, tela e botões)
export function moduloVisivel(perfil, moduloId) {
  if (!ativo(perfil)) return false
  if (moduloId === 'equipe') return perfil.role === 'admin_master'
  if (perfil.role === 'admin_master') return MODULOS.some((m) => m.id === moduloId)
  if (perfil.role === 'cliente') return false // o Cliente tem tela própria, sem módulos
  const escolha = perfil.module_permissions?.[moduloId]
  return typeof escolha === 'boolean' && MODULOS.some((m) => m.id === moduloId) ? escolha : moduloPadrao(perfil.role, moduloId)
}

// A pessoa pode fazer esta ação? `dono` é quem criou o registro, para as células "só os dele".
export function pode(acao, perfil, dono) {
  if (!ativo(perfil)) return false
  const linha = quadro.acoes[acao]
  const coluna = ROTULOS_PAPEL[PAPEIS.indexOf(perfil.role)]
  if (!linha || !coluna) return false
  const valor = linha[coluna]
  const permitido = valor === 'pode' || (valor === 'só os dele' && dono != null && dono === perfil.id)
  if (!permitido) return false
  const modulo = MODULO_DO_ASSUNTO[acao.split('.')[0]]
  return !modulo || perfil.role === 'cliente' || moduloVisivel(perfil, modulo)
}

// A tela abre? Tela de módulo desligado não abre (a casca volta para o início).
export function telaPermitida(perfil, tela) {
  const modulo = MODULO_DA_TELA[tela]
  return !modulo || moduloVisivel(perfil, modulo)
}

// Onde a pessoa cai ao entrar: o Usuário começa pelo diário; a gestão, pelo painel.
export function telaInicial(perfil) {
  const ordem = perfil?.role === 'usuario'
    ? ['diario-hoje', 'painel', 'planejamento', 'qualidade', 'materiais', 'equipamentos']
    : ['painel', 'diario-hoje', 'planejamento']
  const todas = [...ordem, ...Object.values(TELAS_DO_MODULO).map((t) => t[0])]
  return todas.find((t) => telaPermitida(perfil, t)) ?? 'perfil'
}

// Os module_permissions novos depois de ligar ou desligar um módulo.
// Voltou ao padrão do papel? A chave sai: a pessoa acompanha o padrão.
export function comModulo(perfil, moduloId, ligado) {
  const resto = { ...(perfil.module_permissions ?? {}) }
  delete resto[moduloId]
  return ligado === moduloPadrao(perfil.role, moduloId) ? resto : { ...resto, [moduloId]: ligado }
}
