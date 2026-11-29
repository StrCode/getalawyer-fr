<script setup lang="ts">
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { ApiError } from '~/lib/api/client'
import { caseOfferStatusLine } from '~/lib/case-offer'
import { caseOfferOf, type Message } from '~/types/messaging'

/**
 * A lawyer's case offer in the chat. The client accepts (the case opens) or
 * declines; the lawyer can withdraw it while it waits. Once accepted it links
 * to the case.
 */
const props = defineProps<{
  message: Message
  conversationId: string
  viewerRole: 'client' | 'lawyer' | null
  /** The other person's first name, for the line under the card. */
  otherName: string
}>()

const offer = computed(() => caseOfferOf(props.message))
const waiting = computed(() => offer.value?.status === 'pending')
const { answer, withdraw } = useChatCase(toRef(props, 'conversationId'))
const busy = computed(() => answer.isPending.value || withdraw.isPending.value)

const problemText = (error: unknown, fallback: string) => (error instanceof ApiError && error.message ? error.message : fallback)

function respond(response: 'accepted' | 'declined') {
  answer.mutate({ messageId: props.message.id, response }, {
    onSuccess: (result) => {
      if (response === 'accepted') toast.success('Case opened', { description: result.case ? `${result.case.caseNumber}. You'll find it under Cases.` : undefined })
      else toast.success('Offer declined')
    },
    onError: error => toast.error('That did not go through', { description: problemText(error, 'Try again.') }),
  })
}

function takeBack() {
  withdraw.mutate(props.message.id, {
    onSuccess: () => toast.success('Offer withdrawn'),
    onError: error => toast.error('Offer not withdrawn', { description: problemText(error, 'Try again.') }),
  })
}

const settledTone: Record<string, string> = {
  accepted: 'bg-mint text-deep',
  declined: 'bg-muted text-muted-foreground',
  withdrawn: 'bg-muted text-muted-foreground',
}
const settledLabel: Record<string, string> = { accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' }
</script>

<template>
  <article
    v-if="offer"
    class="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card"
    :aria-label="`Case offer: ${offer.title}`"
  >
    <header class="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
      <p class="flex items-center gap-1.75 text-xs font-medium tracking-widest text-brand uppercase">
        <CanopyGlyph name="scales" :size="15" />Case offer
      </p>
      <span v-if="!waiting" class="rounded-full px-2.5 py-0.5 text-xs font-medium" :class="settledTone[offer.status]">{{ settledLabel[offer.status] }}</span>
    </header>

    <div class="grid gap-2 px-4 py-3.5">
      <h3 class="font-display text-lg leading-snug font-normal tracking-tight text-balance">{{ offer.title }}</h3>
      <p v-if="offer.description" class="whitespace-pre-line text-sm">{{ offer.description }}</p>
      <div v-if="offer.feeNote" class="rounded-lg bg-muted px-3 py-2 text-sm">
        <span class="block text-xs font-medium text-muted-foreground">Fees, in the lawyer's words</span>
        <span class="whitespace-pre-line">{{ offer.feeNote }}</span>
      </div>
      <p class="text-sm text-muted-foreground">{{ caseOfferStatusLine(offer.status, viewerRole ?? 'client', otherName) }}</p>
    </div>

    <footer v-if="waiting && viewerRole === 'client'" class="flex gap-2 border-t border-border px-4 py-3">
      <Button variant="canopy" size="pill-sm" class="flex-1" :disabled="busy" :aria-busy="answer.isPending.value" @click="respond('accepted')">
        {{ answer.isPending.value ? 'Opening…' : 'Accept' }}
      </Button>
      <Button variant="line" size="pill-sm" class="flex-1" :disabled="busy" @click="respond('declined')">Decline</Button>
    </footer>
    <footer v-else-if="waiting && viewerRole === 'lawyer'" class="border-t border-border px-4 py-3">
      <Button variant="line" size="pill-sm" :disabled="busy" :aria-busy="withdraw.isPending.value" @click="takeBack">
        {{ withdraw.isPending.value ? 'Withdrawing…' : 'Withdraw the offer' }}
      </Button>
    </footer>
    <footer v-else-if="offer.status === 'accepted' && offer.caseId" class="border-t border-border px-4 py-3">
      <NuxtLink :to="`/dashboard/cases/${offer.caseId}`" class="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium underline underline-offset-3">
        Open the case<template v-if="offer.caseNumber"> · {{ offer.caseNumber }}</template>
      </NuxtLink>
    </footer>
  </article>
</template>
