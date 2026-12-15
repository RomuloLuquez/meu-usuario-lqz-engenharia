// Obras — o cadastro das obras (Gestor). Cada cartão é uma obra só:
// nenhum lançamento aparece aqui. Tocar numa obra escolhe ela e abre a ficha.
import { pode } from '../lib/permissoes'
import { useState } from 'react'
import { useObra } from '../lib/ObraContext'
import { SITUACOES_OBRA, TIPOS_OBRA } from '../lib/situacoes'
import { errosDaObra } from '../lib/obras'
import { criarObra } from '../lib/dados'
import { dataBR } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Vazio, Icon } from '../components'
import { Folha } from './materiais'

export function Obras({ goto, avisar, perfil, nova }) {
  const { obras, obraId, trocarObra, guardarObra } = useObra()
  const [filtro, setFiltro] = useState('Em andamento')
  const [criando, setCriando] = useState(Boolean(nova) && pode('obra.criar', perfil))
  const lista = obras.filter((o) => filtro === 'Todas' || o.situacao === filtro)

  function abrir(o) {
    trocarObra(o.id)
    goto('obra', { aba: 'Resumo' })
  }

  async function criar(dados) {
    const { data, erro } = await criarObra(dados, obras)
    if (erro) { avisar(erro); return false }
    guardarObra(data)
    setCriando(false)
    avisar(`Obra ${data.codigo} criada`)
    trocarObra(data.id)
    goto('obra', { aba: 'Resumo' })
    return true
  }

  return (
    <>
      <Cabecalho titulo="Obras" sub={`${obras.length} cadastrada${obras.length === 1 ? '' : 's'}`}
        acao={pode('obra.criar', perfil) && <button type="button" className="acao-topo" onClick={() => setCriando(true)}><Icon nome="mais1" /> Obra</button>}>
        <Abas abas={[...SITUACOES_OBRA, 'Todas']} atual={filtro} onTrocar={setFiltro} rotulo="Filtrar por situação" />
      </Cabecalho>
      <div className="miolo">
        {obras.length === 0
          ? (
            <Vazio titulo="Nenhuma obra cadastrada" texto={pode('obra.criar', perfil) ? 'Comece criando a primeira obra.' : 'Peça ao administrador para incluir você numa obra.'}>
              {pode('obra.criar', perfil) && <button type="button" className="btn principal" onClick={() => setCriando(true)}>Criar obra</button>}
            </Vazio>
          )
          : lista.length === 0
            ? <Vazio titulo={`Nenhuma obra ${filtro.toLowerCase()}`} texto="Troque o filtro acima para ver as outras." />
            : (
              <Bloco titulo="Toque numa obra para abrir">
                {lista.map((o) => (
                  <button key={o.id} type="button" className="linha-item" onClick={() => abrir(o)}
                    style={o.id === obraId ? { boxShadow: 'inset 4px 0 0 var(--musgo)' } : undefined}>
                    <div className="corpo">
                      <div className="titulo">{o.nome}</div>
                      <div className="meta"><span>{o.codigo}</span><span>{o.tipo}</span><span>{o.contratante}</span>{o.data_prevista_termino && <span>entrega {dataBR(o.data_prevista_termino)}</span>}</div>
                      <div className="etiquetas">
                        <Etiqueta lista="obra" valor={o.situacao} />
                        {o.id === obraId && <Etiqueta cor="info">Escolhida</Etiqueta>}
                      </div>
                      <div className="barra-avanco"><i style={{ width: `${o.percentual_avanco}%` }} /></div>
                    </div>
                    <div className="num-dir">{o.percentual_avanco}%<small>avanço</small></div>
                  </button>
                ))}
              </Bloco>
            )}
      </div>
      {criando && <FolhaObra titulo="Nova obra" outras={obras} onSalvar={criar} onFechar={() => setCriando(false)} />}
    </>
  )
}

const VAZIA = { codigo: '', nome: '', tipo: '', situacao: 'Em andamento', contratante: '', endereco: '', data_inicio: '', data_prevista_termino: '' }
const paraFormulario = (o) => Object.fromEntries(Object.keys(VAZIA).map((k) => [k, o?.[k] ?? VAZIA[k]]))

// Formulário da obra: o mesmo para criar e para editar (a ficha da obra usa para editar).
// `onSalvar(dados)` devolve true se gravou; `onApagar` só vem quando a pessoa pode apagar.
export function FolhaObra({ titulo, inicial, outras, onSalvar, onApagar, onFechar }) {
  const [dados, setDados] = useState(() => paraFormulario(inicial))
  const [tocados, setTocados] = useState({})
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const erros = errosDaObra(dados, { tipos: TIPOS_OBRA, situacoes: SITUACOES_OBRA, outras, idProprio: inicial?.id ?? null })
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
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
    if (enviando || !window.confirm(`Apagar a obra ${inicial.codigo}? Só dá para apagar obra sem nenhum lançamento, e quem estava nela sai da equipe. Não dá para desfazer.`)) return
    setEnviando(true)
    if (!(await onApagar())) setEnviando(false)
  }

  const texto = (campo, rotulo, extra = {}) => (
    <div className="campo">
      <label className="rotulo" htmlFor={`ob-${campo}`}>{rotulo}</label>
      <input id={`ob-${campo}`} className="campo-claro" value={dados[campo]} aria-invalid={Boolean(mostrar(campo))}
        onChange={(e) => mudar(campo, e.target.value)} onBlur={() => tocar(campo)} {...extra} />
      {mostrar(campo) && <span className="erro-campo">{erros[campo]}</span>}
    </div>
  )

  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {texto('codigo', 'Código', { placeholder: 'ex.: CASA01', autoFocus: !inicial, autoCapitalize: 'characters', autoComplete: 'off', maxLength: 20 })}
        {texto('nome', 'Nome da obra', { placeholder: 'ex.: Reforma da casa do Jardim' })}
        <div className="campo">
          <label className="rotulo" htmlFor="ob-tipo">Tipo</label>
          <select id="ob-tipo" className="campo-claro" value={dados.tipo} aria-invalid={Boolean(mostrar('tipo'))}
            onChange={(e) => { mudar('tipo', e.target.value); tocar('tipo') }} onBlur={() => tocar('tipo')}>
            <option value="">Escolha</option>
            {TIPOS_OBRA.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {mostrar('tipo') && <span className="erro-campo">{erros.tipo}</span>}
        </div>
        {texto('contratante', 'Cliente (contratante)', { placeholder: 'Quem contratou a obra' })}
        {texto('endereco', 'Endereço (opcional)')}
        {texto('data_inicio', 'Início (opcional)', { type: 'date' })}
        {texto('data_prevista_termino', 'Data-meta de entrega (opcional)', { type: 'date', min: dados.data_inicio || undefined })}
        {inicial && (
          <div className="campo">
            <label className="rotulo" htmlFor="ob-situacao">Situação</label>
            <select id="ob-situacao" className="campo-claro" value={dados.situacao} onChange={(e) => mudar('situacao', e.target.value)}>
              {SITUACOES_OBRA.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        )}
        {!inicial && <p className="nota-rodape">A obra nasce “Em andamento”. Depois de criada, o Admin mestre põe as pessoas nela na tela Equipe.</p>}
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : inicial ? 'Salvar' : 'Criar obra'}</button>
          {onApagar && <button type="button" className="btn fantasma" disabled={enviando} onClick={apagar}>Apagar obra</button>}
        </div>
      </form>
    </Folha>
  )
}
