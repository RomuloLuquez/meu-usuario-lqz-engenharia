// Minha obra e Fotos — o que o Cliente vê: % de avanço e fotos visíveis.
// Nenhum valor, nenhum texto de diário, nenhum cronograma.
import { useObra } from '../lib/ObraContext'
import { listarFotos } from '../lib/dados'
import { Foto } from '../components/fotos'
import { dataBR, dataCurta } from '../lib/formato'
import { Cabecalho, Bloco, Etiqueta, Carregando, Erro, Vazio } from '../components'
import { useCarga } from '../components/useCarga'

export function MinhaObra({ goto }) {
  const { obra } = useObra()
  const { data, erro, carregando } = useCarga(() => listarFotos({ soVisiveisAoCliente: true }))
  return (
    <>
      <Cabecalho titulo="Minha obra" />
      <div className="miolo">
        <Bloco titulo="Avanço da obra" direita={<Etiqueta lista="obra" valor={obra.situacao} />}>
          <div className="bloco-corpo">
            <div className="grande-numero">{obra.percentual_avanco}%</div>
            <div className="barra-avanco grande"><i style={{ width: `${obra.percentual_avanco}%` }} /></div>
            <div className="ficha" style={{ padding: '14px 0 0' }}>
              <div><span className="rotulo">Início</span><b>{dataBR(obra.data_inicio)}</b></div>
              <div><span className="rotulo">Previsão de entrega</span><b>{dataBR(obra.data_prevista_termino)}</b></div>
            </div>
          </div>
        </Bloco>
        {carregando ? <Carregando /> : erro ? <Erro texto={erro} /> : data.length === 0
          ? <Vazio icone="fotos" titulo="A obra ainda não tem fotos" texto="Elas aparecem aqui conforme a obra avança." />
          : (
            <Bloco titulo="Fotos recentes" direita={<button type="button" className="btn pequeno" onClick={() => goto('fotos')}>Ver todas</button>}>
              <div className="bloco-corpo"><GradeDeFotos fotos={data.slice(0, 12)} /></div>
            </Bloco>
          )}
      </div>
    </>
  )
}

export function Fotos() {
  const { data, erro, carregando } = useCarga(() => listarFotos({ soVisiveisAoCliente: true }))
  const cabecalho = <Cabecalho titulo="Fotos" />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>
  return (
    <>
      {cabecalho}
      <div className="miolo">
        {data.length === 0
          ? <Vazio icone="fotos" titulo="A obra ainda não tem fotos" texto="Elas aparecem aqui conforme a obra avança." />
          : <Bloco titulo={`${data.length} fotos`}><div className="bloco-corpo"><GradeDeFotos fotos={data} /></div></Bloco>}
      </div>
    </>
  )
}

function GradeDeFotos({ fotos }) {
  return (
    <div className="fotos">
      {fotos.map((f) => <Foto key={f.id} foto={f} legenda={`${dataCurta(f.data)} · ${f.legenda ?? 'Foto'}`} />)}
    </div>
  )
}
