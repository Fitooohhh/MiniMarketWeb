export const searchProductsByImage = async (image) => {
  const response = await fetch('/api/image-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'No se pudo buscar por imagen')
  return payload
}
