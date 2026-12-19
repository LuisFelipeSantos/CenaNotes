const standard = `Assunto: {{assunto}}

Olá, {{destinatarios}}!

{{atividades}}

{{pendencias}}

{{proxima}}

{{gravacao}}

Fico à disposição para dúvidas.`

export function formatEmail(data, template = standard, signature = '') {
  const { subject, recipients, points, groups, recording } = data
  const context = data.context?.trim().replace(/^(segue o resumo\s*)+/i, '').replace(/[.!]+$/, '')
  const next = data.next?.trim().replace(/^pr[oó]xima (call|reuni[aã]o)\s*:?\s*/i, '')
  const pending = groups.filter(group => group.items.length)
  const blocks = pending.map(({ team, items }) =>
    (team || 'Responsável a definir') + ':\n- ' + items.join('\n- '))
  const fields = {
    assunto: subject,
    destinatarios: recipients || 'pessoal',
    contexto: context || 'da nossa reunião',
    comPendencias: pending.length ? ' e pendências' : '',
    aberturaPendencias: pending.length ? ' e as pendências que ficaram em aberto' : '',
    atividades: points.length ? 'O que foi feito:\n- ' + points.join('\n- ') : '',
    pendencias: pending.length ? 'Pendências:\n\n' + blocks.join('\n\n') : '',
    proxima: next ? 'Próxima call: ' + next : '',
    gravacao: recording ? 'Gravação da call: ' + recording : '',
    assinatura: signature,
  }
  return template.replace(/\{\{(\w+)\}\}/g, (token, name) =>
    Object.hasOwn(fields, name) ? fields[name] : token
  ).replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim()
}
