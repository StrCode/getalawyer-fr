import { describe, expect, it } from 'vitest'
import { reportDefaults, reportPayload, reportSchema } from '~/lib/chat-report'

describe('reporting a chat', () => {
  it('starts with no reason and the block box ticked', () => {
    expect(reportDefaults()).toEqual({ reason: '', details: '', alsoBlock: true })
  })

  it('needs a reason', () => {
    const result = reportSchema.safeParse(reportDefaults())
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Choose what is wrong.')
  })

  it('needs words when it is something else', () => {
    const result = reportSchema.safeParse({ ...reportDefaults(), reason: 'other', details: ' ok ' })
    expect(result.error?.issues[0]).toMatchObject({ message: 'Tell us what happened.', path: ['details'] })
    expect(reportSchema.safeParse({ ...reportDefaults(), reason: 'spam' }).success).toBe(true)
  })

  it('sends trimmed words, and leaves them out when empty', () => {
    expect(reportPayload({ reason: 'scam', details: '  Asked for money  ', alsoBlock: false })).toEqual({ reason: 'scam', details: 'Asked for money', alsoBlock: false })
    expect(reportPayload({ reason: 'spam', details: '   ', alsoBlock: true })).toEqual({ reason: 'spam', alsoBlock: true })
  })
})
