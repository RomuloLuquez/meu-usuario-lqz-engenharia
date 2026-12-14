// Campos de foto da Qualidade: abrem a câmera no celular, reduzem a foto no aparelho e mostram a prévia.
// A prévia (endereço local) vai para a camada de dados, que envia ao bucket ao salvar.
import { useState } from 'react'
import { Icon } from '../components'
import { reduzirFoto } from '../components/fotos'
import { FOTO_TAMANHO_MAXIMO } from '../lib/diario'

// Reduz cada arquivo escolhido. Devolve as prévias e o primeiro problema (se houve).
async function prepararFotos(arquivos) {
  const previas = []
  for (const arquivo of arquivos) {
    let reduzida
    try {
      reduzida = await reduzirFoto(arquivo)
    } catch {
      return { previas, erro: 'Não consegui abrir esta foto. Tire de novo pela câmera.' }
    }
    if (reduzida.size > FOTO_TAMANHO_MAXIMO) return { previas, erro: 'A foto ficou grande demais. Tente outra.' }
    previas.push(URL.createObjectURL(reduzida))
  }
  return { previas, erro: null }
}

export function CampoFoto({ id, rotulo, url, onMudar, erro }) {
  const [problema, setProblema] = useState(null)
  const [preparando, setPreparando] = useState(false)

  async function escolheu(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // a mesma foto pode ser escolhida de novo
    if (!arquivo) return
    setPreparando(true)
    const { previas, erro: falhou } = await prepararFotos([arquivo])
    setPreparando(false)
    setProblema(falhou)
    if (previas[0]) onMudar(previas[0])
  }

  const aviso = problema ?? erro
  return (
    <div className="campo">
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      {url && <img className="foto-previa" src={url} alt={`Prévia: ${rotulo.toLowerCase()}`} />}
      <label className={`btn cheio foto-botao ${aviso ? 'com-erro' : ''}`} htmlFor={id}>
        <Icon nome="camera" />{preparando ? 'Preparando a foto…' : url ? 'Tirar outra foto' : 'Tirar foto'}
      </label>
      <input id={id} className="foto-input" type="file" accept="image/*" capture="environment" disabled={preparando} onChange={escolheu} />
      {aviso && <span className="erro-campo">{aviso}</span>}
    </div>
  )
}

export function CampoFotos({ id, fotos, onMudar }) {
  const [problema, setProblema] = useState(null)
  const [preparando, setPreparando] = useState(false)

  async function escolheu(e) {
    const arquivos = [...(e.target.files ?? [])]
    e.target.value = ''
    if (!arquivos.length) return
    setPreparando(true)
    const { previas, erro } = await prepararFotos(arquivos)
    setPreparando(false)
    setProblema(erro)
    if (previas.length) onMudar([...fotos, ...previas])
  }

  return (
    <div className="campo">
      <span className="rotulo">Fotos</span>
      {fotos.length > 0 && (
        <div className="fotos">
          {fotos.map((f, n) => (
            <div key={f} className="foto">
              <img src={f} alt={`Foto ${n + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button type="button" className="tirar-foto" aria-label={`Tirar a foto ${n + 1}`} onClick={() => onMudar(fotos.filter((x) => x !== f))}>×</button>
            </div>
          ))}
        </div>
      )}
      <label className="btn cheio foto-botao" htmlFor={id}>
        <Icon nome="camera" />{preparando ? 'Preparando as fotos…' : fotos.length ? 'Mais uma foto' : 'Tirar foto'}
      </label>
      <input id={id} className="foto-input" type="file" accept="image/*" capture="environment" multiple disabled={preparando} onChange={escolheu} />
      {problema && <span className="erro-campo">{problema}</span>}
    </div>
  )
}
