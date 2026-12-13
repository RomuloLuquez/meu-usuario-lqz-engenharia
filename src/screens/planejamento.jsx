// Planejamento da obra escolhida (Last Planner): EAP → Longo → Médio → Curto prazo.
// As quatro abas leem a MESMA lista (a EAP da obra), carregada uma vez aqui:
// o que muda numa aba aparece nas outras. Sem nenhum preço (o engenheiro vê).
import { pode } from '../lib/permissoes'
import { useRef, useState } from 'react'
import {
  listarEap, salvarAtividadeDaEap, arquivarAtividadeDaEap, atualizarPercentualDaEap,
  buscarCalendario, salvarCalendario, listarAtividadesDaSemana,
  listarRestricoes, salvarRestricao, resolverRestricao, moverRestricao, excluirRestricao,
} from '../lib/dados'
import {
  montarArvore, paisPossiveis, errosDaAtividade, diasUteis, textoDiasUteis, filhasAtivas, TITULO_MAXIMO,
  comAvanco, avancoGeral, escalaDoCronograma, lerPercentual, ERRO_PERCENTUAL,
  textoDosDias, errosDoCalendario, arrumarFeriados, NOMES_DOS_DIAS,
  quadroDeRestricoes, responsaveisDasRestricoes, errosDaRestricao, podeVoltarSemana, SEMANAS_DO_LOOKAHEAD, SEMANAS_PADRAO, DESCRICAO_MAXIMA,
} from '../lib/planejamento'
import { TIPOS_RESTRICAO } from '../lib/situacoes'
import { dataBR, dataCurta, diaDaSemana, hojeIso, segundaDaSemana, somarDias } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Numero, Carregando, Vazio, Icon, useTelaLarga } from '../components'
import { useCarga, juntar } from '../components/useCarga'
import { Folha } from './materiais'

const ABAS = ['EAP', 'Longo prazo', 'Médio prazo', 'Curto prazo']

export function Planejamento({ avisar, perfil, params = {} }) {
  const segunda = segundaDaSemana(hojeIso())
  const [aba, setAba] = useState(ABAS.includes(params.aba) ? params.aba : 'EAP')
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    eap: listarEap(), calendario: buscarCalendario(), restricoes: listarRestricoes(), atividades: listarAtividadesDaSemana(segunda),
  }))
  const abas = <Abas abas={ABAS} atual={aba} onTrocar={setAba} rotulo="Horizonte do planejamento" />

  if (carregando) return <><Cabecalho titulo="Planejamento">{abas}</Cabecalho><Carregando /></>
  if (erro) {
    return (
      <>
        <Cabecalho titulo="Planejamento">{abas}</Cabecalho>
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não foi possível carregar o planejamento. {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }
  return <Horizontes inicial={data} aba={aba} setAba={setAba} abas={abas} avisar={avisar} perfil={perfil} />
}

function Horizontes({ inicial, aba, setAba, abas, avisar, perfil }) {
  const [eap, setEap] = useState(inicial.eap)
  const [calendario, setCalendario] = useState(inicial.calendario)
  const [restricoes, setRestricoes] = useState(inicial.restricoes)
  // { tipo: 'nova', paiId? } | { tipo: 'editar', item } | { tipo: 'acoes', item } | { tipo: 'avanco', linha } | { tipo: 'calendario' }
  // | { tipo: 'restricao-nova' } | { tipo: 'restricao-editar', restricao } | { tipo: 'restricao', restricao }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)
  const trocarItem = (item) => setEap((l) => (l.some((x) => x.id === item.id) ? l.map((x) => (x.id === item.id ? item : x)) : [...l, item]))

  async function salvar(dados) {
    const { data, erro } = await salvarAtividadeDaEap(dados)
    if (erro) return erro
    trocarItem(data)
    fechar()
    avisar(dados.id ? 'Atividade salva.' : 'Atividade criada.')
    return null
  }

  async function arquivar(item, arquivada) {
    const { data, erro } = await arquivarAtividadeDaEap(item.id, arquivada)
    if (erro) return erro
    trocarItem(data)
    fechar()
    avisar(arquivada ? 'Atividade arquivada.' : 'Atividade de volta à EAP.')
    return null
  }

  async function salvarAvanco(id, texto) {
    const { data, erro } = await atualizarPercentualDaEap(id, texto)
    if (erro) return erro
    trocarItem(data)
    fechar()
    avisar('Avanço atualizado.')
    return null
  }

  async function guardarCalendario(dados) {
    const { data, erro } = await salvarCalendario(dados)
    if (erro) return erro
    setCalendario(data)
    fechar()
    avisar('Calendário da obra salvo.')
    return null
  }

  const trocarRestricao = (r) => setRestricoes((l) => (l.some((x) => x.id === r.id) ? l.map((x) => (x.id === r.id ? r : x)) : [...l, r]))

  async function guardarRestricao(dados) {
    const { data, erro } = await salvarRestricao(dados)
    if (erro) return erro
    trocarRestricao(data)
    fechar()
    avisar(dados.id ? 'Restrição salva.' : `Restrição criada na semana de ${dataCurta(data.semana_inicio)}.`)
    return null
  }

  async function resolver(r, resolvida) {
    const { data, erro } = await resolverRestricao(r.id, resolvida)
    if (erro) return erro
    trocarRestricao(data)
    fechar()
    avisar(resolvida ? 'Restrição resolvida.' : 'Restrição reaberta.')
    return null
  }

  // Erro de mover aparece no aviso: o cartão não tem onde mostrar.
  async function mover(r, passo) {
    const { data, erro } = await moverRestricao(r.id, passo)
    if (erro) { avisar(`Não moveu: ${erro}`); return }
    trocarRestricao(data)
    avisar(`Foi para a semana de ${dataCurta(data.semana_inicio)}.`)
  }

  async function excluir(r) {
    const { erro } = await excluirRestricao(r.id)
    if (erro) return erro
    setRestricoes((l) => l.filter((x) => x.id !== r.id))
    fechar()
    avisar('Restrição excluída.')
    return null
  }

  const temAtividade = montarArvore(eap).length > 0
  const novaAtividade = aba === 'EAP' && eap.length > 0 ? (
    <button type="button" className="acao-topo" onClick={() => setFolha({ tipo: 'nova' })}>
      <Icon nome="mais1" />Atividade
    </button>
  ) : aba === 'Médio prazo' && temAtividade && restricoes.length > 0 ? (
    <button type="button" className="acao-topo" onClick={() => setFolha({ tipo: 'restricao-nova' })}>
      <Icon nome="mais1" />Restrição
    </button>
  ) : null

  return (
    <>
      <Cabecalho titulo="Planejamento" sub="EAP → Longo prazo → Médio prazo → Curto prazo" acao={novaAtividade}>{abas}</Cabecalho>
      <div className="miolo">
        {aba === 'EAP' && (
          <AbaEap eap={eap} calendario={calendario} onAbrir={(item) => setFolha({ tipo: 'acoes', item })}
            onNova={() => setFolha({ tipo: 'nova' })} />
        )}
        {aba === 'Longo prazo' && (
          <AbaLongoPrazo eap={eap} calendario={calendario} onAbrir={(linha) => setFolha({ tipo: 'avanco', linha })}
            onCalendario={() => setFolha({ tipo: 'calendario' })} onIrParaEap={() => setAba('EAP')} />
        )}
        {aba === 'Médio prazo' && (
          <AbaMedioPrazo eap={eap} restricoes={restricoes} temAtividade={temAtividade} onMover={mover}
            onAbrir={(r) => setFolha({ tipo: 'restricao', restricao: r })}
            onNova={() => setFolha({ tipo: 'restricao-nova' })} onIrParaEap={() => setAba('EAP')} />
        )}
        {aba === 'Curto prazo' && <SemanaAtual atividades={inicial.atividades} />}
      </div>

      {folha?.tipo === 'nova' && (
        <FolhaAtividade titulo={folha.paiId ? 'Nova subatividade' : 'Nova atividade'} eap={eap} calendario={calendario}
          inicial={{ titulo: '', inicio: hojeIso(), fim: hojeIso(), pai_id: folha.paiId ?? '' }} onSalvar={salvar} onFechar={fechar} />
      )}
      {folha?.tipo === 'editar' && (
        <FolhaAtividade titulo="Editar atividade" eap={eap} calendario={calendario}
          inicial={{ id: folha.item.id, titulo: folha.item.titulo, inicio: folha.item.inicio, fim: folha.item.fim, pai_id: folha.item.pai_id ?? '' }}
          onSalvar={salvar} onFechar={fechar} />
      )}
      {folha?.tipo === 'acoes' && (
        <FolhaAcoes item={folha.item} eap={eap} calendario={calendario} onFechar={fechar} onArquivar={arquivar}
          onEditar={() => setFolha({ tipo: 'editar', item: folha.item })}
          onSubatividade={() => setFolha({ tipo: 'nova', paiId: folha.item.id })} />
      )}
      {folha?.tipo === 'avanco' && <FolhaAvanco linha={folha.linha} onSalvar={salvarAvanco} onFechar={fechar} />}
      {folha?.tipo === 'calendario' && <FolhaCalendario inicial={calendario} onSalvar={guardarCalendario} onFechar={fechar} />}
      {folha?.tipo === 'restricao-nova' && (
        <FolhaFormRestricao titulo="Nova restrição" eap={eap} responsaveis={responsaveisDasRestricoes(restricoes)}
          inicial={{ atividade_id: '', descricao: '', tipo: '', prazo: hojeIso(), responsavel: '' }} onSalvar={guardarRestricao} onFechar={fechar} />
      )}
      {folha?.tipo === 'restricao-editar' && (
        <FolhaFormRestricao titulo="Editar restrição" eap={eap} responsaveis={responsaveisDasRestricoes(restricoes)}
          inicial={{
            id: folha.restricao.id, atividade_id: folha.restricao.atividade_id, descricao: folha.restricao.descricao,
            tipo: folha.restricao.tipo, prazo: folha.restricao.prazo, responsavel: folha.restricao.responsavel,
          }}
          onSalvar={guardarRestricao} onFechar={fechar} />
      )}
      {folha?.tipo === 'restricao' && (
        <FolhaRestricao restricao={folha.restricao} onFechar={fechar} onResolver={resolver} onExcluir={pode('planejamento.apagar', perfil) ? excluir : null}
          onEditar={() => setFolha({ tipo: 'restricao-editar', restricao: folha.restricao })} />
      )}
    </>
  )
}

const notaDoCalendario = (cal) =>
  `Dias úteis: ${textoDosDias(cal.dias)}, tirando os feriados nacionais${cal.feriados.length ? ` e ${cal.feriados.length === 1 ? 'o feriado' : `os ${cal.feriados.length} feriados`} da obra` : ''}.`

// ── Aba EAP ───────────────────────────────────────────────────
function AbaEap({ eap, calendario, onAbrir, onNova }) {
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false)
  if (eap.length === 0) {
    return (
      <Vazio icone="semana" titulo="Esta obra ainda não tem EAP"
        texto="A EAP é a lista de tudo o que a obra vai executar, em grupos e subatividades. Comece pelo primeiro grupo, como Demolição.">
        <button type="button" className="btn principal" onClick={onNova}><Icon nome="mais1" />Primeira atividade</button>
      </Vazio>
    )
  }
  const linhas = comAvanco(montarArvore(eap, { mostrarArquivadas }), hojeIso(), calendario)
  const ativas = linhas.filter((x) => !x.arquivada).length
  const arquivadas = eap.filter((x) => x.arquivada).length
  return (
    <>
      {arquivadas > 0 && (
        <label className="marcar-linha">
          <input type="checkbox" checked={mostrarArquivadas} onChange={(e) => setMostrarArquivadas(e.target.checked)} />
          Mostrar arquivadas ({arquivadas})
        </label>
      )}
      <Bloco titulo="Estrutura da obra" direita={<span className="rotulo">{ativas} {ativas === 1 ? 'atividade' : 'atividades'}</span>}>
        {linhas.length === 0 && (
          <div className="bloco-corpo">Todas as atividades estão arquivadas. Marque “Mostrar arquivadas” para trazer alguma de volta.</div>
        )}
        {linhas.map((a) => (
          <button key={a.id} type="button" className={`linha-item eap-linha ${a.temFilhos ? 'grupo' : ''} ${a.arquivada ? 'arquivada' : ''}`}
            style={{ paddingLeft: 14 + a.nivel * 18 }} onClick={() => onAbrir(a)}>
            <span className="eap-codigo">{a.codigo ?? '—'}</span>
            <div className="corpo">
              <div className="titulo">{a.titulo}</div>
              <div className="meta">
                <span>{dataCurta(a.inicio)} a {dataCurta(a.fim)}</span>
                <span>{textoDiasUteis(diasUteis(a.inicio, a.fim, calendario))}</span>
                <span>{a.arquivada ? 'Arquivada' : a.situacao}</span>
              </div>
            </div>
            <div className="num-dir">{a.real}%</div>
          </button>
        ))}
      </Bloco>
      <p className="nota-rodape">O código (1, 1.1, 1.1.1) é automático e segue a ordem da lista. O % de um grupo é a média das atividades de dentro. {notaDoCalendario(calendario)}</p>
    </>
  )
}

function FolhaAcoes({ item, eap, calendario, onFechar, onEditar, onSubatividade, onArquivar }) {
  const [confirmando, setConfirmando] = useState(false)
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const filhas = filhasAtivas(eap, item.id)
  const nome = `${item.codigo ? `${item.codigo} · ` : ''}${item.titulo}`

  async function mudarArquivo(arquivada) {
    setEnviando(true)
    const e = await onArquivar(item, arquivada)
    setEnviando(false)
    if (e) setErro(`Não foi feito: ${e}`)
  }

  return (
    <Folha titulo={nome} onFechar={onFechar}>
      <p className="folha-resumo">{dataBR(item.inicio)} a {dataBR(item.fim)} · {textoDiasUteis(diasUteis(item.inicio, item.fim, calendario))} · {item.real}%</p>
      {erro && <div className="faixa crit" role="alert"><span>{erro}</span></div>}
      {confirmando ? (
        <>
          <p className="folha-texto">
            Arquivar <b>{item.titulo}</b>?{filhas === 1 && ' A subatividade de dentro sai junto.'}{filhas > 1 && ` As ${filhas} subatividades de dentro saem junto.`} Ela
            sai da EAP e do cronograma, mas não é apagada: dá para trazer de volta em “Mostrar arquivadas”.
          </p>
          <div className="folha-acoes">
            <button type="button" className="btn escuro cheio" disabled={enviando} onClick={() => mudarArquivo(true)}>{enviando ? 'Arquivando…' : 'Sim, arquivar'}</button>
            <button type="button" className="btn cheio" disabled={enviando} onClick={() => setConfirmando(false)}>Cancelar</button>
          </div>
        </>
      ) : item.arquivadaPelaMae ? (
        <p className="folha-texto">Ela está dentro de uma atividade arquivada. Para trazê-la de volta, desarquive a atividade de cima.</p>
      ) : item.arquivada ? (
        <div className="folha-acoes">
          <button type="button" className="btn principal cheio" disabled={enviando} onClick={() => mudarArquivo(false)}>{enviando ? 'Trazendo de volta…' : 'Desarquivar'}</button>
        </div>
      ) : (
        <div className="folha-acoes">
          <button type="button" className="btn principal cheio" onClick={onEditar}>Editar</button>
          <button type="button" className="btn cheio" onClick={onSubatividade}><Icon nome="mais1" />Subatividade</button>
          <button type="button" className="btn cheio" onClick={() => setConfirmando(true)}>Arquivar</button>
        </div>
      )}
    </Folha>
  )
}

function FolhaAtividade({ titulo, eap, calendario, inicial, onSalvar, onFechar }) {
  const [dados, setDados] = useState(inicial)
  const [tocados, setTocados] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState(null)
  const erros = errosDaAtividade(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]
  const opcoes = paisPossiveis(eap, inicial.id ?? null)
  const uteis = !erros.inicio && !erros.fim ? diasUteis(dados.inicio, dados.fim, calendario) : null

  // A trava é uma ref: o estado só muda depois do clique, e um duplo clique
  // rápido passaria pelos dois e criaria a atividade duas vezes.
  const travado = useRef(false)

  async function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ titulo: true, inicio: true, fim: true })
    if (Object.keys(erros).length > 0) return
    travado.current = true
    setEnviando(true)
    setErroServidor(null)
    const erro = await onSalvar(dados)
    travado.current = false
    setEnviando(false)
    if (erro) setErroServidor(`Não salvou: ${erro}`)
  }

  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {erroServidor && <div className="faixa crit" role="alert"><span>{erroServidor}</span></div>}
        <div className="campo">
          <label className="rotulo" htmlFor="eap-titulo">Atividade</label>
          <input id="eap-titulo" className="campo-claro" autoFocus autoComplete="off" maxLength={TITULO_MAXIMO}
            placeholder="ex.: Reboco das paredes da cozinha" value={dados.titulo} aria-invalid={Boolean(mostrar('titulo'))}
            onChange={(e) => mudar('titulo', e.target.value)} onBlur={() => tocar('titulo')} />
          {mostrar('titulo') && <span className="erro-campo">{erros.titulo}</span>}
        </div>
        <div className="datas-lado">
          <div className="campo">
            <label className="rotulo" htmlFor="eap-inicio">Início</label>
            <input id="eap-inicio" type="date" className="campo-claro" value={dados.inicio} aria-invalid={Boolean(mostrar('inicio'))}
              onChange={(e) => { mudar('inicio', e.target.value); tocar('inicio') }} onBlur={() => tocar('inicio')} />
            {mostrar('inicio') && <span className="erro-campo">{erros.inicio}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="eap-fim">Término</label>
            <input id="eap-fim" type="date" className="campo-claro" value={dados.fim} min={dados.inicio || undefined} aria-invalid={Boolean(mostrar('fim'))}
              onChange={(e) => { mudar('fim', e.target.value); tocar('fim') }} onBlur={() => tocar('fim')} />
            {mostrar('fim') && <span className="erro-campo">{erros.fim}</span>}
          </div>
        </div>
        {uteis !== null && <p className="dica-campo">{textoDiasUteis(uteis)} ({textoDosDias(calendario.dias)}, sem feriados)</p>}
        <div className="campo">
          <label className="rotulo" htmlFor="eap-pai">Fica dentro de</label>
          <select id="eap-pai" className="campo-claro" value={dados.pai_id} onChange={(e) => mudar('pai_id', e.target.value)}>
            <option value="">Nenhuma: é um grupo do primeiro nível</option>
            {opcoes.map((o) => <option key={o.id} value={o.id}>{'  '.repeat(o.nivel)}{o.codigo} · {o.titulo}</option>)}
          </select>
        </div>
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>
            {enviando ? 'Salvando…' : inicial.id ? 'Salvar atividade' : 'Criar atividade'}
          </button>
        </div>
      </form>
    </Folha>
  )
}

// ── Aba Longo prazo: o cronograma ─────────────────────────────
// Tela larga: barras por semana ou por mês. Celular: lista.
function AbaLongoPrazo({ eap, calendario, onAbrir, onCalendario, onIrParaEap }) {
  const larga = useTelaLarga()
  const [visao, setVisao] = useState('Semanas')
  const hoje = hojeIso()
  const linhas = comAvanco(montarArvore(eap), hoje, calendario)
  const botaoCalendario = (
    <button type="button" className="btn pequeno" onClick={onCalendario}>
      <Icon nome="semana" />Calendário: {textoDosDias(calendario.dias)}
    </button>
  )
  if (linhas.length === 0) {
    return (
      <Vazio icone="semana" titulo="Ainda não há o que pôr no cronograma"
        texto="O cronograma é desenhado com as atividades da EAP. Monte a EAP primeiro, com as datas de cada atividade.">
        <button type="button" className="btn principal" onClick={onIrParaEap}>Ir para a EAP</button>
      </Vazio>
    )
  }
  const geral = avancoGeral(linhas, calendario)
  const { atrasadas } = geral
  return (
    <>
      <div className="numeros">
        <Numero rotulo="Avanço real" valor={`${geral.real}%`} cor={geral.atrasada ? 'crit' : 'ok'}
          extra={atrasadas ? `${atrasadas} ${atrasadas === 1 ? 'atividade atrasada' : 'atividades atrasadas'}` : 'nada atrasado'} />
        <Numero rotulo="Previsto para hoje" valor={`${geral.previsto}%`} extra={`pelas datas, em dias úteis`} />
      </div>
      <div className="crono-controles">
        {botaoCalendario}
        {larga && (
          <div className="abas-claras crono-visao" role="tablist" aria-label="Escala do cronograma">
            {['Semanas', 'Meses'].map((v) => (
              <button key={v} type="button" role="tab" aria-selected={visao === v} onClick={() => setVisao(v)}>{v}</button>
            ))}
          </div>
        )}
      </div>
      {larga ? <Barras linhas={linhas} visao={visao} hoje={hoje} onAbrir={onAbrir} /> : <ListaDoCronograma linhas={linhas} calendario={calendario} onAbrir={onAbrir} />}
      <p className="nota-rodape">
        {larga && 'A parte cheia da barra é o avanço real; o risco escuro, o previsto para hoje; a linha amarela, hoje. '}
        Vermelho: o real está abaixo do previsto. Toque numa atividade para atualizar o avanço. {notaDoCalendario(calendario)}
      </p>
    </>
  )
}

const rotuloDaLinha = (l) => `${l.codigo} ${l.titulo}: real ${l.real}%, previsto para hoje ${l.previsto}%${l.atrasada ? ', atrasada' : ''}`

function Barras({ linhas, visao, hoje, onAbrir }) {
  const escala = escalaDoCronograma(linhas, visao, hoje)
  if (!escala) return null
  const larguraColuna = visao === 'Semanas' ? 64 : 110
  return (
    <div className="bloco crono-rola">
      <div className="crono" style={{ minWidth: 300 + escala.colunas.length * larguraColuna }}>
        <div className="crono-linha crono-cab" aria-hidden="true">
          <div className="crono-nome">Atividade</div>
          <div className="crono-trilho">
            {escala.colunas.map((c) => <span key={c.inicio} className="crono-coluna" style={{ left: `${c.esquerda}%`, width: `${c.largura}%` }}>{c.rotulo}</span>)}
          </div>
        </div>
        {linhas.map((l) => {
          const b = escala.barra(l.inicio, l.fim)
          return (
            <button key={l.id} type="button" className={`crono-linha ${l.ehGrupo ? 'grupo' : ''}`} aria-label={rotuloDaLinha(l)} onClick={() => onAbrir(l)}>
              <div className="crono-nome" style={{ paddingLeft: 12 + l.nivel * 16 }}>
                <span className="eap-codigo">{l.codigo}</span>
                <span className="crono-titulo">{l.titulo}</span>
                <small className={l.atrasada ? 'crit' : ''}>{l.real}%</small>
              </div>
              <div className="crono-trilho">
                {escala.colunas.map((c) => <span key={c.inicio} className="crono-grade" style={{ left: `${c.esquerda}%` }} />)}
                {escala.hoje !== null && <span className="crono-hoje" style={{ left: `${escala.hoje}%` }} />}
                <span className={`crono-barra ${l.atrasada ? 'atrasada' : ''}`} style={{ left: `${b.esquerda}%`, width: `${b.largura}%` }}>
                  <i style={{ width: `${l.real}%` }} />
                  {l.previsto > 0 && l.previsto < 100 && <em style={{ left: `${l.previsto}%` }} />}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ListaDoCronograma({ linhas, calendario, onAbrir }) {
  return (
    <Bloco titulo="Cronograma">
      {linhas.map((l) => (
        <button key={l.id} type="button" className={`linha-item eap-linha ${l.ehGrupo ? 'grupo' : ''}`} style={{ paddingLeft: 14 + l.nivel * 18 }}
          aria-label={rotuloDaLinha(l)} onClick={() => onAbrir(l)}>
          <span className="eap-codigo">{l.codigo}</span>
          <div className="corpo">
            <div className="titulo">{l.titulo}</div>
            <div className="meta">
              <span>{dataCurta(l.inicio)} a {dataCurta(l.fim)}</span>
              <span>{textoDiasUteis(diasUteis(l.inicio, l.fim, calendario))}</span>
              {l.atrasada && <Etiqueta cor="crit">Atrasada</Etiqueta>}
            </div>
            <div className={`barra-avanco ${l.atrasada ? 'atrasado' : ''}`}><i style={{ width: `${l.real}%` }} /></div>
          </div>
          <div className="num-dir">{l.real}%<small>prev. {l.previsto}%</small></div>
        </button>
      ))}
    </Bloco>
  )
}

function FolhaAvanco({ linha, onSalvar, onFechar }) {
  const [texto, setTexto] = useState(String(linha.real))
  const [tocado, setTocado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState(null)
  const travado = useRef(false)
  const invalido = lerPercentual(texto) === null
  const nome = `${linha.codigo} · ${linha.titulo}`

  async function enviar(e) {
    e.preventDefault()
    setTocado(true)
    if (invalido || travado.current) return
    travado.current = true
    setEnviando(true)
    setErroServidor(null)
    const erro = await onSalvar(linha.id, texto)
    travado.current = false
    setEnviando(false)
    if (erro) setErroServidor(`Não salvou: ${erro}`)
  }

  return (
    <Folha titulo={nome} onFechar={onFechar}>
      <p className="folha-resumo">{dataBR(linha.inicio)} a {dataBR(linha.fim)} · previsto para hoje: {linha.previsto}%</p>
      {linha.ehGrupo ? (
        <p className="folha-texto">
          O avanço de um grupo ({linha.real}%) é a média das atividades de dentro, pesada pelos dias úteis de cada uma.
          Para mudar, atualize as atividades de dentro.
        </p>
      ) : (
        <form onSubmit={enviar} noValidate>
          {erroServidor && <div className="faixa crit" role="alert"><span>{erroServidor}</span></div>}
          <div className="campo">
            <label className="rotulo" htmlFor="avanco-real">Avanço real (%)</label>
            <input id="avanco-real" className="campo-claro" inputMode="numeric" autoComplete="off" autoFocus maxLength={3}
              value={texto} aria-invalid={tocado && invalido}
              onChange={(e) => { setTexto(e.target.value.replace(/\D/g, '')); setTocado(true) }} onBlur={() => setTocado(true)} />
            {tocado && invalido && <span className="erro-campo">{ERRO_PERCENTUAL}</span>}
          </div>
          <div className="acoes">
            <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar avanço'}</button>
          </div>
        </form>
      )}
    </Folha>
  )
}

function FolhaCalendario({ inicial, onSalvar, onFechar }) {
  const [dias, setDias] = useState(inicial.dias)
  const [feriados, setFeriados] = useState(inicial.feriados)
  const [novo, setNovo] = useState(hojeIso())
  const [removendo, setRemovendo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState(null)
  const travado = useRef(false)
  const erros = errosDoCalendario({ dias, feriados })
  const alternarDia = (d) => setDias((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d].sort((a, b) => a - b)))
  const jaTem = feriados.includes(novo)

  async function enviar() {
    if (Object.keys(erros).length > 0 || travado.current) return
    travado.current = true
    setEnviando(true)
    setErroServidor(null)
    const erro = await onSalvar({ dias, feriados })
    travado.current = false
    setEnviando(false)
    if (erro) setErroServidor(`Não salvou: ${erro}`)
  }

  return (
    <Folha titulo="Calendário da obra" onFechar={onFechar}>
      <p className="folha-resumo">Os dias úteis de todas as abas desta obra seguem este calendário. Os feriados nacionais já estão de fora.</p>
      {erroServidor && <div className="faixa crit" role="alert"><span>{erroServidor}</span></div>}
      <div className="campo">
        <span className="rotulo">Dias de trabalho</span>
        <div className="botoes-escolha sete-botoes" role="group" aria-label="Dias de trabalho">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button key={d} type="button" aria-pressed={dias.includes(d)} onClick={() => alternarDia(d)}>{NOMES_DOS_DIAS[d]}</button>
          ))}
        </div>
        {erros.dias && <span className="erro-campo">{erros.dias}</span>}
      </div>
      <div className="campo">
        <span className="rotulo">Feriados da obra (municipais, ponto da empresa)</span>
        {feriados.length === 0 && <p className="dica-campo">Nenhum. Só os nacionais ficam de fora.</p>}
        {feriados.map((f) => (
          <div key={f} className="feriado-linha">
            <span>{diaDaSemana(f)} {dataBR(f)}</span>
            {removendo === f ? (
              <>
                <button type="button" className="btn pequeno escuro" onClick={() => { setFeriados((fs) => fs.filter((x) => x !== f)); setRemovendo(null) }}>Sim, remover</button>
                <button type="button" className="btn pequeno" onClick={() => setRemovendo(null)}>Não</button>
              </>
            ) : (
              <button type="button" className="btn pequeno" onClick={() => setRemovendo(f)}>Remover</button>
            )}
          </div>
        ))}
        <div className="feriado-novo">
          <input type="date" className="campo-claro" aria-label="Data do feriado" value={novo} onChange={(e) => setNovo(e.target.value)} />
          <button type="button" className="btn pequeno" disabled={!novo || jaTem}
            onClick={() => { setFeriados((fs) => arrumarFeriados([...fs, novo])); setNovo('') }}>Adicionar feriado</button>
        </div>
        {jaTem && <p className="dica-campo">Essa data já está na lista.</p>}
      </div>
      <div className="acoes">
        <button type="button" className="btn principal cheio" disabled={enviando || Object.keys(erros).length > 0} onClick={enviar}>
          {enviando ? 'Salvando…' : 'Salvar calendário'}
        </button>
      </div>
    </Folha>
  )
}


// ── Aba Médio prazo: o Lookahead ──────────────────────────────
// Uma coluna por semana com as restrições das atividades. Tela larga: colunas
// lado a lado; celular: uma semana embaixo da outra. Mover é por setas.
const classeDoTipo = (tipo) => `tipo-${tipo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-')}`

const DESENHOS_DOS_TIPOS = {
  Material: <><rect x="8" y="5" width="8" height="5" rx="1" /><rect x="3" y="12" width="8" height="5" rx="1" /><rect x="13" y="12" width="8" height="5" rx="1" /><path d="M3 20h18" /></>,
  'Mão de Obra': <><circle cx="12" cy="7" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0M8.5 5.5h7" /></>,
  'Método': <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5" /></>,
  Equipamento: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z" />,
  Projeto: <><path d="M3 4h18v16H3z" /><path d="M3 9h6v11M9 14h12" /></>,
  'Segurança': <><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  'Logística': <><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
}

function IconeDoTipo({ tipo }) {
  return (
    <svg className="icone-tipo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {DESENHOS_DOS_TIPOS[tipo]}
    </svg>
  )
}

function AbaMedioPrazo({ eap, restricoes, temAtividade, onAbrir, onNova, onMover, onIrParaEap }) {
  const larga = useTelaLarga()
  const [semanas, setSemanas] = useState(SEMANAS_PADRAO)
  const [responsavel, setResponsavel] = useState('')
  const [mostrarResolvidas, setMostrarResolvidas] = useState(false)
  const hoje = hojeIso()

  if (!temAtividade) {
    return (
      <Vazio icone="semana" titulo="Sem atividades para planejar"
        texto="As restrições ficam presas às atividades da EAP. Monte a EAP primeiro.">
        <button type="button" className="btn principal" onClick={onIrParaEap}>Ir para a EAP</button>
      </Vazio>
    )
  }
  if (restricoes.length === 0) {
    return (
      <Vazio icone="semana" titulo="Nenhuma restrição nesta obra"
        texto="Restrição é o que impede uma atividade de começar: material que não chegou, projeto sem aprovação, equipe que falta. Anote para resolver antes da semana dela.">
        <button type="button" className="btn principal" onClick={onNova}><Icon nome="mais1" />Primeira restrição</button>
      </Vazio>
    )
  }

  const responsaveis = responsaveisDasRestricoes(restricoes)
  // Quem saiu da lista (restrição editada ou excluída) deixa de filtrar.
  const filtro = responsaveis.includes(responsavel) ? responsavel : ''
  const quadro = quadroDeRestricoes(restricoes, eap, { hoje, semanas, responsavel: filtro, mostrarResolvidas })
  const ultima = quadro.colunas[quadro.colunas.length - 1].inicio
  return (
    <>
      <div className="numeros">
        <Numero rotulo="Restrições abertas" valor={quadro.abertas} extra={`nas próximas ${semanas} semanas`} />
        <Numero rotulo="Com prazo vencido" valor={quadro.vencidas} cor={quadro.vencidas ? 'crit' : 'ok'}
          extra={quadro.vencidas ? 'resolver já' : 'nenhuma'} />
      </div>
      <div className="filtros-lookahead">
        <label className="campo">
          <span className="rotulo">Semanas à frente</span>
          <select className="campo-claro" value={semanas} onChange={(e) => setSemanas(Number(e.target.value))}>
            {SEMANAS_DO_LOOKAHEAD.map((n) => <option key={n} value={n}>{n} semanas</option>)}
          </select>
        </label>
        <label className="campo">
          <span className="rotulo">Responsável</span>
          <select className="campo-claro" value={filtro} onChange={(e) => setResponsavel(e.target.value)}>
            <option value="">Todos</option>
            {responsaveis.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <label className="marcar-linha">
          <input type="checkbox" checked={mostrarResolvidas} onChange={(e) => setMostrarResolvidas(e.target.checked)} />
          Mostrar resolvidas
        </label>
      </div>
      <div className={`lookahead ${larga ? 'lado-a-lado' : ''}`} style={larga ? { '--semanas': semanas } : undefined}>
        {quadro.colunas.map((c, i) => (
          <section key={c.inicio} className="semana-col" aria-label={`Semana de ${dataCurta(c.inicio)}`}>
            <h3 className="semana-cab">
              <span className="semana-nome">Semana de {dataCurta(c.inicio)}</span>
              {i === 0 && <Etiqueta cor="info">esta semana</Etiqueta>}
              <span className="semana-conta">{c.restricoes.filter((r) => !r.resolvida).length || ''}</span>
            </h3>
            {c.restricoes.length === 0 && <p className="semana-vazia">Nenhuma restrição</p>}
            {c.restricoes.map((r) => (
              <CartaoRestricao key={r.id} r={r} hoje={hoje} onAbrir={onAbrir} onMover={onMover} />
            ))}
          </section>
        ))}
      </div>
      <p className="nota-rodape">
        {quadro.depois > 0 && `${quadro.depois === 1 ? '1 restrição fica' : `${quadro.depois} restrições ficam`} depois de ${dataCurta(somarDias(ultima, 6))}; aumente as semanas para ver. `}
        Restrição aberta de semana passada aparece nesta semana. Use as setas para mudar de semana.
      </p>
    </>
  )
}

function CartaoRestricao({ r, hoje, onAbrir, onMover }) {
  const voltar = podeVoltarSemana(r, hoje)
  return (
    <div className={`restricao ${classeDoTipo(r.tipo)} ${r.resolvida ? 'resolvida' : ''}`}>
      <button type="button" className="restricao-corpo" onClick={() => onAbrir(r)}>
        <span className="restricao-tipo"><IconeDoTipo tipo={r.tipo} />{r.tipo}</span>
        <span className="restricao-desc">{r.descricao}</span>
        <span className="restricao-ativ">{r.atividade.codigo} · {r.atividade.titulo}</span>
        <span className="restricao-meta">
          <span>{r.responsavel}</span>
          <span className={r.vencida ? 'vencida' : ''}>{r.resolvida ? 'resolvida' : `até ${dataCurta(r.prazo)}${r.vencida ? ' · vencida' : ''}`}</span>
          {r.carregada && <span>veio de semana passada</span>}
        </span>
      </button>
      {!r.resolvida && (
        <div className="restricao-setas">
          <button type="button" className="btn pequeno" disabled={!voltar} aria-label={`Mover ${r.descricao} para a semana anterior`}
            onClick={() => onMover(r, -1)}>←</button>
          <button type="button" className="btn pequeno" aria-label={`Mover ${r.descricao} para a próxima semana`}
            onClick={() => onMover(r, 1)}>→</button>
        </div>
      )}
    </div>
  )
}

function FolhaRestricao({ restricao: r, onFechar, onResolver, onExcluir, onEditar }) {
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(null)
  const travado = useRef(false)

  async function fazer(acao) {
    if (travado.current) return
    travado.current = true
    setEnviando(true)
    setErro(null)
    const e = await acao()
    travado.current = false
    setEnviando(false)
    if (e) setErro(`Não foi feito: ${e}`)
  }

  return (
    <Folha titulo={r.descricao} onFechar={onFechar}>
      <p className="folha-resumo">
        {r.tipo} · {r.atividade.codigo} {r.atividade.titulo} · {r.responsavel} · até {dataBR(r.prazo)}
        {r.vencida && ' (vencida)'} · semana de {dataCurta(r.semana_inicio)}
      </p>
      {erro && <div className="faixa crit" role="alert"><span>{erro}</span></div>}
      {confirmando ? (
        <>
          <p className="folha-texto">
            Excluir <b>{r.descricao}</b>? Ela some do quadro e não volta. Se o problema foi resolvido, use “Marcar como resolvida”: assim fica o histórico.
          </p>
          <div className="folha-acoes">
            <button type="button" className="btn escuro cheio" disabled={enviando} onClick={() => fazer(() => onExcluir(r))}>{enviando ? 'Excluindo…' : 'Sim, excluir'}</button>
            <button type="button" className="btn cheio" disabled={enviando} onClick={() => setConfirmando(false)}>Cancelar</button>
          </div>
        </>
      ) : (
        <div className="folha-acoes">
          <button type="button" className="btn principal cheio" disabled={enviando} onClick={() => fazer(() => onResolver(r, !r.resolvida))}>
            {r.resolvida ? 'Reabrir' : 'Marcar como resolvida'}
          </button>
          <button type="button" className="btn cheio" disabled={enviando} onClick={onEditar}>Editar</button>
          {onExcluir && <button type="button" className="btn cheio" disabled={enviando} onClick={() => setConfirmando(true)}>Excluir</button>}
        </div>
      )}
    </Folha>
  )
}

function FolhaFormRestricao({ titulo, eap, responsaveis, inicial, onSalvar, onFechar }) {
  const [dados, setDados] = useState(inicial)
  const [tocados, setTocados] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState(null)
  const travado = useRef(false)
  const erros = errosDaRestricao(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]
  const atividades = montarArvore(eap)

  async function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ atividade_id: true, descricao: true, tipo: true, prazo: true, responsavel: true })
    if (Object.keys(erros).length > 0) return
    travado.current = true
    setEnviando(true)
    setErroServidor(null)
    const erro = await onSalvar(dados)
    travado.current = false
    setEnviando(false)
    if (erro) setErroServidor(`Não salvou: ${erro}`)
  }

  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {erroServidor && <div className="faixa crit" role="alert"><span>{erroServidor}</span></div>}
        <div className="campo">
          <label className="rotulo" htmlFor="rest-ativ">Atividade impedida</label>
          <select id="rest-ativ" className="campo-claro" value={dados.atividade_id} aria-invalid={Boolean(mostrar('atividade_id'))}
            onChange={(e) => { mudar('atividade_id', e.target.value); tocar('atividade_id') }} onBlur={() => tocar('atividade_id')}>
            <option value="">Escolha…</option>
            {atividades.map((o) => <option key={o.id} value={o.id}>{'\u00a0\u00a0'.repeat(o.nivel)}{o.codigo} · {o.titulo}</option>)}
          </select>
          {mostrar('atividade_id') && <span className="erro-campo">{erros.atividade_id}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="rest-desc">O que está impedindo</label>
          <input id="rest-desc" className="campo-claro" autoComplete="off" maxLength={DESCRICAO_MAXIMA}
            placeholder="ex.: Tomadas 20 A não chegaram" value={dados.descricao} aria-invalid={Boolean(mostrar('descricao'))}
            onChange={(e) => mudar('descricao', e.target.value)} onBlur={() => tocar('descricao')} />
          {mostrar('descricao') && <span className="erro-campo">{erros.descricao}</span>}
        </div>
        <div className="campo">
          <span className="rotulo" id="rest-tipo">Tipo</span>
          <div className="botoes-escolha tipos-restricao" role="group" aria-labelledby="rest-tipo">
            {TIPOS_RESTRICAO.map((t) => (
              <button key={t} type="button" className={classeDoTipo(t)} aria-pressed={dados.tipo === t}
                onClick={() => { mudar('tipo', t); tocar('tipo') }}><IconeDoTipo tipo={t} />{t}</button>
            ))}
          </div>
          {mostrar('tipo') && <span className="erro-campo">{erros.tipo}</span>}
        </div>
        <div className="datas-lado">
          <div className="campo">
            <label className="rotulo" htmlFor="rest-prazo">Resolver até</label>
            <input id="rest-prazo" type="date" className="campo-claro" value={dados.prazo} aria-invalid={Boolean(mostrar('prazo'))}
              onChange={(e) => { mudar('prazo', e.target.value); tocar('prazo') }} onBlur={() => tocar('prazo')} />
            {mostrar('prazo') && <span className="erro-campo">{erros.prazo}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="rest-resp">Quem resolve</label>
            <input id="rest-resp" className="campo-claro" autoComplete="off" list="rest-resp-lista" maxLength={80}
              value={dados.responsavel} aria-invalid={Boolean(mostrar('responsavel'))}
              onChange={(e) => mudar('responsavel', e.target.value)} onBlur={() => tocar('responsavel')} />
            <datalist id="rest-resp-lista">{responsaveis.map((r) => <option key={r} value={r} />)}</datalist>
            {mostrar('responsavel') && <span className="erro-campo">{erros.responsavel}</span>}
          </div>
        </div>
        {!inicial.id && <p className="dica-campo">Ela entra na semana em que a atividade começa (ou nesta, se já começou). Depois, mude pelas setas.</p>}
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>
            {enviando ? 'Salvando…' : inicial.id ? 'Salvar restrição' : 'Criar restrição'}
          </button>
        </div>
      </form>
    </Folha>
  )
}

// ── Curto prazo, ainda não refeita: a lista da semana de antes ──
function SemanaAtual({ atividades }) {
  if (atividades.length === 0) {
    return <Vazio icone="semana" titulo="Nenhuma atividade planejada para esta semana" texto="O Kanban da semana, lido da EAP, entra numa próxima etapa." />
  }
  return (
    <>
      <div className="faixa info"><span>Por enquanto, a lista da semana de antes. O Kanban com PPC, lido da EAP, entra numa próxima etapa.</span></div>
      <Bloco titulo={`${atividades.filter((a) => a.situacao === 'Concluída').length} de ${atividades.length} concluídas`}>
        {atividades.map((a) => (
          <div key={a.id} className={`linha-item ${a.situacao === 'Não feita' ? 'critica' : ''}`}>
            <div className="corpo">
              <div className="titulo">{a.descricao}</div>
              <div className="meta">
                <span>{a.dia_previsto ? `${diaDaSemana(a.dia_previsto)} ${dataCurta(a.dia_previsto)}` : 'sem dia'}</span>
                {a.servico_item && <span>serviço {a.servico_item}</span>}
                {a.responsavel && <span>{a.responsavel}</span>}
                {a.motivo && <span>motivo: {a.motivo}</span>}
              </div>
            </div>
            <Etiqueta lista="atividade" valor={a.situacao} />
          </div>
        ))}
      </Bloco>
    </>
  )
}
