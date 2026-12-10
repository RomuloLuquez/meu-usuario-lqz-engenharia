// Campo de foto da Qualidade: abre a câmera no celular; prévia local, sem upload por enquanto.
import { Icon } from '../components'

export function CampoFoto({ id, rotulo, url, onMudar, erro }) {
  return (
    <div className="campo">
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      {url && <img className="foto-previa" src={url} alt={`Prévia: ${rotulo.toLowerCase()}`} />}
      <label className={`btn cheio foto-botao ${erro ? 'com-erro' : ''}`} htmlFor={id}>
        <Icon nome="camera" />{url ? 'Tirar outra foto' : 'Tirar foto'}
      </label>
      <input id={id} className="foto-input" type="file" accept="image/*" capture="environment"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onMudar(URL.createObjectURL(f)) }} />
      {erro && <span className="erro-campo">{erro}</span>}
      <span className="dica-campo">Por enquanto a foto fica só nesta sessão; passa a ser guardada quando o banco for ligado.</span>
    </div>
  )
}
