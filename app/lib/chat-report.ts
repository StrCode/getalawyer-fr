import { z } from 'zod'

/**
 * Reporting a chat: the reasons (the same keys as the API's REPORT_REASONS),
 * the form's rules, its starting values and what is sent.
 */
export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'scam', label: 'Scam or asking for money outside the site' },
  { value: 'impersonation', label: 'Pretending to be someone they are not' },
  { value: 'inappropriate', label: 'Inappropriate messages or files' },
  { value: 'other', label: 'Something else' },
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]['value']

export const REPORT_DETAILS_MAX = 2000

export const reportSchema = z
  .object({
    reason: z.string().refine(value => REPORT_REASONS.some(each => each.value === value), 'Choose what is wrong.'),
    details: z.string().max(REPORT_DETAILS_MAX, `Keep it under ${REPORT_DETAILS_MAX.toLocaleString('en')} characters.`),
    alsoBlock: z.boolean(),
  })
  .refine(data => data.reason !== 'other' || data.details.trim().length >= 5, {
    message: 'Tell us what happened.',
    path: ['details'],
  })

export type ReportValues = z.input<typeof reportSchema>

/** The box to block is ticked to start with: one less step for someone who feels unsafe. */
export const reportDefaults = (): ReportValues => ({ reason: '', details: '', alsoBlock: true })

export function reportPayload(values: ReportValues): { reason: ReportReason, details?: string, alsoBlock: boolean } {
  const details = values.details.trim()
  return { reason: values.reason as ReportReason, ...(details ? { details } : {}), alsoBlock: values.alsoBlock }
}
