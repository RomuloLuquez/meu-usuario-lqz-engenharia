// Equipe — só o Admin mestre: aprovar contas, bloquear, trocar papel e ligar módulos por pessoa.
// A tela só pede; quem garante é o banco (RLS de profiles + gatilho que trava a própria conta).
import { useEffect, useState } from 'react'
import { listarContas, alterarConta, listarMembros, incluirNaObra, tirarDaObra } from '../lib/dados'
import { useObra } from '../lib/ObraContext'
import { PAPEIS, ROTULOS_PAPEL } from '../lib/situacoes'
import { rotuloDoPapel } from '../lib/acesso'
import { MODULOS, moduloVisivel, moduloPadrao, comModulo } from '../lib/permissoes'
import { Cabecalho, Bloco, Etiqueta, Carregando, Erro, Vazio } from '../components'
import { useCarga, juntar } from '../components/useCarga'
import { Folha } from './materiais'

const COR_PAPEL = { admin_master: 'info', gerente: 'ok', usuario: 'neutra', cliente: 'aten' }

export function Equipe({ perfil, avisar }) {
  const carga = useCarga(() => juntar({ contas: listarContas(), membros: listarMembros() }))
  const { obras } = useObra()
  const [contas, setContas] = useState(null)
  const [membros, setMembros] = useState(null)
  const [abertaId, setAbertaId] = useState(null)
  const [salvando, setSalvando] = useState(null)
  useEffect(() => {
    if (carga.data) { setContas(carga.data.contas); setMembros(carga.data.membros) }
  }, [carga.data])

  const cabecalho = <Cabecalho titulo="Equipe" sub="Quem entra no app e o que cada um vê" />
  if (carga.carregando || (!contas && !carga.erro)) return <>{cabecalho}<Carregando /></>
  if (carga.erro) return <>{cabecalho}<Erro texto={carga.erro} /></>

  // Muda na tela na hora; se o banco recusar, desfaz e diz por quê.
  async function mudar(conta, mudancas, aviso) {
    const antes = conta
    setSalvando(conta.id)
    setContas((lista) => lista.map((c) => (c.id === conta.id ? { ...c, ...mudancas } : c)))
    const { data, erro } = await alterarConta(conta.id, mudancas)
    setSalvando(null)
    if (erro) {
      setContas((lista) => lista.map((c) => (c.id === antes.id ? antes : c)))
      avisar(erro)
      return
    }
    setContas((lista) => lista.map((c) => (c.id === data.id ? data : c)))
    if (aviso) avisar(aviso)
  }

  // Pôr ou tirar a pessoa de uma obra. Muda na hora; se o banco recusar, desfaz e avisa.
  async function alternarObra(conta, obra, incluir) {
    setSalvando(conta.id)
    if (incluir) {
      const provisorio = { id: `novo-${obra.id}`, obra_id: obra.id, profile_id: conta.id }
      setMembros((lista) => [...lista, provisorio])
      const { data, erro } = await incluirNaObra(conta.id, obra.id)
      setMembros((lista) => (erro ? lista.filter((m) => m !== provisorio) : lista.map((m) => (m === provisorio ? data : m))))
      avisar(erro ?? `${conta.nome || conta.email} incluído em ${obra.codigo}`)
    } else {
      const membro = membros.find((m) => m.obra_id === obra.id && m.profile_id === conta.id)
      setMembros((lista) => lista.filter((m) => m !== membro))
      const { erro } = await tirarDaObra(membro.id)
      if (erro) setMembros((lista) => [...lista, membro])
      avisar(erro ?? `${conta.nome || conta.email} saiu de ${obra.codigo}`)
    }
    setSalvando(null)
  }

  const pendentes = contas.filter((c) => c.status === 'pendente')
  const ativos = contas.filter((c) => c.status === 'ativo')
  const bloqueados = contas.filter((c) => c.status === 'bloqueado')
  const aberta = contas.find((c) => c.id === abertaId)

  const linha = (c) => (
    <button key={c.id} type="button" className="linha-item" onClick={() => setAbertaId(c.id)}>
      <div className="corpo">
        <div className="titulo">{c.nome || c.email}{c.id === perfil.id && ' (você)'}</div>
        <div className="meta"><span>{c.email}</span></div>
      </div>
      <Etiqueta cor={COR_PAPEL[c.role]}>{rotuloDoPapel(c.role)}</Etiqueta>
    </button>
  )

  return (
    <>
      {cabecalho}
      <div className="miolo">
        <Bloco titulo="Aguardando aprovação" direita={pendentes.length > 0 && <Etiqueta cor="aten">{pendentes.length}</Etiqueta>}>
          {pendentes.length === 0
            ? <div className="bloco-corpo">Nenhuma conta esperando. Quem se cadastrar aparece aqui.</div>
            : pendentes.map((c) => (
              <div key={c.id} className="linha-item">
                <div className="corpo">
                  <div className="titulo">{c.nome || c.email}</div>
                  <div className="meta"><span>{c.email}</span></div>
                </div>
                <button type="button" className="btn pequeno" onClick={() => setAbertaId(c.id)}>Ver</button>
                <button type="button" className="btn principal pequeno" disabled={salvando === c.id}
                  onClick={() => mudar(c, { status: 'ativo' }, `${c.nome || c.email} aprovado como ${rotuloDoPapel(c.role)}`)}>
                  {salvando === c.id ? 'Aprovando…' : 'Aprovar'}
                </button>
              </div>
            ))}
        </Bloco>
        <Bloco titulo="Ativos" direita={`${ativos.length}`}>
          {ativos.length === 0 ? <Vazio icone="usuarios" titulo="Ninguém ativo" texto="" /> : ativos.map(linha)}
        </Bloco>
        {bloqueados.length > 0 && <Bloco titulo="Bloqueados" direita={`${bloqueados.length}`}>{bloqueados.map(linha)}</Bloco>}
      </div>
      {aberta && <FolhaConta conta={aberta} euMesmo={aberta.id === perfil.id} salvando={salvando === aberta.id}
        onMudar={mudar} onFechar={() => setAbertaId(null)}
        obras={obras ?? []} obrasDaPessoa={membros.filter((m) => m.profile_id === aberta.id).map((m) => m.obra_id)} onAlternarObra={alternarObra} />}
    </>
  )
}

function FolhaConta({ conta, euMesmo, salvando, onMudar, onFechar, obras, obrasDaPessoa, onAlternarObra }) {
  const nome = conta.nome || conta.email
  if (euMesmo) {
    return (
      <Folha titulo={nome} onFechar={onFechar}>
        <p className="folha-texto">Esta é a sua conta ({rotuloDoPapel(conta.role)}). Ninguém muda o próprio papel, a própria situação nem os
          próprios módulos: o banco recusa. Se precisar, outro Admin mestre muda.</p>
      </Folha>
    )
  }
  const usaModulos = conta.role === 'gerente' || conta.role === 'usuario'
  return (
    <Folha titulo={nome} onFechar={onFechar}>
      <p className="folha-texto">{conta.email}</p>

      <div className="campo">
        <label className="rotulo" htmlFor="papel">Papel</label>
        <select id="papel" className="campo-claro" style={{ width: '100%' }} value={conta.role} disabled={salvando}
          onChange={(e) => onMudar(conta, { role: e.target.value }, `${nome} agora é ${rotuloDoPapel(e.target.value)}`)}>
          {PAPEIS.map((p, i) => <option key={p} value={p}>{ROTULOS_PAPEL[i]}</option>)}
        </select>
      </div>

      <div className="campo">
        <span className="rotulo">Situação</span>
        <div className="folha-acoes">
          {conta.status !== 'ativo' && (
            <button type="button" className="btn principal cheio" disabled={salvando}
              onClick={() => onMudar(conta, { status: 'ativo' }, conta.status === 'pendente' ? `${nome} aprovado` : `${nome} desbloqueado`)}>
              {conta.status === 'pendente' ? 'Aprovar' : 'Desbloquear'}
            </button>
          )}
          {conta.status !== 'bloqueado' && (
            <button type="button" className="btn cheio" disabled={salvando}
              onClick={() => onMudar(conta, { status: 'bloqueado' }, `${nome} bloqueado: não entra mais no app`)}>Bloquear</button>
          )}
        </div>
      </div>

      <div className="campo">
        <span className="rotulo">Obras de {nome.split(' ')[0]}</span>
        {conta.role === 'admin_master' || conta.role === 'gerente'
          ? <p className="dica-campo">{rotuloDoPapel(conta.role)} vê todas as obras.</p>
          : obras.length === 0 ? <p className="dica-campo">Nenhuma obra cadastrada.</p>
            : obras.map((o) => (
              <label key={o.id} className="marcar-linha">
                <input type="checkbox" checked={obrasDaPessoa.includes(o.id)} disabled={salvando}
                  onChange={(e) => onAlternarObra(conta, o, e.target.checked)} />
                <span>{o.codigo} · {o.nome}</span>
              </label>
            ))}
      </div>

      <div className="campo">
        <span className="rotulo">Módulos que aparecem para {nome.split(' ')[0]}</span>
        {conta.role === 'admin_master' && <p className="dica-campo">Admin mestre vê todos os módulos e a Equipe.</p>}
        {conta.role === 'cliente' && <p className="dica-campo">Cliente vê só Minha obra, Fotos e Meu perfil.</p>}
        {usaModulos && MODULOS.map((m) => {
          const ligado = moduloVisivel({ ...conta, status: 'ativo' }, m.id)
          const padrao = moduloPadrao(conta.role, m.id)
          return (
            <label key={m.id} className="marcar-linha">
              <input type="checkbox" checked={ligado} disabled={salvando}
                onChange={(e) => onMudar(conta, { module_permissions: comModulo(conta, m.id, e.target.checked) })} />
              <span>{m.rotulo}{m.dinheiro && <small className="dica-campo"> · mostra R$</small>}
                {ligado !== padrao && <small className="dica-campo"> · fora do padrão</small>}</span>
            </label>
          )
        })}
      </div>
    </Folha>
  )
}
