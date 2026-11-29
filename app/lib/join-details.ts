import { z } from 'zod'

/**
 * How a client joins a booking, changed by the lawyer after it was made: a
 * meeting link for video, or an address for in person. Empty clears it.
 * Limits follow the API (Law-Backend `updateLawyerBookingSchema`).
 */
export const MEETING_LINK_MAX = 500
export const MEETING_ADDRESS_MAX = 300

const meetingLink = z
  .string()
  .trim()
  .max(MEETING_LINK_MAX, 'That link is too long.')
  .refine(value => value === '' || /^https:\/\/\S+\.\S+/i.test(value), 'Use a meeting link that starts with https://')

const meetingAddress = z.string().trim().max(MEETING_ADDRESS_MAX, `Keep the address to ${MEETING_ADDRESS_MAX} characters.`)

export const joinDetailsSchema = (kind: 'link' | 'address') => z.object({ value: kind === 'link' ? meetingLink : meetingAddress })

export type JoinDetailsValues = { value: string }

/** What is sent for each kind. */
export function joinDetailsPayload(kind: 'link' | 'address', values: JoinDetailsValues): { meetingUrl: string } | { meetingLocation: string } {
  const value = values.value.trim()
  return kind === 'link' ? { meetingUrl: value } : { meetingLocation: value }
}
