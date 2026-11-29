import { z } from 'zod'

/**
 * A lawyer's case offer, as sent from the chat: a title, what the work covers,
 * and (if they like) how they will charge, in their own words. Limits follow
 * the API (Law-Backend `case-offer.service.ts`).
 */
export const OFFER_TITLE_MAX = 120
export const OFFER_DESCRIPTION_MAX = 2000
export const OFFER_FEE_NOTE_MAX = 500

export const caseOfferSchema = z.object({
  title: z.string().trim().min(3, 'Give the case a title.').max(OFFER_TITLE_MAX, `Keep the title to ${OFFER_TITLE_MAX} characters.`),
  description: z.string().trim().max(OFFER_DESCRIPTION_MAX, `Keep it to ${OFFER_DESCRIPTION_MAX.toLocaleString('en')} characters.`),
  feeNote: z.string().trim().max(OFFER_FEE_NOTE_MAX, `Keep it to ${OFFER_FEE_NOTE_MAX} characters.`),
})

export type CaseOfferValues = z.input<typeof caseOfferSchema>

export const caseOfferDefaults = (title = ''): CaseOfferValues => ({ title, description: '', feeNote: '' })

/** What is sent: trimmed, with empty parts left out. */
export function caseOfferPayload(values: CaseOfferValues): { title: string, description?: string, feeNote?: string } {
  const description = values.description.trim()
  const feeNote = values.feeNote.trim()
  return { title: values.title.trim(), ...(description ? { description } : {}), ...(feeNote ? { feeNote } : {}) }
}

/** How each state of an offer reads on its card. */
export function caseOfferStatusLine(status: string, viewer: 'client' | 'lawyer', otherName: string): string {
  switch (status) {
    case 'accepted': return viewer === 'client' ? 'You accepted. The case is open.' : `${otherName} accepted. The case is open.`
    case 'declined': return viewer === 'client' ? 'You declined this offer.' : `${otherName} declined this offer.`
    case 'withdrawn': return viewer === 'lawyer' ? 'You withdrew this offer.' : `${otherName} withdrew this offer.`
    default: return viewer === 'client' ? 'Accept to open the case. Nothing is paid through getalawyer.' : `Waiting for ${otherName} to accept.`
  }
}
