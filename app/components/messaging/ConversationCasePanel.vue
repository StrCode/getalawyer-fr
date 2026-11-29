<script setup lang="ts">
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CASE_PILL, dueLine, sortTasks, taskSummary, type CaseTaskRow } from '~/lib/case-view'

/**
 * The case beside a chat: what is open between the two people, the tasks
 * (each person ticks off their own; the lawyer any) and how many documents
 * it has, with a way into the full case. With no case open, it says how one
 * starts: the lawyer offers it here, the client accepts.
 */
const props = defineProps<{
  conversationId: string
  /** The other person's name. */
  otherName: string
}>()

const emit = defineEmits<{ offer: [] }>()

const { session } = useAuth()
const me = computed(() => session.value?.user?.id ?? null)

const { chatCase } = useChatCase(toRef(props, 'conversationId'))
const data = computed(() => chatCase.data.value)
const item = computed(() => data.value?.case ?? null)
const isLawyer = computed(() => data.value?.viewerRole === 'lawyer')
const tasks = computed(() => sortTasks(data.value?.tasks ?? []))
const first = computed(() => props.otherName.split(' ')[0] || props.otherName)

const caseId = computed(() => item.value?.id ?? '')
const { completeTask } = useCaseActions(caseId)
const busy = ref<string | null>(null)

const now = ref<Date | null>(null)
onMounted(() => { now.value = new Date() })

function canTick(task: CaseTaskRow) {
  return task.status !== 'completed' && (isLawyer.value || task.assignedTo === me.value)
}

function tick(task: CaseTaskRow) {
  if (busy.value || !canTick(task)) return
  busy.value = task.id
  completeTask.mutate(task.id, {
    onSuccess: () => { void chatCase.refetch() },
    onError: error => toast.error('Task not changed', { description: error.message || 'Try again.' }),
    onSettled: () => { busy.value = null },
  })
}

const forWhom = (task: CaseTaskRow) => (task.assignedTo === me.value ? 'For you' : `For ${first.value}`)
</script>

<template>
  <div class="grid content-start gap-4 p-4">
    <LoadingRegion v-if="chatCase.isPending.value" label="Loading the case" class="grid gap-3">
      <Skeleton class="h-5 w-2/5" />
      <Skeleton class="h-7 w-4/5" />
      <Skeleton class="h-24 w-full rounded-lg" />
    </LoadingRegion>

    <div v-else-if="chatCase.isError.value" class="grid justify-items-start gap-2">
      <p class="text-sm text-muted-foreground">We could not load the case.</p>
      <Button variant="line" size="pill-sm" @click="() => chatCase.refetch()">Try again</Button>
    </div>

    <!-- An offer waiting for the client -->
    <div v-else-if="!item && data?.pendingOfferId" class="grid gap-3">
      <h2 class="font-display text-base font-normal tracking-tight">A case offer is waiting</h2>
      <p class="text-sm text-muted-foreground">
        {{ isLawyer ? `${first} hasn't answered yet. The case opens when they accept the card in the chat.` : `${first} has offered you a case. Read the card in the chat, then accept or decline it.` }}
      </p>
    </div>

    <!-- No case open -->
    <div v-else-if="!item" class="grid gap-3">
      <h2 class="font-display text-base font-normal tracking-tight">No open case</h2>
      <template v-if="isLawyer">
        <p class="text-sm text-muted-foreground">When {{ first }} hires you, offer the case here. It opens when they accept, and you keep talking in this chat.</p>
        <Button variant="canopy" size="pill-sm" class="justify-self-start shadow-none hover:translate-y-0" @click="emit('offer')">Offer a case</Button>
      </template>
      <template v-else>
        <p class="text-sm text-muted-foreground">If {{ first }} takes on your matter, they'll offer you a case here for you to accept. You can also book a consultation first.</p>
        <Button v-if="data?.lawyerProfileId" as-child variant="line" size="pill-sm" class="justify-self-start">
          <NuxtLink :to="`/lawyers/${data.lawyerProfileId}/book`">Book a consultation</NuxtLink>
        </Button>
      </template>
    </div>

    <!-- The open case -->
    <template v-else>
      <div class="grid gap-1.5">
        <p class="flex flex-wrap items-center gap-2 text-xs font-medium tracking-widest text-brand uppercase">
          {{ item.caseNumber }}
          <span class="rounded-full px-2.5 py-0.5 text-xs font-medium tracking-normal normal-case" :class="CASE_PILL[item.status].class">{{ CASE_PILL[item.status].label }}</span>
        </p>
        <h2 class="font-display text-lg leading-snug font-normal tracking-tight text-balance">{{ item.caseTitle }}</h2>
        <p v-if="item.paymentNotes" class="text-sm text-muted-foreground"><span class="font-medium text-foreground">Fees:</span> {{ item.paymentNotes }}</p>
      </div>

      <section aria-labelledby="chat-case-tasks" class="grid gap-2">
        <div class="flex items-baseline justify-between gap-2">
          <h3 id="chat-case-tasks" class="text-sm font-medium">Tasks</h3>
          <span class="text-xs text-muted-foreground">{{ taskSummary(tasks) }}</span>
        </div>
        <p v-if="!tasks.length" class="text-sm text-muted-foreground">{{ isLawyer ? 'Add tasks on the case page.' : 'None yet.' }}</p>
        <ul v-else class="grid gap-1">
          <li v-for="task in tasks.slice(0, 6)" :key="task.id" class="flex items-start gap-2.5 rounded-lg px-1 py-1.5">
            <button
              type="button"
              role="checkbox"
              :aria-checked="task.status === 'completed'"
              :aria-label="`Mark done: ${task.taskTitle}`"
              :disabled="!canTick(task) || busy === task.id"
              class="mt-0.5 grid size-5.5 flex-none place-items-center rounded-md border-2 transition-colors duration-200 enabled:cursor-pointer disabled:cursor-default"
              :class="task.status === 'completed' ? 'border-brand bg-brand text-white dark:text-night' : canTick(task) ? 'border-border bg-card hover:border-brand' : 'border-border/60 bg-muted'"
              @click="tick(task)"
            >
              <CanopyGlyph v-if="task.status === 'completed'" name="tick" :size="12" :stroke="3" />
            </button>
            <span class="min-w-0 text-sm">
              <span class="block" :class="task.status === 'completed' ? 'text-muted-foreground line-through' : ''">{{ task.taskTitle }}</span>
              <span class="block text-xs text-muted-foreground">
                {{ forWhom(task) }}<template v-if="task.status !== 'completed' && now && dueLine(task.dueDate, now)"> · {{ dueLine(task.dueDate, now)?.text }}</template>
              </span>
            </span>
          </li>
        </ul>
        <p v-if="tasks.length > 6" class="text-xs text-muted-foreground">And {{ tasks.length - 6 }} more on the case page.</p>
      </section>

      <p class="text-sm text-muted-foreground">
        {{ data?.documentCount ? `${data.documentCount} ${data.documentCount === 1 ? 'document' : 'documents'}` : 'No documents yet' }}
      </p>

      <Button as-child variant="line" size="pill-sm" class="justify-self-start">
        <NuxtLink :to="`/dashboard/cases/${item.id}`">Open the case</NuxtLink>
      </Button>
    </template>
  </div>
</template>
