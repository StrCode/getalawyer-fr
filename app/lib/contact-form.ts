import { z } from 'zod'

/**
 * The contact page's form. Nothing is sent from the page: the message is
 * opened in the visitor's own email app, addressed to support.
 */
export const CONTACT_TOPICS = [
  { value: 'support', label: 'General support' },
  { value: 'client', label: 'I am a client (finding or contacting a lawyer)' },
  { value: 'lawyer', label: 'I am a lawyer (registration or billing)' },
  { value: 'partnership', label: 'Partnerships' },
] as const

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(100, 'Keep your name to 100 characters.'),
  topic: z.string().refine(value => CONTACT_TOPICS.some(topic => topic.value === value), 'Choose a topic.'),
  message: z.string().trim().min(10, 'Tell us a little more, at least 10 characters.').max(4000, 'Keep the message to 4,000 characters.'),
})

export type ContactValues = z.input<typeof contactSchema>

export const contactDefaults = (): ContactValues => ({ name: '', topic: '', message: '' })

/** The message, ready to open in an email app. */
export function contactMailto(values: ContactValues, to: string): string {
  const topic = CONTACT_TOPICS.find(item => item.value === values.topic)?.label ?? 'General support'
  const subject = encodeURIComponent(`[${topic}] Message from ${values.name.trim() || 'the contact page'}`)
  const body = encodeURIComponent(values.message.trim())
  return `mailto:${to}?subject=${subject}&body=${body}`
}
