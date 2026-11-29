import { z } from 'zod'

/** A first question to a lawyer, from their profile. It opens a chat with them. */
export const QUESTION_MAX = 5000

export const askQuestionSchema = z.object({
  question: z.string().trim().min(10, 'Tell the lawyer a little more, at least 10 characters.').max(QUESTION_MAX, `Keep it to ${QUESTION_MAX.toLocaleString('en')} characters.`),
})

export type AskQuestionValues = z.input<typeof askQuestionSchema>
