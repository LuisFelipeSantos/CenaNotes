import { parseMeeting } from '../utils/meetingParser'

export async function loadTemplates() {
  const response = await fetch('/api/generate/templates', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  })
  if (!response.ok) throw new Error()
  return response.json()
}

export async function generateMaterials(meeting, mode) {
  if (mode === 'local') return parseMeeting(meeting)
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(meeting),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}
