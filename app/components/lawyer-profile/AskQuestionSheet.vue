<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { toast } from 'vue-sonner'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { useAskQuestion } from '~/composables/useAskQuestion'
import { askQuestionSchema, QUESTION_MAX } from '~/lib/ask-question'
import type { LawyerProfile } from '~/types/lawyer'

/**
 * A first question to a lawyer from their profile. Sending it opens a chat
 * with them (the composable goes there); messaging is free.
 */
const props = defineProps<{
  lawyerInfo: LawyerProfile
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const viewport = useViewport()
const isDesktop = computed(() => {
  if (import.meta.server) return true
  return viewport.isGreaterOrEquals('md')
})

const { askQuestionAsync, isAsking } = useAskQuestion()

const form = useForm({
  defaultValues: { question: '' },
  validators: { onChange: askQuestionSchema },
  listeners: {
    onBlur: ({ fieldApi }) => {
      fieldApi.validate('change')
    },
  },
  onSubmit: async ({ value }) => {
    if (!props.lawyerInfo.userId) {
      toast.error('Unable to start a conversation with this lawyer.')
      return
    }
    try {
      await askQuestionAsync({ lawyerUserId: props.lawyerInfo.userId, question: value.question.trim() })
      isOpen.value = false
    }
    catch {
      // the composable shows the toast
    }
  },
})

const { isInvalid } = useAuthFieldInvalid(form)
const formId = useId()

watch(isOpen, (open) => {
  if (open) form.reset()
})
</script>

<template>
  <Sheet v-model:open="isOpen">
    <SheetContent
      :side="isDesktop ? 'right' : 'bottom'"
      class="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-md"
    >
      <div class="border-b border-border px-6 py-5">
        <SheetTitle class="font-display text-xl leading-tight font-normal tracking-tight">Ask {{ lawyerInfo.name }} a question</SheetTitle>
        <SheetDescription class="mt-1 text-sm text-muted-foreground">Messaging is free. Your question opens a chat with them.</SheetDescription>
      </div>

      <form :id="formId" class="flex flex-1 flex-col px-6 py-5" novalidate @submit.prevent="form.handleSubmit">
        <FieldGroup class="gap-4.5">
          <form.Field v-slot="{ field }" name="question">
            <Field :class="canopyField" :data-invalid="isInvalid(field)">
              <FieldLabel :for="field.name" :class="canopyLabel">Your question</FieldLabel>
              <Textarea
                :id="field.name"
                :name="field.name"
                :model-value="field.state.value"
                rows="6"
                :maxlength="QUESTION_MAX"
                placeholder="Describe your legal question or situation…"
                :class="canopyTextarea"
                class="min-h-40 resize-none"
                :aria-invalid="isInvalid(field)"
                :disabled="isAsking"
                @blur="field.handleBlur"
                @update:model-value="(v) => field.handleChange(String(v ?? ''))"
              />
              <FieldDescription :class="canopyHint">You can attach files once the chat opens.</FieldDescription>
              <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
            </Field>
          </form.Field>
        </FieldGroup>
      </form>

      <div class="border-t border-border px-6 py-4">
        <Button type="submit" :form="formId" variant="canopy" size="pill" class="w-full" :disabled="isAsking" :aria-busy="isAsking">
          {{ isAsking ? 'Sending…' : 'Send question' }}
        </Button>
      </div>
    </SheetContent>
  </Sheet>
</template>
