// Keep mail links together. The Web3Forms recipient is configured separately.
export const CONTACT_EMAIL = 'support@leafakatonga.org'

export async function submitCorrection(url, body, send = fetch) {
  const response = await send(url, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body,
    signal: globalThis.AbortSignal?.timeout?.(20000),
  })
  if (!response.ok || (await response.json())?.success !== true) {
    throw new Error('Correction was not confirmed')
  }
}
