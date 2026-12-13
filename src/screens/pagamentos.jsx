// Pagamentos da obra escolhida: lista e detalhe.
import { useState } from 'react'
import { listarPagamentos, buscarPagamento } from '../lib/dados'
import { SITUACOES_PAGAMENTO } from '../lib/situacoes'
import { dataBR, reais, arredondar } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Carregando, Erro, Vazio, Icon } from '../components'
import { useCarga } from '../components/useCarga'

export function Pagamentos({ goto }) {
  const [filtro, setFiltro] = useState('Todos')
  const { data, erro, carregando } = useCarga(() => listarPagamentos())
  const cabecalho = (
    <Cabecalho titulo="Pagamentos"
      acao={<button type="button" className="acao-topo" onClick={() => goto('novo-pagamento')}><Icon nome="mais1" /> Pagamento</button>}>
      <Abas abas={['Todos', ...SITUACOES_PAGAMENTO]} atual={filtro} onTrocar={setFiltro} rotulo="Filtrar por situação" />
    </Cabecalho>
  )
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  const lista = filtro === 'Todos' ? data : data.filter((p) => p.situacao === filtro)
  return (
    <>
      {cabecalho}
      <div className="miolo">
        {data.length === 0
          ? <Vazio icone="pagamento" titulo="Nenhum pagamento lançado" texto="Toque em + Pagamento para subir o primeiro comprovante." />
          : lista.length === 0
            ? <Vazio icone="pagamento" titulo={`Nenhum pagamento “${filtro}”`} texto="Troque o filtro acima para ver os outros." />
            : (
              <Bloco titulo={`${lista.length} pagamento${lista.length > 1 ? 's' : ''}`}>
                {lista.map((p) => (
                  <button key={p.id} type="button" className="linha-item" onClick={() => goto('pagamento', { id: p.id })}>
                    <div className="corpo">
                      <div className="titulo">{p.fornecedor_nome}</div>
                      <div className="meta"><span>{dataBR(p.data_pagamento)}</span><span>{p.forma}</span><span>{p.categoria}</span></div>
                      <div className="etiquetas"><Etiqueta lista="pagamento" valor={p.situacao} /></div>
                    </div>
                    <div className="num-dir">{reais(p.valor)}{p.situacao === 'Parcial' && <small>falta {reais(p.falta)}</small>}</div>
                  </button>
                ))}
                <div className="rodape-soma"><span>Total</span><span>{reais(arredondar(lista.reduce((s, p) => s + p.valor, 0)))}</span></div>
              </Bloco>
            )}
      </div>
    </>
  )
}

export function Pagamento({ id, goto }) {
  const { data: p, erro, carregando } = useCarga(() => buscarPagamento(id))
  const voltar = () => goto('pagamentos')
  if (carregando) return <><Cabecalho titulo="Pagamento" onVoltar={voltar} /><Carregando /></>
  if (erro) return <><Cabecalho titulo="Pagamento" onVoltar={voltar} /><Erro texto={erro} /></>
  return (
    <>
      <Cabecalho titulo={p.fornecedor_nome} sub={`Pagamento de ${dataBR(p.data_pagamento)}`} onVoltar={voltar} />
      <div className="miolo">
        <Bloco titulo="Dados" direita={<Etiqueta lista="pagamento" valor={p.situacao} />}>
          <div className="ficha">
            <div><span className="rotulo">Valor</span><b>{reais(p.valor)}</b></div>
            <div><span className="rotulo">Falta vincular</span><b>{reais(p.falta)}</b></div>
            <div><span className="rotulo">Forma</span><b>{p.forma}</b></div>
            <div><span className="rotulo">Categoria</span><b>{p.categoria}</b></div>
            <div><span className="rotulo">Descrição</span><b>{p.descricao ?? '—'}</b></div>
            <div><span className="rotulo">Comprovante</span><b>{p.comprovante_caminho?.split('/').pop() ?? '—'}</b></div>
            {p.dispensa_motivo && <div><span className="rotulo">Motivo da dispensa</span><b>{p.dispensa_motivo}</b></div>}
          </div>
        </Bloco>
        <Bloco titulo="Notas vinculadas">
          {p.vinculos.length === 0
            ? <div className="bloco-corpo">Nenhuma nota vinculada ainda.</div>
            : p.vinculos.map((v) => (
              <div key={v.id} className="linha-item">
                <div className="corpo"><div className="titulo">{v.rotulo}</div><div className="meta"><span>emitida {dataBR(v.data)}</span></div></div>
                <div className="num-dir">{reais(v.valor)}</div>
              </div>
            ))}
        </Bloco>
        <p className="nota-rodape">Editar, excluir e desfazer vínculo entram no módulo Financeiro.</p>
      </div>
    </>
  )
}
