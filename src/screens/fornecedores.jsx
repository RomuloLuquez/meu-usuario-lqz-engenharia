// Fornecedores — cadastro COMPARTILHADO entre as obras (não tem obra_id).
// Os pagamentos e as notas de cada um continuam presos à obra.
import { useState } from 'react'
import { pode } from '../lib/permissoes'
import { listarFornecedores, criarFornecedor, editarFornecedor, apagarFornecedor } from '../lib/dados'
import { errosDoFornecedor } from '../lib/fornecedores'
import { Cabecalho, Bloco, Carregando, Erro, Vazio, Icon } from '../components'
import { useCarga } from '../components/useCarga'
import { Folha } from './materiais'

const porNome = (a, b) => a.nome.localeCompare(b.nome)

export function Fornecedores({ perfil, avisar }) {
  const { data, erro, carregando } = useCarga(() => listarFornecedores())
  // A lista da tela: começa com a do banco e recebe o que se grava aqui, sem recarregar.
  const [mudancas, setMudancas] = useState({ gravados: [], apagados: [] })
  const [folha, setFolha] = useState(null) // null | { novo: true } | { fornecedor }
  const podeCriar = pode('fornecedores.criar', perfil)
  const podeEditar = pode('fornecedores.editar', perfil)

  const acao = podeCriar && <button type="button" className="acao-topo" onClick={() => setFolha({ novo: true })}><Icon nome="mais1" /> Fornecedor</button>
  const cabecalho = <Cabecalho titulo="Fornecedores" sub="Cadastro usado por todas as obras" acao={acao} />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  const trocados = new Set([...mudancas.gravados.map((f) => f.id), ...mudancas.apagados])
  const lista = [...data.filter((f) => !trocados.has(f.id)), ...mudancas.gravados].sort(porNome)

  async function salvar(dados) {
    const atual = folha.fornecedor
    const { data: gravado, erro: falhou } = atual ? await editarFornecedor(atual.id, dados, lista) : await criarFornecedor(dados, lista)
    if (falhou) { avisar(falhou); return false }
    setMudancas((m) => ({ ...m, gravados: [...m.gravados.filter((f) => f.id !== gravado.id), gravado] }))
    setFolha(null)
    avisar(atual ? 'Fornecedor salvo' : `${gravado.nome} cadastrado`)
    return true
  }

  async function apagar() {
    const atual = folha.fornecedor
    const { erro: falhou } = await apagarFornecedor(atual.id)
    if (falhou) { avisar(falhou); return false }
    setMudancas((m) => ({ gravados: m.gravados.filter((f) => f.id !== atual.id), apagados: [...m.apagados, atual.id] }))
    setFolha(null)
    avisar(`${atual.nome} apagado`)
    return true
  }

  const conteudo = (f) => (
    <div className="corpo">
      <div className="titulo">{f.nome}</div>
      <div className="meta">{f.documento && <span>{f.documento}</span>}{f.telefone && <span>{f.telefone}</span>}{f.email && <span>{f.email}</span>}</div>
    </div>
  )

  return (
    <>
      {cabecalho}
      <div className="miolo">
        {lista.length === 0
          ? (
            <Vazio icone="fornecedor" titulo="Nenhum fornecedor cadastrado"
              texto={podeCriar ? 'Cadastre as empresas e pessoas de quem a obra compra ou contrata.' : 'O cadastro de fornecedores ainda está vazio.'}>
              {podeCriar && <button type="button" className="btn principal" onClick={() => setFolha({ novo: true })}>Cadastrar fornecedor</button>}
            </Vazio>
          )
          : (
            <Bloco titulo={`${lista.length} fornecedor${lista.length === 1 ? '' : 'es'}`}>
              {lista.map((f) => (podeEditar
                ? <button key={f.id} type="button" className="linha-item" onClick={() => setFolha({ fornecedor: f })}>{conteudo(f)}</button>
                : <div key={f.id} className="linha-item">{conteudo(f)}</div>))}
            </Bloco>
          )}
      </div>
      {folha && (
        <FolhaFornecedor inicial={folha.fornecedor} outros={lista} onSalvar={salvar} onFechar={() => setFolha(null)}
          onApagar={folha.fornecedor && pode('fornecedores.apagar', perfil) ? apagar : undefined} />
      )}
    </>
  )
}

const VAZIO = { nome: '', documento: '', telefone: '', email: '' }

function FolhaFornecedor({ inicial, outros, onSalvar, onApagar, onFechar }) {
  const [dados, setDados] = useState(() => Object.fromEntries(Object.keys(VAZIO).map((k) => [k, inicial?.[k] ?? ''])))
  const [tocados, setTocados] = useState({})
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const erros = errosDoFornecedor(dados, { outros, idProprio: inicial?.id ?? null })
  const mostrar = (campo) => (tentou || tocados[campo]) && erros[campo]

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    setTentou(true)
    if (Object.keys(erros).length) return
    setEnviando(true)
    if (!(await onSalvar(dados))) setEnviando(false)
  }

  async function apagar() {
    if (enviando || !window.confirm(`Apagar ${inicial.nome} do cadastro? Só dá para apagar fornecedor sem nada ligado. Não dá para desfazer.`)) return
    setEnviando(true)
    if (!(await onApagar())) setEnviando(false)
  }

  const campo = (nome, rotulo, extra = {}) => (
    <div className="campo">
      <label className="rotulo" htmlFor={`fo-${nome}`}>{rotulo}</label>
      <input id={`fo-${nome}`} className="campo-claro" value={dados[nome]} aria-invalid={Boolean(mostrar(nome))}
        onChange={(e) => setDados((d) => ({ ...d, [nome]: e.target.value }))} onBlur={() => setTocados((t) => ({ ...t, [nome]: true }))} {...extra} />
      {mostrar(nome) && <span className="erro-campo">{erros[nome]}</span>}
    </div>
  )

  return (
    <Folha titulo={inicial ? 'Editar fornecedor' : 'Novo fornecedor'} onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {campo('nome', 'Nome', { placeholder: 'ex.: Depósito Boa Pedra', autoFocus: !inicial })}
        {campo('documento', 'CNPJ ou CPF (opcional)', { inputMode: 'numeric', autoComplete: 'off', placeholder: 'só os números' })}
        {campo('telefone', 'Telefone com DDD (opcional)', { type: 'tel', inputMode: 'tel', autoComplete: 'off' })}
        {campo('email', 'E-mail (opcional)', { type: 'email', inputMode: 'email', autoComplete: 'off' })}
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : inicial ? 'Salvar' : 'Cadastrar'}</button>
          {onApagar && <button type="button" className="btn fantasma" disabled={enviando} onClick={apagar}>Apagar fornecedor</button>}
        </div>
      </form>
    </Folha>
  )
}
