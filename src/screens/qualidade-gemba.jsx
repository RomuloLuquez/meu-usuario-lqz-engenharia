// Qualidade → aba Gemba Walk, da obra escolhida: caça aos desperdícios.
// Ranking por tipo no topo, quadro de três colunas (Pendente · Em andamento ·
// Resolvido) movido por botões, sem arrastar. No celular as colunas empilham.
// A tela muda na hora (otimista) e desfaz se a camada de dados recusar.
import { pode } from '../lib/permissoes'
import { useRef, useState } from 'react'
import { listarObservacoesGemba, criarObservacaoGemba, moverObservacaoGemba, excluirObservacaoGemba } from '../lib/dados'
import {
  observacaoVencida, rankingDeDesperdicios, filtrarObservacoes, colunasDoGemba, responsaveisDoGemba, errosDaObservacao,
  PRAZOS_GEMBA,
} from '../lib/gemba'
import { SITUACOES_GEMBA, TIPOS_DESPERDICIO } from '../lib/situacoes'
import { hojeIso, dataBR, dataCurta } from '../lib/formato'
import { Bloco, Etiqueta, Carregando, Vazio, Icon } from '../components'
import { useCarga } from '../components/useCarga'
import { Folha } from './materiais'
import { CampoFoto } from './qualidade-foto'

export function Gemba({ avisar, perfil }) {
  const { data, erro, carregando, recarregar } = useCarga(listarObservacoesGemba)
  if (carregando) return <Carregando />
  if (erro) {
    return (
      <div className="faixa crit" role="alert">
        <span>Não foi possível carregar o Gemba Walk desta obra. {erro}</span>
        <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
      </div>
    )
  }
  return <GembaDaObra inicial={data} avisar={avisar} perfil={perfil} />
}

// Cada tipo tem a sua cor fixa (classe .desp-0 a .desp-6, na ordem da lista oficial).
const corDoTipo = (tipo) => `desp desp-${TIPOS_DESPERDICIO.indexOf(tipo)}`

const FILTROS_VAZIOS = { tipo: '', prazo: 'Todos', busca: '' }

function GembaDaObra({ inicial, avisar, perfil }) {
  const hoje = hojeIso()
  const [observacoes, setObservacoes] = useState(inicial)
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS)
  // { tipo: 'nova' } | { tipo: 'observacao', id }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)
  const mudar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))
  const trocar = (id, nova) => setObservacoes((os) => os.map((o) => (o.id === id ? nova : o)))

  // Devolve o erro (a folha continua aberta, com o que foi digitado) ou null.
  async function criar(dados) {
    const { data: salva, erro } = await criarObservacaoGemba(dados, perfil.id)
    if (erro) return `Observação não salva: ${erro}`
    setObservacoes((os) => [...os, salva])
    fechar()
    avisar('Observação registrada em Pendente')
    return null
  }

  // Enquanto grava, o cartão só muda de coluna; o resto (data de resolução) vem da camada de dados.
  async function mover(o, para) {
    trocar(o.id, { ...o, situacao: para, salvando: true })
    const { data: salva, erro } = await moverObservacaoGemba(o.id, para)
    if (erro) { trocar(o.id, o); avisar(erro); return }
    trocar(o.id, salva)
    avisar(`Movida para ${para}`)
  }

  async function excluir(o) {
    const { erro } = await excluirObservacaoGemba(o.id)
    if (erro) return erro
    setObservacoes((os) => os.filter((x) => x.id !== o.id))
    fechar()
    avisar('Observação excluída')
    return null
  }

  const aberta = folha?.tipo === 'observacao' ? observacoes.find((o) => o.id === folha.id) : null
  const folhas = (
    <>
      {folha?.tipo === 'nova' && (
        <NovaObservacao responsaveis={responsaveisDoGemba(observacoes)} autor={perfil.nome} onCriar={criar} onFechar={fechar} />
      )}
      {aberta && (
        <FolhaObservacao o={aberta} hoje={hoje} podeExcluir={pode('gemba.apagar', perfil)} onMover={mover} onExcluir={excluir} onFechar={fechar} />
      )}
    </>
  )

  if (observacoes.length === 0) {
    return (
      <>
        <Vazio icone="qualidade" titulo="Nenhuma observação de Gemba nesta obra"
          texto="Ande pela obra e anote o que se perde: espera, retrabalho, transporte... Cada observação entra no quadro até ser resolvida.">
          <button type="button" className="btn principal" onClick={() => setFolha({ tipo: 'nova' })}><Icon nome="mais1" />Registrar a primeira observação</button>
        </Vazio>
        {folhas}
      </>
    )
  }

  const ranking = rankingDeDesperdicios(observacoes)
  const maior = ranking[0]?.quantidade ?? 1
  const lista = filtrarObservacoes(observacoes, filtros, hoje)
  const colunas = colunasDoGemba(lista, hoje)
  const filtrando = JSON.stringify(filtros) !== JSON.stringify(FILTROS_VAZIOS)

  return (
    <>
      <div className="acoes"><button type="button" className="btn principal" onClick={() => setFolha({ tipo: 'nova' })}><Icon nome="mais1" />Nova observação</button></div>

      <Bloco titulo="Onde a obra mais perde" direita={<span className="rotulo">toque para filtrar</span>}>
        <ol className="ranking-gemba">
          {ranking.map((r) => (
            <li key={r.tipo}>
              <button type="button" aria-pressed={filtros.tipo === r.tipo} onClick={() => mudar('tipo', filtros.tipo === r.tipo ? '' : r.tipo)}>
                <span className={corDoTipo(r.tipo)}>{r.tipo}</span>
                <span className="ranking-barra"><i className={`desp-fundo-${TIPOS_DESPERDICIO.indexOf(r.tipo)}`} style={{ width: `${(r.quantidade / maior) * 100}%` }} /></span>
                <b>{r.quantidade}</b>
              </button>
            </li>
          ))}
        </ol>
      </Bloco>

      <div className="filtros-qualidade">
        <input className="campo-claro busca" type="search" aria-label="Buscar por texto ou local" placeholder="Buscar local, texto, causa"
          value={filtros.busca} onChange={(e) => mudar('busca', e.target.value)} />
        <select className="campo-claro" aria-label="Tipo de desperdício" value={filtros.tipo} onChange={(e) => mudar('tipo', e.target.value)}>
          <option value="">Todos os desperdícios</option>
          {TIPOS_DESPERDICIO.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <div className="segmentos" role="group" aria-label="Prazo">
          {PRAZOS_GEMBA.map((p) => (
            <button key={p} type="button" aria-pressed={filtros.prazo === p} onClick={() => mudar('prazo', p)}>{p}</button>
          ))}
        </div>
      </div>
      {filtrando && (
        <p className="nota-rodape">
          Mostrando {lista.length} de {observacoes.length}.{' '}
          <button type="button" className="link-insumo" onClick={() => setFiltros(FILTROS_VAZIOS)}>Limpar filtros</button>
        </p>
      )}

      <div className="kanban-gemba">
        {colunas.map((c) => (
          <section key={c.situacao} className="coluna-gemba" aria-label={`${c.situacao}: ${c.itens.length}`}>
            <header><Etiqueta lista="gemba" valor={c.situacao} /><b>{c.itens.length}</b></header>
            {c.itens.length === 0
              ? <p className="coluna-vazia">{filtrando ? 'Nada com esses filtros.' : 'Nada aqui.'}</p>
              : c.itens.map((o) => <CartaoGemba key={o.id} o={o} hoje={hoje} onAbrir={() => setFolha({ tipo: 'observacao', id: o.id })} onMover={mover} />)}
          </section>
        ))}
      </div>
      {folhas}
    </>
  )
}

function CartaoGemba({ o, hoje, onAbrir, onMover }) {
  const vencida = observacaoVencida(o, hoje)
  return (
    <article className={`cartao-gemba ${vencida ? 'vencida' : ''} ${o.situacao === 'Resolvido' ? 'resolvida' : ''}`}>
      <button type="button" className="cartao-gemba-abrir" disabled={o.salvando} onClick={onAbrir}>
        {o.foto_url && <img src={o.foto_url} alt="" loading="lazy" />}
        <span className="gemba-local"><Icon nome="obras" />{o.local}</span>
        <span className="gemba-desc">{o.descricao}</span>
        <span className="desps">{o.desperdicios.map((t) => <span key={t} className={corDoTipo(t)}>{t}</span>)}</span>
        <span className="gemba-meta">
          <span>{o.responsavel}</span>
          {o.situacao === 'Resolvido'
            ? <span>resolvida em {dataCurta(o.data_resolucao)}</span>
            : o.prazo
              ? (vencida ? <Etiqueta cor="crit">venceu {dataCurta(o.prazo)}</Etiqueta> : <span>prazo {dataCurta(o.prazo)}</span>)
              : <span>sem prazo</span>}
        </span>
      </button>
      <label className="mover-gemba">
        <span className="rotulo">Mover para</span>
        <select className="campo-claro" value={o.situacao} disabled={o.salvando} onChange={(e) => onMover(o, e.target.value)}
          aria-label={`Mover "${o.descricao}" para outra coluna`}>
          {SITUACOES_GEMBA.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
    </article>
  )
}

// ── Nova observação ──────────────────────────────────────────
function NovaObservacao({ responsaveis, autor, onCriar, onFechar }) {
  const [dados, setDados] = useState({
    foto_url: null, local: '', descricao: '', causa_raiz: '', acao: '', desperdicios: [], responsavel: '', data: hojeIso(), prazo: '',
  })
  const [tocados, setTocados] = useState({})
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const erros = errosDaObservacao(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]
  const alternar = (t) => { tocar('desperdicios'); mudar('desperdicios', dados.desperdicios.includes(t) ? dados.desperdicios.filter((x) => x !== t) : [...dados.desperdicios, t]) }

  // Trava em ref: um duplo clique rápido passaria antes de a folha fechar e criaria duas.
  const travado = useRef(false)

  async function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ local: true, descricao: true, desperdicios: true, responsavel: true, data: true, prazo: true })
    if (Object.keys(erros).length > 0) return
    travado.current = true
    setEnviando(true)
    const motivo = await onCriar(dados)
    travado.current = false
    setEnviando(false)
    setErro(motivo)
  }

  const texto = (campo, rotulo, extra = {}) => (
    <div className="campo">
      <label className="rotulo" htmlFor={`gw-${campo}`}>{rotulo}</label>
      <input id={`gw-${campo}`} className="campo-claro" value={dados[campo]} aria-invalid={Boolean(mostrar(campo))}
        onChange={(e) => mudar(campo, e.target.value)} onBlur={() => tocar(campo)} {...extra} />
      {mostrar(campo) && <span className="erro-campo">{erros[campo]}</span>}
    </div>
  )
  const area = (campo, rotulo, placeholder) => (
    <div className="campo">
      <label className="rotulo" htmlFor={`gw-${campo}`}>{rotulo}</label>
      <textarea id={`gw-${campo}`} value={dados[campo]} style={{ minHeight: 64 }} placeholder={placeholder} aria-invalid={Boolean(mostrar(campo))}
        onChange={(e) => mudar(campo, e.target.value)} onBlur={() => tocar(campo)} />
      {mostrar(campo) && <span className="erro-campo">{erros[campo]}</span>}
    </div>
  )

  return (
    <Folha titulo="Nova observação" onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {texto('local', 'Local', { placeholder: 'ex.: Pátio, ao lado da betoneira' })}
        {area('descricao', 'O que foi visto', 'ex.: Dois pedreiros parados esperando a argamassa')}
        <div className="campo">
          <span className="rotulo" id="gw-tipos">Tipos de desperdício (um ou mais)</span>
          <div className="pills-gemba" role="group" aria-labelledby="gw-tipos">
            {TIPOS_DESPERDICIO.map((t) => (
              <button key={t} type="button" className={corDoTipo(t)} aria-pressed={dados.desperdicios.includes(t)} onClick={() => alternar(t)}>
                {dados.desperdicios.includes(t) && '✓ '}{t}
              </button>
            ))}
          </div>
          {mostrar('desperdicios') && <span className="erro-campo">{erros.desperdicios}</span>}
        </div>
        {area('causa_raiz', 'Causa raiz (se souber)', 'ex.: Uma betoneira só para três frentes')}
        {area('acao', 'O que será feito (se já souber)', 'ex.: Programar a massa por frente no início do turno')}
        {texto('responsavel', 'Responsável pela ação', { list: 'gw-responsaveis', autoComplete: 'off', placeholder: 'ex.: Camila Duarte' })}
        <datalist id="gw-responsaveis">{responsaveis.map((r) => <option key={r} value={r} />)}</datalist>
        <div className="datas-lado">
          {texto('data', 'Data da observação', { type: 'date' })}
          {texto('prazo', 'Prazo (opcional)', { type: 'date' })}
        </div>
        <CampoFoto id="gw-foto" rotulo="Foto (opcional)" url={dados.foto_url} onMudar={(u) => mudar('foto_url', u)} />
        <p className="dica-campo">Observado por: <b>{autor}</b></p>
        {erro && <div className="faixa crit" role="alert">{erro}</div>}
        <div className="acoes"><button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : 'Registrar observação'}</button></div>
      </form>
    </Folha>
  )
}

// ── Detalhe: mover por botões e excluir (só o gestor) ─────────
function FolhaObservacao({ o, hoje, podeExcluir, onMover, onExcluir, onFechar }) {
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(null)
  const vencida = observacaoVencida(o, hoje)

  async function excluir() {
    setEnviando(true)
    setErro(await onExcluir(o))
    setEnviando(false)
  }

  return (
    <Folha titulo="Observação de Gemba" onFechar={onFechar}>
      <div className="etiquetas">
        <Etiqueta lista="gemba" valor={o.situacao} />
        {vencida && <Etiqueta cor="crit">VENCIDO</Etiqueta>}
      </div>
      <p className="folha-texto"><b>{o.descricao}</b></p>
      {o.foto_url && <img className="foto-previa" src={o.foto_url} alt={`Foto: ${o.descricao}`} />}
      <div className="desps">{o.desperdicios.map((t) => <span key={t} className={corDoTipo(t)}>{t}</span>)}</div>
      <div className="ficha ficha-folha">
        <div><span className="rotulo">Local</span><b>{o.local}</b></div>
        <div><span className="rotulo">Responsável</span><b>{o.responsavel}</b></div>
        <div><span className="rotulo">Prazo</span><b className={vencida ? 'vencido' : ''}>{o.prazo ? dataBR(o.prazo) : 'Sem prazo'}</b></div>
        <div><span className="rotulo">Observado em</span><b>{dataBR(o.data)}{o.observado_por ? ` · ${o.observado_por}` : ''}</b></div>
        {o.data_resolucao && <div><span className="rotulo">Resolvida em</span><b>{dataBR(o.data_resolucao)}</b></div>}
      </div>
      <div className="campo"><span className="rotulo">Causa raiz</span><p className="folha-texto">{o.causa_raiz || 'Não informada.'}</p></div>
      <div className="campo"><span className="rotulo">O que será feito</span><p className="folha-texto">{o.acao || 'Ainda não definido.'}</p></div>

      <div className="campo">
        <span className="rotulo">Mover para</span>
        <div className="folha-acoes">
          {SITUACOES_GEMBA.filter((s) => s !== o.situacao).map((s) => (
            <button key={s} type="button" className={`btn cheio ${s === 'Resolvido' ? 'principal' : ''}`} disabled={o.salvando} onClick={() => onMover(o, s)}>{s}</button>
          ))}
        </div>
      </div>

      {podeExcluir && (
        confirmando ? (
          <div className="faixa crit" role="alert">
            <span>Excluir esta observação? Ela some do quadro e do ranking e não volta. Se foi resolvida, mova para “Resolvido”: assim fica o histórico.</span>
            {erro && <span>{erro}</span>}
            <div className="folha-acoes" style={{ width: '100%' }}>
              <button type="button" className="btn escuro cheio" disabled={enviando} onClick={excluir}>{enviando ? 'Excluindo…' : 'Sim, excluir'}</button>
              <button type="button" className="btn cheio" disabled={enviando} onClick={() => { setConfirmando(false); setErro(null) }}>Não, manter</button>
            </div>
          </div>
        ) : (
          <div className="folha-acoes"><button type="button" className="btn cheio" onClick={() => setConfirmando(true)}>Excluir</button></div>
        )
      )}
    </Folha>
  )
}
