// Diários anteriores da obra escolhida, e o Dia (um diário aberto).
import { useState } from 'react'
import { listarDiarios, buscarDiarioDoDia, liberarFotoAoCliente, apagarFoto } from '../lib/dados'
import { pode } from '../lib/permissoes'
import { Foto } from '../components/fotos'
import { dataBR, dataPorExtenso } from '../lib/formato'
import { Cabecalho, Bloco, Etiqueta, Carregando, Erro, Vazio } from '../components'
import { useCarga } from '../components/useCarga'

export function Diarios({ goto }) {
  const { data, erro, carregando } = useCarga(() => listarDiarios())
  const cabecalho = <Cabecalho titulo="Diários" />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>
  return (
    <>
      {cabecalho}
      <div className="miolo">
        {data.length === 0
          ? <Vazio icone="diario" titulo="Nenhum diário lançado ainda" />
          : (
            <Bloco titulo={`${data.length} dias lançados`}>
              {data.map((d) => (
                <button key={d.id} type="button" className="linha-item" onClick={() => goto('dia', { id: d.id, data: d.data })}>
                  <div className="corpo">
                    <div className="titulo">{dataBR(d.data)} · {d.atividades}</div>
                    <div className="meta"><span>{d.clima}</span><span>{d.autor_nome}</span><span>{d.fotos} foto{d.fotos === 1 ? '' : 's'}</span></div>
                    {d.ocorrencias && <div className="etiquetas"><Etiqueta cor="aten">{d.ocorrencias}</Etiqueta></div>}
                  </div>
                  <div className="num-dir">{d.efetivo_proprio + d.efetivo_terceiros}<small>efetivo</small></div>
                </button>
              ))}
            </Bloco>
          )}
      </div>
    </>
  )
}

export function Dia({ goto, params, perfil, avisar }) {
  const data = params?.data
  const { data: d, erro, carregando, recarregar } = useCarga(() => buscarDiarioDoDia(data))
  const [mexendo, setMexendo] = useState(null)
  const podeLiberar = pode('fotos.liberar_cliente', perfil)
  const podeApagar = pode('fotos.apagar', perfil)

  async function mexer(foto, acao) {
    setMexendo(foto.id)
    const { erro: e } = acao === 'apagar' ? await apagarFoto(foto) : await liberarFotoAoCliente(foto.id, !foto.visivel_cliente)
    setMexendo(null)
    if (e) { avisar(e); return }
    avisar(acao === 'apagar' ? 'Foto apagada' : foto.visivel_cliente ? 'Foto escondida do cliente' : 'Foto liberada ao cliente')
    recarregar()
  }
  const voltar = () => goto('diarios')
  if (carregando) return <><Cabecalho titulo="Dia" onVoltar={voltar} /><Carregando /></>
  if (erro || !d) return <><Cabecalho titulo="Dia" onVoltar={voltar} /><Erro texto={erro ?? 'Diário não encontrado nesta obra.'} /></>
  return (
    <>
      <Cabecalho titulo={dataPorExtenso(d.data)} sub={`Diário do dia, ${d.clima.toLowerCase()}`} onVoltar={voltar} />
      <div className="miolo">
        <Bloco titulo="O dia">
          <div className="ficha">
            <div><span className="rotulo">Efetivo próprio</span><b>{d.efetivo_proprio}</b></div>
            <div><span className="rotulo">Efetivo terceiros</span><b>{d.efetivo_terceiros}</b></div>
            <div><span className="rotulo">Atividades</span><b>{d.atividades}</b></div>
            <div><span className="rotulo">Ocorrências</span><b>{d.ocorrencias ?? '—'}</b></div>
          </div>
        </Bloco>
        <Bloco titulo="Fotos">
          <div className="bloco-corpo">
            {d.fotos.length === 0 ? 'Nenhuma foto neste dia.' : (
              <div className="fotos">
                {d.fotos.map((f) => (
                  <div key={f.id} className="foto-com-acoes">
                    <Foto foto={f} legenda={`${f.legenda ?? 'Foto'}${f.visivel_cliente ? ' · cliente vê' : ' · oculta ao cliente'}`} />
                    {(podeLiberar || podeApagar) && (
                      <div className="foto-acoes">
                        {podeLiberar && <button type="button" className="btn pequeno" disabled={mexendo === f.id} onClick={() => mexer(f, 'liberar')}>{f.visivel_cliente ? 'Esconder do cliente' : 'Liberar ao cliente'}</button>}
                        {podeApagar && <button type="button" className="btn pequeno" disabled={mexendo === f.id} onClick={() => window.confirm('Apagar esta foto? Não dá para desfazer.') && mexer(f, 'apagar')}>Apagar</button>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Bloco>
      </div>
    </>
  )
}
