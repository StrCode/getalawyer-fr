import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { messagingAPI } from '~/lib/api/messaging'
import { queryKeys } from '~/lib/query-client'
import type { ChatBlockState, ConversationDetail } from '~/types/messaging'

/**
 * Blocking and reporting in a chat. Each answer carries the new block state,
 * which goes straight into the open thread so the box for writing updates.
 */
export function useChatSafety() {
  const queryClient = useQueryClient()

  const setBlock = (conversationId: string, block: ChatBlockState) => {
    queryClient.setQueriesData(
      { queryKey: queryKeys.messaging.conversation(conversationId) },
      (old: ConversationDetail | undefined) => (old ? { ...old, block } : old),
    )
  }

  const useBlock = () =>
    useMutation({
      mutationFn: (conversationId: string) => messagingAPI.block(conversationId),
      onSuccess: ({ block }, conversationId) => setBlock(conversationId, block),
    })

  const useUnblock = () =>
    useMutation({
      mutationFn: (conversationId: string) => messagingAPI.unblock(conversationId),
      onSuccess: ({ block }, conversationId) => setBlock(conversationId, block),
    })

  const useReport = () =>
    useMutation({
      mutationFn: ({ conversationId, data }: { conversationId: string, data: Parameters<typeof messagingAPI.report>[1] }) =>
        messagingAPI.report(conversationId, data),
      onSuccess: ({ block }, { conversationId }) => setBlock(conversationId, block),
    })

  return { useBlock, useUnblock, useReport }
}
