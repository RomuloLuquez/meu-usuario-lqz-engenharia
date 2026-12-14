// Entrada do app: entrar, criar conta e "esqueci minha senha".
// Quem decide o papel de uma conta nova é o banco, nunca esta tela.
import { useState } from 'react'
import { cadastrar, definirNovaSenha, entrar, pedirLinkDeSenha } from '../lib/dados'
import { errosDaNovaSenha, errosDoCadastro, errosDoLogin, SENHA_MINIMA } from '../lib/acesso'
import { Marca } from '../components'

function Campo({ id, rotulo, erro, ...resto }) {
  return (
    <div className="campo">
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      <input id={id} className="campo-claro" style={{ width: '100%' }} aria-invalid={erro ? 'true' : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined} {...resto} />
      {erro && <span className="erro-campo" id={`${id}-erro`}>{erro}</span>}
    </div>
  )
}

function Aviso({ texto }) {
  if (!texto) return null
  return <p role="alert" className="entrada-aviso">{texto}</p>
}

export default function Login() {
  const [modo, setModo] = useState('entrar') // entrar | cadastrar | esqueci
  const [email, setEmail] = useState('')
  const trocar = (m) => () => setModo(m)

  return (
    <div className="entrada">
      <div className="entrada-caixa">
        <Marca />
        {modo === 'entrar' && <Entrar email={email} setEmail={setEmail} irPara={trocar} />}
        {modo === 'cadastrar' && <Cadastrar email={email} setEmail={setEmail} irPara={trocar} />}
        {modo === 'esqueci' && <Esqueci email={email} setEmail={setEmail} irPara={trocar} />}
      </div>
    </div>
  )
}

function Entrar({ email, setEmail, irPara }) {
  const [senha, setSenha] = useState('')
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = errosDoLogin({ email, senha })
    setErros(novos)
    setAviso(null)
    if (Object.keys(novos).length) return
    setEnviando(true)
    const { erro } = await entrar(email, senha)
    setEnviando(false)
    if (erro) setAviso(erro) // deu certo: o AuthContext percebe a sessão e troca a tela
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h1>Entrar</h1>
      <p>Use o e-mail e a senha da sua conta da LQZ.</p>
      <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" inputMode="email"
        value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
      <Campo id="senha" rotulo="Senha" type="password" autoComplete="current-password"
        value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
      <Aviso texto={aviso} />
      <div className="entrada-acoes">
        <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="btn cheio" onClick={irPara('esqueci')}>Esqueci minha senha</button>
        <button type="button" className="entrada-link" onClick={irPara('cadastrar')}>Não tem conta? Criar conta</button>
      </div>
    </form>
  )
}

function Cadastrar({ email, setEmail, irPara }) {
  const [nome, setNome] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState(null)
  const [pronto, setPronto] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = errosDoCadastro({ nome, email, senha, confirmacao })
    setErros(novos)
    setAviso(null)
    if (Object.keys(novos).length) return
    setEnviando(true)
    const { data, erro } = await cadastrar({ nome, email, senha, voltarPara: window.location.origin })
    setEnviando(false)
    if (erro) { setAviso(erro); return }
    if (data.precisaConfirmar) setPronto(true)
  }

  if (pronto) {
    return (
      <>
        <h1>Confira o seu e-mail</h1>
        <p>Enviamos um link para <b>{email.trim()}</b>. Abra o link para confirmar a conta e depois entre com a sua senha.</p>
        <p>Não chegou? Olhe a caixa de spam.</p>
        <button type="button" className="btn principal cheio" onClick={irPara('entrar')}>Voltar para entrar</button>
      </>
    )
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h1>Criar conta</h1>
      <p>Depois de criada, a conta espera a liberação do administrador.</p>
      <Campo id="nome" rotulo="Nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
      <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" inputMode="email"
        value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
      <Campo id="senha" rotulo={`Senha (mínimo ${SENHA_MINIMA} caracteres)`} type="password" autoComplete="new-password"
        value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
      <Campo id="confirmacao" rotulo="Repita a senha" type="password" autoComplete="new-password"
        value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} erro={erros.confirmacao} />
      <Aviso texto={aviso} />
      <div className="entrada-acoes">
        <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Criando…' : 'Criar conta'}</button>
        <button type="button" className="entrada-link" onClick={irPara('entrar')}>Já tem conta? Entrar</button>
      </div>
    </form>
  )
}

function Esqueci({ email, setEmail, irPara }) {
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState(null)
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = errosDoLogin({ email, senha: 'x' })
    setErros(novos)
    setAviso(null)
    if (Object.keys(novos).length) return
    setEnviando(true)
    const { erro } = await pedirLinkDeSenha(email, window.location.origin)
    setEnviando(false)
    if (erro) { setAviso(erro); return }
    setEnviado(true)
  }

  if (enviado) {
    return (
      <>
        <h1>Link enviado</h1>
        <p>Se existir uma conta com <b>{email.trim()}</b>, chega um e-mail com o link para criar uma senha nova.</p>
        <button type="button" className="btn principal cheio" onClick={irPara('entrar')}>Voltar para entrar</button>
      </>
    )
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h1>Esqueci minha senha</h1>
      <p>Escreva o seu e-mail. Mandamos um link para você criar uma senha nova.</p>
      <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" inputMode="email"
        value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
      <Aviso texto={aviso} />
      <div className="entrada-acoes">
        <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar link'}</button>
        <button type="button" className="entrada-link" onClick={irPara('entrar')}>Voltar para entrar</button>
      </div>
    </form>
  )
}

// Aberta quando a pessoa volta pelo link do e-mail de senha.
export function NovaSenha({ onPronto }) {
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = errosDaNovaSenha({ senha, confirmacao })
    setErros(novos)
    setAviso(null)
    if (Object.keys(novos).length) return
    setEnviando(true)
    const { erro } = await definirNovaSenha(senha)
    setEnviando(false)
    if (erro) { setAviso(erro); return }
    onPronto()
  }

  return (
    <div className="entrada">
      <div className="entrada-caixa">
        <Marca />
        <form onSubmit={enviar} noValidate>
          <h1>Senha nova</h1>
          <p>Escolha a senha que você vai usar daqui pra frente.</p>
          <Campo id="senha" rotulo={`Senha nova (mínimo ${SENHA_MINIMA} caracteres)`} type="password" autoComplete="new-password"
            value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
          <Campo id="confirmacao" rotulo="Repita a senha" type="password" autoComplete="new-password"
            value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} erro={erros.confirmacao} />
          <Aviso texto={aviso} />
          <div className="entrada-acoes">
            <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar senha nova'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
