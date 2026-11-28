<script setup lang="ts">
import { Flag02Icon, MoreHorizontalIcon, UnavailableIcon, UserCheck01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/vue'
import { toast } from 'vue-sonner'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import ReportConversationDialog from '@/components/messaging/ReportConversationDialog.vue'
import type { ChatBlockState } from '~/types/messaging'

/**
 * The "…" menu in a chat's header: block or unblock the other person, and
 * report the chat to our team.
 */
const props = defineProps<{
  conversationId: string
  name: string
  block: ChatBlockState | undefined
}>()

const { useBlock, useUnblock } = useChatSafety()
const { mutate: block, isPending: blocking } = useBlock()
const { mutate: unblock, isPending: unblocking } = useUnblock()

const blockedByMe = computed(() => props.block?.byMe === true)
const confirmOpen = ref(false)
const reportOpen = ref(false)

function confirmBlock() {
  block(props.conversationId, {
    onSuccess: () => {
      confirmOpen.value = false
      toast.success(`${props.name} is blocked`, { description: 'You can unblock them from this menu.' })
    },
    onError: () => toast.error('We could not block them. Try again.'),
  })
}

function lift() {
  unblock(props.conversationId, {
    onSuccess: () => toast.success(`${props.name} is unblocked`),
    onError: () => toast.error('We could not unblock them. Try again.'),
  })
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="size-11 flex-none rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
        :aria-label="`More for this chat with ${name}`"
      >
        <HugeiconsIcon :icon="MoreHorizontalIcon" class="size-5" aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" :class="[menuPanel, 'w-60']">
      <DropdownMenuItem v-if="blockedByMe" :class="menuItem" :disabled="unblocking" @select="lift">
        <HugeiconsIcon :icon="UserCheck01Icon" aria-hidden="true" />
        Unblock {{ name }}
      </DropdownMenuItem>
      <DropdownMenuItem v-else :class="menuItem" @select="confirmOpen = true">
        <HugeiconsIcon :icon="UnavailableIcon" aria-hidden="true" />
        Block {{ name }}
      </DropdownMenuItem>
      <DropdownMenuItem :class="[menuItem, 'text-destructive focus:text-destructive [&_svg]:text-destructive focus:[&_svg]:text-destructive']" @select="reportOpen = true">
        <HugeiconsIcon :icon="Flag02Icon" aria-hidden="true" />
        Report {{ name }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>

  <AlertDialog v-model:open="confirmOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Block {{ name }}?</AlertDialogTitle>
        <AlertDialogDescription>
          Neither of you will be able to send messages here or make a new booking. Bookings and cases you already have carry on, and you can still read this chat. You can unblock {{ name }} from this menu at any time.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="line" size="pill-sm" :disabled="blocking" @click="confirmOpen = false">Cancel</Button>
        <Button variant="destructive" size="pill-sm" :disabled="blocking" :aria-busy="blocking" @click="confirmBlock">{{ blocking ? 'Blocking…' : 'Block' }}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

  <ReportConversationDialog v-model="reportOpen" :conversation-id="conversationId" :name="name" :already-blocked="blockedByMe" />
</template>
