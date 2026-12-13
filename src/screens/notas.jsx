// Notas fiscais da obra escolhida: lista e detalhe.
import { useState } from 'react'
import { listarNotas, buscarNota } from '../lib/dados'
import { SITUACOES_NOTA } from '../lib/situacoes'
import { dataBR, reais, arredondar } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Carregando, Erro, Vazio, Icon } from '../components'
import { useCarga } from '../components/useCarga'

export function Notas({ goto }) {
  const [filtro, setFiltro] = useState('Todas')
  const { data, erro, carregando } = useCarga(() => listarNotas())
  const cabecalho = (
    <Cabecalho titulo="Notas fiscais"
      acao={<button type="button" className="acao-topo" onClick={() => goto('nova-nota')}><Icon nome="mais1" /> Nota</button>}>
      <Abas abas={['Todas', ...SITUACOES_NOTA]} atual={filtro} onTrocar={setFiltro} rotulo="Filtrar por situação" />
    </Cabecalho>
  )
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  const lista = filtro === 'Todas' ? data : data.filter((n) => n.situacao === filtro)
  return (
    <>
      {cabecalho}
      <div className="miolo">
        {data.length === 0
          ? <Vazio icone="nota" titulo="Nenhuma nota cadastrada" texto="Toque em + Nota quando chegar a próxima." />
          : lista.length === 0
            ? <Vazio icone="nota" titulo={`Nenhuma nota “${filtro}”`} texto="Troque o filtro acima para ver as outras." />
            : (
              <Bloco titulo={`${lista.length} nota${lista.length > 1 ? 's' : ''}`}>
                {lista.map((n) => (
                  <button key={n.id} type="button" className="linha-item" onClick={() => goto('nota', { id: n.id })}>
                    <div className="corpo">
                      <div className="titulo">Nota {n.numero} · {n.fornecedor_nome}</div>
                      <div className="meta"><span>emitida {dataBR(n.data_emissao)}</span>{n.recebida_por && <span>{n.recebida_por}</span>}</div>
                      <div className="etiquetas"><Etiqueta lista="nota" valor={n.situacao} /></div>
                    </div>
                    <div className="num-dir">{reais(n.valor)}{n.situacao === 'Parcial' && <small>falta {reais(n.falta)}</small>}</div>
                  </button>
                ))}
                <div className="rodape-soma"><span>Total</span><span>{reais(arredondar(lista.reduce((s, n) => s + n.valor, 0)))}</span></div>
              </Bloco>
            )}
      </div>
    </>
  )
}

export function Nota({ id, goto }) {
  const { data: n, erro, carregando } = useCarga(() => buscarNota(id))
  const voltar = () => goto('notas')
  if (carregando) return <><Cabecalho titulo="Nota fiscal" onVoltar={voltar} /><Carregando /></>
  if (erro) return <><Cabecalho titulo="Nota fiscal" onVoltar={voltar} /><Erro texto={erro} /></>
  return (
    <>
      <Cabecalho titulo={`Nota ${n.numero}`} sub={`${n.fornecedor_nome}, emitida em ${dataBR(n.data_emissao)}`} onVoltar={voltar} />
      <div className="miolo">
        <Bloco titulo="Dados" direita={<Etiqueta lista="nota" valor={n.situacao} />}>
          <div className="ficha">
            <div><span className="rotulo">Valor total</span><b>{reais(n.valor)}</b></div>
            <div><span className="rotulo">Falta vincular</span><b>{reais(n.falta)}</b></div>
            <div><span className="rotulo">Recebida por</span><b>{n.recebida_por ?? '—'}</b></div>
            <div><span className="rotulo">Arquivo</span><b>{n.arquivo_caminho?.split('/').pop() ?? '—'}</b></div>
          </div>
        </Bloco>
        <Bloco titulo="Pagamentos vinculados">
          {n.vinculos.length === 0
            ? <div className="bloco-corpo">Nenhum pagamento vinculado ainda.</div>
            : n.vinculos.map((v) => (
              <div key={v.id} className="linha-item">
                <div className="corpo"><div className="titulo">{v.rotulo}</div><div className="meta"><span>pago {dataBR(v.data)}</span></div></div>
                <div className="num-dir">{reais(v.valor)}</div>
              </div>
            ))}
        </Bloco>
        <p className="nota-rodape">Editar, excluir e desfazer vínculo entram no módulo Financeiro.</p>
      </div>
    </>
  )
}
