import CopyText from './CopyText'
import { checklistText } from '../utils/checklist'

export default function Checklist({ materials }) {
  const text = checklistText(materials)
  if (!materials.tasks.length) return <p>{text}</p>
  return <CopyText text={text} label="Copiar para WhatsApp" success="Mensagem copiada! Cole no WhatsApp."/>
}
