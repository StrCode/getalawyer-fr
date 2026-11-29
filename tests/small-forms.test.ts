import { describe, expect, it } from 'vitest'
import { askQuestionSchema } from '~/lib/ask-question'
import { contactDefaults, contactMailto, contactSchema } from '~/lib/contact-form'
import { joinDetailsPayload, joinDetailsSchema } from '~/lib/join-details'

describe('the contact form', () => {
  it('needs a name, a topic and a message', () => {
    expect(contactSchema.safeParse(contactDefaults()).success).toBe(false)
    expect(contactSchema.safeParse({ name: 'Ada Obi', topic: 'other', message: 'I cannot sign in to my account.' }).success).toBe(false)
    expect(contactSchema.safeParse({ name: 'Ada Obi', topic: 'lawyer', message: 'Too short' }).success).toBe(false)
    expect(contactSchema.safeParse({ name: 'Ada Obi', topic: 'lawyer', message: 'I cannot sign in to my account.' }).success).toBe(true)
  })

  it('opens the message addressed to support, with the topic in the subject', () => {
    const href = contactMailto({ name: ' Ada Obi ', topic: 'lawyer', message: 'Billing question & more' }, 'help@example.test')
    expect(href.startsWith('mailto:help@example.test?subject=')).toBe(true)
    expect(decodeURIComponent(href)).toContain('[I am a lawyer (registration or billing)] Message from Ada Obi')
    expect(decodeURIComponent(href)).toContain('body=Billing question & more')
  })
})

describe('a question to a lawyer', () => {
  it('needs a few words, and has a limit', () => {
    expect(askQuestionSchema.safeParse({ question: '   hi   ' }).success).toBe(false)
    expect(askQuestionSchema.safeParse({ question: 'Can you help with a tenancy deposit?' }).success).toBe(true)
    expect(askQuestionSchema.safeParse({ question: 'x'.repeat(5001) }).success).toBe(false)
  })
})

describe('how a client joins a booking', () => {
  it('takes an https meeting link, or nothing to clear it', () => {
    const link = joinDetailsSchema('link')
    expect(link.safeParse({ value: 'meet.google.com/abc' }).success).toBe(false)
    expect(link.safeParse({ value: 'http://meet.google.com/abc' }).success).toBe(false)
    expect(link.safeParse({ value: 'https://meet.google.com/abc' }).success).toBe(true)
    expect(link.safeParse({ value: '' }).success).toBe(true)
  })

  it('takes an address up to the API limit', () => {
    const address = joinDetailsSchema('address')
    expect(address.safeParse({ value: '14a Admiralty Way, Lekki' }).success).toBe(true)
    expect(address.safeParse({ value: 'x'.repeat(301) }).success).toBe(false)
  })

  it('sends the field for its kind, trimmed', () => {
    expect(joinDetailsPayload('link', { value: ' https://meet.google.com/abc ' })).toEqual({ meetingUrl: 'https://meet.google.com/abc' })
    expect(joinDetailsPayload('address', { value: ' Lekki ' })).toEqual({ meetingLocation: 'Lekki' })
  })
})
