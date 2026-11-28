<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '~/lib/api/client'
import { REPORT_DETAILS_MAX, REPORT_REASONS, reportDefaults, reportPayload, reportSchema } from '~/lib/chat-report'
import { queryKeys } from '~/lib/query-client'

/**
 * Report a chat to our team. The person picks what is wrong, can add what
 * happened, and can block the other person at the same time (ticked to
 * start with).
 */
const props = defineProps<{
  conversationId: string
  /** The other person's name. */
  name: string
  /** Already blocked by the viewer: the box to block is not offered. */
  alreadyBlocked: boolean
}>()

const open = defineModel<boolean>({ required: true })

const { useReport } = useChatSafety()
const { mutateAsync: report } = useReport()
const queryClient = useQueryClient()

const apiError = ref('')
const isSubmitting = ref(false)

const form = useForm({
  defaultValues: reportDefaults(),
  validators: { onChange: reportSchema },
  listeners: {
    onBlur: ({ fieldApi }) => {
      fieldApi.validate('change')
    },
  },
  onSubmit: async ({ value }) => {
    apiError.value = ''
    isSubmitting.value = true
    const payload = reportPayload({ ...value, alsoBlock: value.alsoBlock && !props.alreadyBlocked })
    try {
      await report({ conversationId: props.conversationId, data: payload })
      toast.success('Thanks for telling us', {
        description: payload.alsoBlock
          ? `Our team will look at the chat. ${props.name} is blocked.`
          : 'Our team will look at the chat.',
      })
      open.value = false
    }
    catch (error) {
      if (error instanceof ApiError && error.code === 'CONFLICT') {
        // Reported already; a block asked for this time has still been made.
        queryClient.invalidateQueries({ queryKey: queryKeys.messaging.conversation(props.conversationId) })
        toast.info(error.message)
        open.value = false
        return
      }
      apiError.value = error instanceof ApiError && error.message ? error.message : 'We could not send your report. Try again.'
    }
    finally {
      isSubmitting.value = false
    }
  },
})

const { isInvalid } = useAuthFieldInvalid(form)
const formId = useId()

watch(open, (isOpen) => {
  if (isOpen) {
    apiError.value = ''
    form.reset(reportDefaults())
  }
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[min(92svh,48rem)] gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 sm:max-w-136">
      <DialogHeader class="gap-1.5 border-b border-border px-4.75 md:px-7 py-4.5 text-left">
        <DialogTitle class="font-display text-xl leading-none font-normal tracking-tight">Report {{ name }}</DialogTitle>
        <DialogDescription class="text-sm text-muted-foreground">Our team will read the chat and decide what to do. {{ name }} is not told who reported them.</DialogDescription>
      </DialogHeader>

      <div class="max-h-[min(64svh,36rem)] overflow-y-auto px-4.75 md:px-7 py-4.75">
        <form :id="formId" novalidate @submit.prevent="form.handleSubmit">
          <FieldGroup class="gap-4.5">
            <form.Field v-slot="{ field }" name="reason">
              <FieldSet :data-invalid="isInvalid(field)">
                <FieldLegend variant="label" :class="canopyLabel">What is wrong?</FieldLegend>
                <RadioGroup
                  :name="field.name"
                  :model-value="field.state.value"
                  :disabled="isSubmitting"
                  class="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  @update:model-value="(v) => field.handleChange(String(v ?? ''))"
                >
                  <FieldLabel v-for="reason in REPORT_REASONS" :key="reason.value" :for="`${formId}-${reason.value}`" :class="[canopyChoice, 'items-center p-3']">
                    <Field orientation="horizontal" class="items-center">
                      <RadioGroupItem :id="`${formId}-${reason.value}`" :value="reason.value" :aria-invalid="isInvalid(field)" />
                      <FieldContent class="gap-0">
                        <FieldTitle class="text-sm leading-snug font-medium">{{ reason.label }}</FieldTitle>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                </RadioGroup>
                <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
              </FieldSet>
            </form.Field>

            <form.Field v-slot="{ field }" name="details">
              <Field :class="canopyField" :data-invalid="isInvalid(field)">
                <FieldLabel :for="field.name" :class="canopyLabel">
                  What happened? <span class="font-normal text-muted-foreground">{{ form.state.values.reason === 'other' ? '' : '(optional)' }}</span>
                </FieldLabel>
                <Textarea
                  :id="field.name"
                  :name="field.name"
                  :model-value="field.state.value"
                  :class="canopyTextarea"
                  :maxlength="REPORT_DETAILS_MAX"
                  :aria-invalid="isInvalid(field)"
                  :disabled="isSubmitting"
                  rows="3"
                  @blur="field.handleBlur"
                  @update:model-value="(v) => field.handleChange(String(v ?? ''))"
                />
                <FieldDescription :class="canopyHint">A sentence or two is enough. Our team can read the whole chat.</FieldDescription>
                <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
              </Field>
            </form.Field>

            <form.Field v-if="!alreadyBlocked" v-slot="{ field }" name="alsoBlock">
              <FieldLabel :for="field.name" :class="canopyChoice">
                <Field orientation="horizontal" class="items-start">
                  <Checkbox
                    :id="field.name"
                    :class="canopyCheckbox"
                    :model-value="field.state.value"
                    :disabled="isSubmitting"
                    @update:model-value="(v) => field.handleChange(v === true)"
                  />
                  <FieldContent class="gap-0.5">
                    <span class="text-sm leading-snug font-medium text-foreground">Also block {{ name }}</span>
                    <FieldDescription class="text-sm">They will not be able to message you or book with you. Bookings and cases you already have carry on.</FieldDescription>
                  </FieldContent>
                </Field>
              </FieldLabel>
            </form.Field>

            <AuthFormError :message="apiError" />
          </FieldGroup>
        </form>
      </div>

      <DialogFooter class="gap-2.5 border-t border-border px-4.75 md:px-7 py-4">
        <Button type="button" variant="line" size="pill" :disabled="isSubmitting" @click="open = false">Cancel</Button>
        <Button type="submit" :form="formId" variant="canopy" size="pill" :disabled="isSubmitting" :aria-busy="isSubmitting">{{ isSubmitting ? 'Sending…' : 'Send report' }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
