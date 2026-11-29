<script setup lang="ts">
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { agoLabel, nameOf, type CaseDocumentRow, type CaseRow } from '~/lib/case-view'

/**
 * A case's documents: what either side added, newest first. Either can add an
 * image, a PDF or a Word file up to 10 MB; whoever added one, or the lawyer,
 * can remove it.
 */
const props = defineProps<{
  caseId: string
  item: CaseRow
  me: string | null
  isLawyer: boolean
  now: Date
}>()

const { data: documents, isPending, isError, refetch } = useCaseDocuments(toRef(props, 'caseId'))
const { addDocument, removeDocument } = useCaseActions(toRef(props, 'caseId'))

// Limits mirror the API (Law-Backend case.service uploadDocument).
const MAX_BYTES = 10 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,application/pdf,.doc,.docx'
const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

const picker = ref<HTMLInputElement | null>(null)
const problem = ref('')
const busy = ref<string | null>(null)

async function onPick(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (picker.value) picker.value.value = ''
  if (!file) return
  if (!ALLOWED.has(file.type)) {
    problem.value = 'Add an image, a PDF or a Word document.'
    return
  }
  if (file.size > MAX_BYTES) {
    problem.value = 'Documents can be up to 10 MB.'
    return
  }
  problem.value = ''
  try {
    await addDocument.mutateAsync(file)
    void refetch()
    toast.success('Document added', { description: `${nameOf(props.isLawyer ? props.item.client?.userId : props.item.lawyer?.userId, props.item, props.me)} can see it now.` })
  }
  catch (error) {
    problem.value = (error as Error)?.message || 'The document could not be added. Try again.'
  }
}

function canRemove(row: CaseDocumentRow) {
  return props.isLawyer || row.uploadedBy === props.me
}

function remove(row: CaseDocumentRow) {
  if (busy.value) return
  busy.value = row.id
  removeDocument.mutate(row.id, {
    onSuccess: () => {
      void refetch()
      toast.success('Document removed')
    },
    onError: error => toast.error('Document not removed', { description: error.message || 'Try again.' }),
    onSettled: () => { busy.value = null },
  })
}

const kindOf = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return 'PDF'
  if (ext === 'doc' || ext === 'docx') return 'Word'
  return ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ? 'Image' : 'File'
}
</script>

<template>
  <section aria-labelledby="documents-title" class="rounded-card border border-border bg-card p-4.5 lg:p-5.75 xl:p-6">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div>
        <h2 id="documents-title" class="font-display text-base font-normal tracking-tight">Documents</h2>
        <p class="text-sm text-muted-foreground">Images, PDFs and Word files up to 10 MB. You both see them.</p>
      </div>
      <input ref="picker" type="file" class="sr-only" :accept="ACCEPT" @change="onPick">
      <Button
        variant="canopy"
        size="pill-sm"
        class="shadow-none hover:translate-y-0"
        :disabled="addDocument.isPending.value"
        :aria-busy="addDocument.isPending.value"
        @click="picker?.click()"
      >
        {{ addDocument.isPending.value ? 'Adding…' : 'Add a document' }}
      </Button>
    </div>

    <p v-if="problem" role="alert" class="mt-3 text-sm font-medium text-destructive">{{ problem }}</p>

    <LoadingRegion v-if="isPending" label="Loading documents" class="mt-3.5 grid gap-2.5">
      <Skeleton v-for="n in 2" :key="n" class="h-14 rounded-lg" />
    </LoadingRegion>
    <div v-else-if="isError" class="mt-3.5 flex flex-wrap items-center gap-3">
      <p class="text-muted-foreground">We could not load the documents.</p>
      <Button variant="line" size="pill-sm" @click="() => refetch()">Try again</Button>
    </div>
    <p v-else-if="!documents?.length" class="mt-3.5 text-muted-foreground">
      No documents yet. {{ isLawyer ? 'Add what the client should keep, or ask them for theirs in a task.' : 'Add what your lawyer asked for, such as an agreement or a receipt.' }}
    </p>
    <ul v-else class="mt-3.5 divide-y divide-border">
      <li v-for="row in documents" :key="row.id" class="flex flex-wrap items-center gap-x-3.25 gap-y-1.5 py-3">
        <span aria-hidden="true" class="grid size-10 flex-none place-items-center rounded-lg bg-mint text-xs font-medium text-deep">{{ kindOf(row.fileName) }}</span>
        <div class="min-w-0 grow basis-48">
          <a :href="row.fileUrl" target="_blank" rel="noopener noreferrer" class="block truncate font-medium underline-offset-3 hover:underline">{{ row.fileName }}</a>
          <p class="text-sm text-muted-foreground">
            {{ nameOf(row.uploadedBy, item, me) }} · {{ agoLabel(row.uploadedAt, now) }}<template v-if="row.fileSize"> · {{ row.fileSize }}</template>
          </p>
        </div>
        <Button v-if="canRemove(row)" variant="line" size="pill-sm" :disabled="busy === row.id" :aria-label="`Remove ${row.fileName}`" @click="remove(row)">Remove</Button>
      </li>
    </ul>
  </section>
</template>
