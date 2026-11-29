import { describe, expect, it } from 'vitest'
import { caseOfferDefaults, caseOfferPayload, caseOfferSchema, caseOfferStatusLine } from '~/lib/case-offer'

describe('a case offer', () => {
  it('needs a title, and can start from one', () => {
    expect(caseOfferSchema.safeParse(caseOfferDefaults()).success).toBe(false)
    expect(caseOfferDefaults('Tenancy dispute')).toEqual({ title: 'Tenancy dispute', description: '', feeNote: '' })
    expect(caseOfferSchema.safeParse(caseOfferDefaults('Tenancy dispute')).success).toBe(true)
  })

  it('holds each part to its limit', () => {
    expect(caseOfferSchema.safeParse({ title: 'x'.repeat(121), description: '', feeNote: '' }).success).toBe(false)
    expect(caseOfferSchema.safeParse({ title: 'Ok title', description: '', feeNote: 'x'.repeat(501) }).success).toBe(false)
  })

  it('sends trimmed words and leaves out empty parts', () => {
    expect(caseOfferPayload({ title: '  Tenancy  ', description: ' ', feeNote: ' ₦150,000 ' })).toEqual({ title: 'Tenancy', feeNote: '₦150,000' })
  })

  it('reads its state to each side', () => {
    expect(caseOfferStatusLine('pending', 'client', 'Bola')).toMatch(/Accept to open the case/)
    expect(caseOfferStatusLine('pending', 'lawyer', 'Ada')).toBe('Waiting for Ada to accept.')
    expect(caseOfferStatusLine('accepted', 'lawyer', 'Ada')).toBe('Ada accepted. The case is open.')
    expect(caseOfferStatusLine('withdrawn', 'client', 'Bola')).toBe('Bola withdrew this offer.')
  })
})
