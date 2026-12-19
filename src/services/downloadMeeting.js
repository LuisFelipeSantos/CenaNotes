import { checklistText } from '../utils/checklist.js'
import { strToU8, zipSync } from 'fflate'

export function documents({ subject, sections, tasks, checklist, email, edits = {} }) {
  const summary = sections.map(([title, items]) =>
    title + '\n' + items.map(item => '- ' + item).join('\n'))
  return {
    'Materiais.txt': edits.Resumo ?? [subject, ...summary].join('\n\n'),
    'Checklist.txt': edits.Checklist ?? checklistText({ subject, tasks, checklist }),
    'Email.txt': edits['E-mail'] ?? email,
  }
}

// Bytes do ZIP: uma pasta com os arquivos de texto em UTF-8.
export function zipContents(folder, files) {
  const contents = {}
  for (const [name, text] of Object.entries(files)) {
    contents[folder + '/' + name] = strToU8(text)
  }
  return zipSync(contents)
}

function downloadZip(folder, files) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([zipContents(folder, files)], { type: 'application/zip' }))
  link.download = folder + '.zip'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

export function downloadMeeting(materials) {
  const date = new Date()
  const day = date.toLocaleDateString('sv-SE')
  const time = date.toTimeString().slice(0, 8).replaceAll(':', '-')
  const title = materials.subject.replace(/[<>:"/\\|?*]/g, '-').slice(0, 80).trim()
  const id = crypto.getRandomValues(new Uint32Array(1))[0].toString(16)
  const folder = [day, title, time, id].join(' - ')
  downloadZip(folder, documents(materials))
}
