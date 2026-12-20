import test from 'node:test'
import assert from 'node:assert/strict'
import { CONTACT_EMAIL, submitCorrection } from '../lib/contact.js'
import { MEMBERSHIP_RECOVERY_NOTICE } from '../lib/membership-offer.js'

test('recovery and correction share an inbox', () => {
  assert.ok(MEMBERSHIP_RECOVERY_NOTICE.includes(CONTACT_EMAIL))
})

test('only explicit confirmation counts as sent', async () => {
  const body = new FormData()
  body.append('issue', 'Test')
  for (const send of [
    async () => new Response(''),
    async () => Response.json({}),
    async () => Response.json({ success: false }),
    async () => Response.json({ success: true }, { status: 500 }),
    async () => { throw new Error('offline') },
  ]) await assert.rejects(submitCorrection('/test', body, send))
  await submitCorrection('/test', body, async (url, options) => {
    assert.equal(url, '/test')
    assert.equal(options.body.get('issue'), 'Test')
    assert.equal(options.method, 'POST')
    return Response.json({ success: true })
  })
})
