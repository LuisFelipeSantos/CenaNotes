import { strToU8, zipSync } from 'fflate'

export function documents({ subject, sections, tasks, email }, done) {
  const summary = sections.map(([title, items]) =>
    title + '\n' + items.map(item => '- ' + item).join('\n'))
  const checklist = tasks.map((task, i) => (done[i] ? '[x] ' : '[ ] ') + task)
  return {
    'Materiais.txt': [subject, ...summary].join('\n\n'),
    'Checklist.txt': subject + '\n\n' + (checklist.join('\n') || 'Sem pendências registradas.'),
    'Email.txt': email,
  }
}

function downloadZip(folder, files) {
  const contents = {}
  for (const [name, text] of Object.entries(files)) {
    contents[folder + '/' + name] = strToU8(text)
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([zipSync(contents)], { type: 'application/zip' }))
  link.download = folder + '.zip'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

export function downloadMeeting(materials, done) {
  const date = new Date()
  const day = date.toLocaleDateString('sv-SE')
  const time = date.toTimeString().slice(0, 8).replaceAll(':', '-')
  const title = materials.subject.replace(/[<>:"/\\|?*]/g, '-').slice(0, 80).trim()
  const id = crypto.getRandomValues(new Uint32Array(1))[0].toString(16)
  const folder = [day, title, time, id].join(' - ')
  downloadZip(folder, documents(materials, done))
}
