export const askAssistant = async ({ mode, question, profile, history = [] }) => {
  const response = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, question, profile, history }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'No se pudo consultar el asistente')
  return payload.answer
}
