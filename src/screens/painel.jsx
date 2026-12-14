// Painel do dia — tela inicial do Gestor. Mostra SÓ a obra escolhida.
// Para ver as obras lado a lado existe a tela Comparativo das obras.
import { pode, telaPermitida, moduloVisivel } from '../lib/permissoes'
import { resumoDoPainel, buscarObraAtual } from '../lib/dados'
import { dataPorExtenso, dataCurta, hojeIso, reais, segundaDaSemana } from '../lib/formato'
import { Cabecalho, Numero, Bloco, Etiqueta, Carregando, Erro, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'

export function Painel({ goto, perfil }) {
  const hoje = hojeIso()
  const { data, erro, carregando } = useCarga(() => juntar({
    resumo: resumoDoPainel(segundaDaSemana(hoje)),
    obra: buscarObraAtual(),
  }))

  const cabecalho = (
    <Cabecalho titulo="Painel do dia" sub={dataPorExtenso(hoje)}
      acao={telaPermitida(perfil, 'comparativo') && <button type="button" className="acao-topo" onClick={() => goto('comparativo')}><Icon nome="comparar" /> Comparar obras</button>} />
  )
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  const r = data.resumo
  const c = r.conciliacao
  // Sem o módulo Diário, o banco não devolve o diário: não dá para dizer que falta.
  const veDiario = moduloVisivel(perfil, 'diario')
  const veEquipamentos = moduloVisivel(perfil, 'equipamentos')
  const vePlanejamento = moduloVisivel(perfil, 'planejamento')
  const pendencias = []
  if (veDiario && !r.diario) pendencias.push({ chave: 'diario', texto: 'Diário de hoje não lançado', cor: 'crit', tela: 'diario-hoje' })
  if (veEquipamentos) r.alertasLocacao.forEach((e) => pendencias.push({
    chave: e.id, tela: 'equipamentos',
    texto: `${e.nome}: ${e.alerta === 'vencida' ? 'devolução venceu' : 'devolver até'} ${dataCurta(e.devolver_ate)}`,
    cor: e.alerta === 'vencida' ? 'crit' : 'aten',
  }))
  if (vePlanejamento) r.naoFeitas.forEach((a) => pendencias.push({ chave: a.id, texto: `Não feita: ${a.descricao}${a.motivo ? ` (${a.motivo})` : ''}`, cor: 'crit', tela: 'planejamento', params: { aba: 'Curto prazo' } }))
  const temConciliacao = c.pagamentosSemNota + c.notasSemPagamento > 0

  return (
    <>
      {cabecalho}
      <div className="miolo">
        {data.obra.situacao !== 'Em andamento' && (
          <div className="faixa info">Esta obra está <b>{data.obra.situacao}</b>.</div>
        )}
        {pode('conciliacao.ver', perfil) && <button type="button" className={`faixa ${temConciliacao ? 'crit' : ''}`} onClick={() => goto('conciliacao')}>
          <Icon nome="concilia" />
          {temConciliacao ? (
            <span>
              Pagamentos sem nota: <b>{c.pagamentosSemNota} ({reais(c.valorPagamentosSemNota)})</b>
              <br />Notas sem pagamento: <b>{c.notasSemPagamento} ({reais(c.valorNotasSemPagamento)})</b>
            </span>
          ) : <span>Conciliação em dia nesta obra.</span>}
        </button>}

        <div className="numeros" style={{ marginTop: 12 }}>
          {veDiario && <>
          <Numero rotulo="Diário de hoje" valor={r.diario ? 'Lançado' : 'Falta'} cor={r.diario ? 'ok' : 'crit'}
            extra={r.diario ? r.diario.clima : 'toque para lançar'} onClick={() => goto('diario-hoje')} />
          <Numero rotulo="Efetivo hoje" valor={r.efetivo ?? '—'} cor="info"
            extra={r.diario ? `${r.diario.efetivo_proprio} próprios + ${r.diario.efetivo_terceiros} terceiros` : 'sem diário'} />
          </>}
          {veEquipamentos && <Numero rotulo="Equipamentos" valor={r.equipamentosNaObra}
            cor={r.alertasLocacao.some((e) => e.alerta === 'vencida') ? 'crit' : r.alertasLocacao.length ? 'aten' : ''}
            extra={r.alertasLocacao.length ? `${r.alertasLocacao.length} ${r.alertasLocacao.length > 1 ? "locações" : "locação"} com alerta` : `${r.equipamentosEmUso} em uso`}
            onClick={() => goto('equipamentos')} />}
          {vePlanejamento && <Numero rotulo="Semana" valor={`${r.semanaFeitas}/${r.semanaTotal}`} cor={r.naoFeitas.length ? 'crit' : 'ok'}
            extra={r.naoFeitas.length ? `${r.naoFeitas.length} não feita` : 'atividades concluídas'} onClick={() => goto('planejamento', { aba: 'Curto prazo' })} />}
        </div>

        <div className="dois">
          <Bloco titulo="Pendências de hoje" direita={<Etiqueta cor={pendencias.length ? 'crit' : 'ok'}>{pendencias.length || 'Em dia'}</Etiqueta>}>
            {pendencias.length === 0
              ? <div className="bloco-corpo">Nada pendente nesta obra hoje.</div>
              : pendencias.map((p) => (
                <button key={p.chave} type="button" className={`linha-item ${p.cor === 'crit' ? 'critica' : ''}`} onClick={() => goto(p.tela, p.params)}>
                  <div className="corpo"><div className="titulo">{p.texto}</div></div>
                  <Etiqueta cor={p.cor}>{p.cor === 'crit' ? 'Resolver' : 'Atenção'}</Etiqueta>
                </button>
              ))}
          </Bloco>
          <Bloco titulo="Avanço da obra">
            <div className="bloco-corpo">
              <div className="grande-numero">{r.avanco}%</div>
              <div className="barra-avanco grande"><i style={{ width: `${r.avanco}%` }} /></div>
              <p className="nota-rodape">Calculado pelo % realizado do cronograma, pesado pelo preço dos serviços.</p>
            </div>
          </Bloco>
        </div>
      </div>
    </>
  )
}
