// Diário de hoje — tela inicial do Engenheiro de Campo. Feita para o polegar.
// Abre no diário de hoje se ele já existe. Sem nenhum valor em reais.
import { useState } from 'react'
import { buscarDiarioDoDia, salvarDiario, enviarFoto, listarAtividadesDaSemana, mudarSituacaoDaAtividade } from '../lib/dados'
import { Foto, TirarFoto } from '../components/fotos'
import { CLIMAS } from '../lib/situacoes'
import { pode } from '../lib/permissoes'
import { dataPorExtenso, diaDaSemana, dataCurta, hojeIso, segundaDaSemana } from '../lib/formato'
import { Cabecalho, Bloco, Etiqueta, Carregando, Erro, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'

const ICONE_CLIMA = { Sol: 'sol', Nublado: 'nuvem', Chuva: 'chuva', 'Chuva forte': 'forte' }

export function DiarioDeHoje({ perfil, avisar }) {
  const hoje = hojeIso()
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    diario: buscarDiarioDoDia(hoje),
    atividades: listarAtividadesDaSemana(segundaDaSemana(hoje)),
  }))
  const cabecalho = <Cabecalho titulo="Diário de hoje" sub={dataPorExtenso(hoje)} />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>
  return (
    <>
      {cabecalho}
      <div className="miolo">
        <div className="dois">
          <Formulario diario={data.diario} hoje={hoje} perfil={perfil} avisar={avisar} aoSalvar={recarregar} />
          <AtividadesDaSemana atividades={data.atividades} avisar={avisar} aoMudar={recarregar} />
        </div>
      </div>
    </>
  )
}

function Formulario({ diario, hoje, perfil, avisar, aoSalvar }) {
  const [clima, setClima] = useState(diario?.clima ?? 'Sol')
  const [proprio, setProprio] = useState(diario?.efetivo_proprio ?? 0)
  const [terceiros, setTerceiros] = useState(diario?.efetivo_terceiros ?? 0)
  const [atividades, setAtividades] = useState(diario?.atividades ?? '')
  const [ocorrencias, setOcorrencias] = useState(diario?.ocorrencias ?? '')
  const [salvando, setSalvando] = useState(false)
  // Diário que outra pessoa lançou: o Usuário só lê. Quem garante é o banco; a tela só avisa antes.
  const podeSalvar = !diario || pode('diario.editar', perfil, diario.created_by)

  // A foto já chega reduzida; aqui só sobe e grava. Recarrega para ela aparecer.
  async function enviar(foto) {
    const { erro } = await enviarFoto({ foto, diarioId: diario.id, dia: hoje })
    if (erro) { avisar(erro); return }
    avisar('Foto enviada')
    aoSalvar()
  }

  async function salvar() {
    if (salvando) return
    setSalvando(true)
    const { erro } = await salvarDiario({
      id: diario?.id, data: hoje, clima, efetivo_proprio: proprio, efetivo_terceiros: terceiros, atividades, ocorrencias,
    })
    setSalvando(false)
    if (erro) { avisar(erro); return }
    avisar('Diário de hoje salvo')
    aoSalvar()
  }

  return (
    <Bloco titulo={diario ? 'Diário de hoje (já lançado)' : 'Lançar o dia'} direita={diario ? <Etiqueta cor="ok">Lançado</Etiqueta> : <Etiqueta cor="crit">Falta</Etiqueta>}>
      <div className="bloco-corpo">
        <div className="campo" style={{ marginTop: 0 }}>
          <span className="rotulo">Clima</span>
          <div className="botoes-escolha" role="group" aria-label="Clima">
            {CLIMAS.map((c) => (
              <button key={c} type="button" aria-pressed={clima === c} onClick={() => setClima(c)}><Icon nome={ICONE_CLIMA[c]} />{c}</button>
            ))}
          </div>
        </div>
        <div className="campo">
          <span className="rotulo">Efetivo</span>
          <div className="contadores">
            <Contador rotulo="Próprios" valor={proprio} onMudar={setProprio} />
            <Contador rotulo="Terceiros" valor={terceiros} onMudar={setTerceiros} />
          </div>
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="atividades">Atividades do dia</label>
          <textarea id="atividades" value={atividades} onChange={(e) => setAtividades(e.target.value)} placeholder="O que foi feito hoje" />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="ocorrencias">Ocorrências (se houver)</label>
          <textarea id="ocorrencias" value={ocorrencias} onChange={(e) => setOcorrencias(e.target.value)} placeholder="ex.: faltou areia" style={{ minHeight: 64 }} />
        </div>
        <div className="campo">
          <span className="rotulo">Fotos</span>
          <div className="fotos">
            {(diario?.fotos ?? []).map((f) => <Foto key={f.id} foto={f} />)}
            {pode('fotos.criar', perfil) && <TirarFoto diarioId={diario?.id} avisar={avisar} aoEscolher={enviar} />}
          </div>
        </div>
        {podeSalvar
          ? <div className="acoes"><button type="button" className="btn principal cheio" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar diário'}</button></div>
          : <p className="dica-campo">Este diário foi lançado por outra pessoa. Só quem lançou, o Gerente ou o Admin mestre podem mudar.</p>}
      </div>
    </Bloco>
  )
}

function Contador({ rotulo, valor, onMudar }) {
  return (
    <div className="contador">
      <span className="rotulo">{rotulo}</span>
      <div className="controle">
        <button type="button" aria-label={`Menos ${rotulo.toLowerCase()}`} onClick={() => onMudar(Math.max(0, valor - 1))}>−</button>
        <output aria-live="polite">{valor}</output>
        <button type="button" aria-label={`Mais ${rotulo.toLowerCase()}`} onClick={() => onMudar(valor + 1)}>+</button>
      </div>
    </div>
  )
}

function AtividadesDaSemana({ atividades, avisar, aoMudar }) {
  const [pedindoMotivo, setPedindoMotivo] = useState(null)
  const [motivo, setMotivo] = useState('')

  async function marcar(id, situacao, m) {
    const { erro } = await mudarSituacaoDaAtividade(id, situacao, m)
    if (erro) { avisar(erro); return }
    setPedindoMotivo(null); setMotivo('')
    aoMudar()
  }

  return (
    <Bloco titulo="Atividades desta semana">
      {atividades.length === 0 && <div className="bloco-corpo">Nenhuma atividade planejada para esta semana.</div>}
      {atividades.map((a) => (
        <div key={a.id} className="ativ">
          <div className="corpo">
            <div className="titulo">{a.descricao}</div>
            <div className="meta">{a.dia_previsto ? `${diaDaSemana(a.dia_previsto)} ${dataCurta(a.dia_previsto)}` : 'sem dia'}{a.responsavel ? ` · ${a.responsavel}` : ''}{a.motivo ? ` · ${a.motivo}` : ''}</div>
          </div>
          <div className="botoes">
            <button type="button" className="feita" aria-pressed={a.situacao === 'Concluída'} onClick={() => marcar(a.id, 'Concluída')}>Concluída</button>
            <button type="button" className="naofeita" aria-pressed={a.situacao === 'Não feita'} onClick={() => setPedindoMotivo(a.id)}>Não feita</button>
          </div>
          {pedindoMotivo === a.id && (
            <div style={{ display: 'flex', gap: 8, width: '100%', flexWrap: 'wrap' }}>
              <input aria-label="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Por que não foi feita?"
                style={{ flex: 1, minWidth: 180, minHeight: 44, padding: '0 12px', border: '1px solid var(--cinza)', borderRadius: 'var(--raio)' }} />
              <button type="button" className="btn pequeno escuro" onClick={() => marcar(a.id, 'Não feita', motivo)}>Salvar</button>
              <button type="button" className="btn pequeno" onClick={() => setPedindoMotivo(null)}>Cancelar</button>
            </div>
          )}
        </div>
      ))}
    </Bloco>
  )
}
