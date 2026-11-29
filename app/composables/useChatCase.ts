import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { messagingAPI } from '~/lib/api/messaging'
import { queryKeys } from '~/lib/query-client'
import type { Message } from '~/types/messaging'

/**
 * The case side of a chat: the open case between the two people (for the
 * panel beside the chat), and the lawyer's case offers. A changed offer comes
 * back as the message itself and is swapped into the thread straight away;
 * the other person's page hears it on the socket (`message:updated`,
 * `case:changed`).
 */
export function useChatCase(conversationId: MaybeRef<string | null>) {
  const queryClient = useQueryClient()
  const id = () => unref(conversationId)

  const chatCase = useQuery({
    queryKey: computed(() => queryKeys.messaging.chatCase(id() ?? '')),
    enabled: computed(() => import.meta.client && Boolean(id())),
    queryFn: () => messagingAPI.getChatCase(id()!),
  })

  /** Put the changed card in the thread, and refresh the case panel and lists. */
  function settle(message: Message | undefined) {
    const conversation = id()
    if (!conversation) return
    if (message) {
      queryClient.setQueriesData({ queryKey: queryKeys.messaging.conversation(conversation) }, (old: any) => {
        if (!old?.messages) return old
        const known = (old.messages as Message[]).some(m => m.id === message.id)
        return {
          ...old,
          messages: known
            ? (old.messages as Message[]).map(m => (m.id === message.id ? { ...m, ...message, sender: m.sender } : m))
            : [...old.messages, message],
        }
      })
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.messaging.chatCase(conversation) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.cases.all })
  }

  const offer = useMutation({
    mutationFn: (data: { title: string, description?: string, feeNote?: string }) => messagingAPI.offerCase(id()!, data),
    onSuccess: message => settle(message),
  })

  const answer = useMutation({
    mutationFn: ({ messageId, response }: { messageId: string, response: 'accepted' | 'declined' }) =>
      messagingAPI.answerCaseOffer(id()!, messageId, response),
    onSuccess: result => settle(result.offer),
  })

  const withdraw = useMutation({
    mutationFn: (messageId: string) => messagingAPI.withdrawCaseOffer(id()!, messageId),
    onSuccess: message => settle(message),
  })

  return { chatCase, offer, answer, withdraw }
}
