<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import * as z from 'zod'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet, FieldTitle } from '@/components/ui/field'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import StartCaseDialog from '@/components/messaging/StartCaseDialog.vue'
import { useBookings } from '~/composables/useBookings'
import type { Booking } from '~/types'

/**
 * What came of a consultation: advice only, or the client hired the lawyer.
 * Hired leads straight to the case offer for the client to accept in their
 * chat; the case opens when they do.
 */
const props = defineProps<{
  booking: Booking
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const { useRecordEngagement } = useBookings()
const { mutate: recordEngagement, isPending } = useRecordEngagement()

const OUTCOMES = [
  { value: 'consultation_only', title: 'Advice only', description: 'The consultation was all they needed.' },
  { value: 'client_hired', title: 'They hired me', description: 'Next, offer them the case in your chat to accept.' },
] as const
type Outcome = (typeof OUTCOMES)[number]['value']

const schema = z.object({ outcome: z.enum(['consultation_only', 'client_hired'], { error: 'Choose what happened.' }) })

const clientName = computed(() => props.booking.client?.name ?? 'your client')
const offerOpen = ref(false)
const offerChat = ref<string | null>(null)

const form = useForm({
  defaultValues: { outcome: 'consultation_only' as Outcome },
  validators: { onChange: schema },
  onSubmit: ({ value }) => {
    recordEngagement(
      { id: props.booking.id, data: { outcome: value.outcome } },
      {
        onSuccess: (result) => {
          isOpen.value = false
          if (value.outcome === 'client_hired' && result.conversationId) {
            offerChat.value = result.conversationId
            offerOpen.value = true
          }
          else {
            toast.success('Outcome recorded')
          }
        },
        onError: (error: Error) => {
          toast.error('Outcome not recorded', { description: error.message || 'Try again.' })
        },
      },
    )
  },
})

const { isInvalid } = useAuthFieldInvalid(form)
const formId = useId()

watch(isOpen, (open) => {
  if (open) form.reset()
})
</script>

<template>
  <Dialog v-model:open="isOpen">
    <DialogContent class="gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 sm:max-w-120">
      <DialogHeader class="gap-1.5 border-b border-border px-4.75 md:px-7 py-4.5 text-left">
        <DialogTitle class="font-display text-xl leading-none font-normal tracking-tight">What happened after the consultation?</DialogTitle>
        <DialogDescription class="text-sm text-muted-foreground">With {{ clientName }}. Only you see this.</DialogDescription>
      </DialogHeader>

      <div class="px-4.75 md:px-7 py-4.75">
        <form :id="formId" novalidate @submit.prevent="form.handleSubmit">
          <form.Field v-slot="{ field }" name="outcome">
            <FieldSet :data-invalid="isInvalid(field)">
              <FieldLegend variant="label" class="sr-only">Outcome</FieldLegend>
              <RadioGroup
                :name="field.name"
                :model-value="field.state.value"
                :disabled="isPending"
                class="grid grid-cols-1 gap-2"
                @update:model-value="(v) => field.handleChange(v as Outcome)"
              >
                <FieldLabel v-for="option in OUTCOMES" :key="option.value" :for="`${formId}-${option.value}`" :class="canopyChoice">
                  <Field orientation="horizontal" class="items-start">
                    <RadioGroupItem :id="`${formId}-${option.value}`" :value="option.value" class="mt-0.5" />
                    <FieldContent class="gap-0.5">
                      <FieldTitle class="text-sm font-medium">{{ option.title }}</FieldTitle>
                      <FieldDescription class="text-sm">{{ option.description }}</FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              </RadioGroup>
              <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
            </FieldSet>
          </form.Field>
        </form>
      </div>

      <DialogFooter class="gap-2.5 border-t border-border px-4.75 md:px-7 py-4">
        <Button type="button" variant="line" size="pill" :disabled="isPending" @click="isOpen = false">Cancel</Button>
        <Button type="submit" :form="formId" variant="canopy" size="pill" :disabled="isPending" :aria-busy="isPending">{{ isPending ? 'Saving…' : 'Save' }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <StartCaseDialog
    v-if="offerChat"
    v-model="offerOpen"
    :conversation-id="offerChat"
    :client-name="clientName"
    :prefill-title="booking.consultationType?.name ?? ''"
  />
</template>
