<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '~/lib/api/client'
import {
  caseOfferDefaults,
  caseOfferPayload,
  caseOfferSchema,
  OFFER_DESCRIPTION_MAX,
  OFFER_FEE_NOTE_MAX,
  OFFER_TITLE_MAX,
} from '~/lib/case-offer'

/**
 * The lawyer offers a case in the chat. The client sees it as a card and
 * accepts or declines; accepting opens the case.
 */
const props = defineProps<{
  conversationId: string
  /** The client's name. */
  clientName: string
  /** A title to start from (for example the consultation's name). */
  prefillTitle?: string
}>()

const open = defineModel<boolean>({ required: true })

const { offer } = useChatCase(toRef(props, 'conversationId'))
const apiError = ref('')
const isSubmitting = ref(false)

const form = useForm({
  defaultValues: caseOfferDefaults(),
  validators: { onChange: caseOfferSchema },
  listeners: {
    onBlur: ({ fieldApi }) => {
      fieldApi.validate('change')
    },
  },
  onSubmit: async ({ value }) => {
    apiError.value = ''
    isSubmitting.value = true
    try {
      await offer.mutateAsync(caseOfferPayload(value))
      toast.success('Case offer sent', { description: `${props.clientName} can accept it in your chat.` })
      open.value = false
    }
    catch (error) {
      apiError.value = error instanceof ApiError && error.message ? error.message : 'The offer was not sent. Try again.'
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
    form.reset(caseOfferDefaults(props.prefillTitle ?? ''))
  }
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[min(92svh,48rem)] gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 sm:max-w-128">
      <DialogHeader class="gap-1.5 border-b border-border px-4.75 md:px-7 py-4.5 text-left">
        <DialogTitle class="font-display text-xl leading-none font-normal tracking-tight">Offer {{ clientName }} a case</DialogTitle>
        <DialogDescription class="text-sm text-muted-foreground">They see it in your chat. The case opens when they accept, and you keep talking here.</DialogDescription>
      </DialogHeader>

      <div class="max-h-[min(64svh,36rem)] overflow-y-auto px-4.75 md:px-7 py-4.75">
        <form :id="formId" novalidate @submit.prevent="form.handleSubmit">
          <FieldGroup class="gap-4.5">
            <form.Field v-slot="{ field }" name="title">
              <Field :class="canopyField" :data-invalid="isInvalid(field)">
                <FieldLabel :for="field.name" :class="canopyLabel">What the case is</FieldLabel>
                <Input
                  :id="field.name"
                  :name="field.name"
                  :model-value="field.state.value"
                  :class="authInput"
                  :maxlength="OFFER_TITLE_MAX"
                  placeholder="For example: recovering your tenancy deposit"
                  :aria-invalid="isInvalid(field)"
                  :disabled="isSubmitting"
                  @blur="field.handleBlur"
                  @update:model-value="(v) => field.handleChange(String(v ?? ''))"
                />
                <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
              </Field>
            </form.Field>

            <form.Field v-slot="{ field }" name="description">
              <Field :class="canopyField" :data-invalid="isInvalid(field)">
                <FieldLabel :for="field.name" :class="canopyLabel">What you will do <span class="font-normal text-muted-foreground">(optional)</span></FieldLabel>
                <Textarea
                  :id="field.name"
                  :name="field.name"
                  :model-value="field.state.value"
                  :class="canopyTextarea"
                  rows="4"
                  :maxlength="OFFER_DESCRIPTION_MAX"
                  :aria-invalid="isInvalid(field)"
                  :disabled="isSubmitting"
                  @blur="field.handleBlur"
                  @update:model-value="(v) => field.handleChange(String(v ?? ''))"
                />
                <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
              </Field>
            </form.Field>

            <form.Field v-slot="{ field }" name="feeNote">
              <Field :class="canopyField" :data-invalid="isInvalid(field)">
                <FieldLabel :for="field.name" :class="canopyLabel">How you will charge <span class="font-normal text-muted-foreground">(optional)</span></FieldLabel>
                <Textarea
                  :id="field.name"
                  :name="field.name"
                  :model-value="field.state.value"
                  :class="canopyTextarea"
                  rows="2"
                  :maxlength="OFFER_FEE_NOTE_MAX"
                  placeholder="For example: ₦150,000, half before filing"
                  :aria-invalid="isInvalid(field)"
                  :disabled="isSubmitting"
                  @blur="field.handleBlur"
                  @update:model-value="(v) => field.handleChange(String(v ?? ''))"
                />
                <FieldDescription :class="canopyHint">Shown on the offer as you write it. Payment is between you and {{ clientName }}; nothing is paid through getalawyer.</FieldDescription>
                <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
              </Field>
            </form.Field>

            <AuthFormError :message="apiError" />
          </FieldGroup>
        </form>
      </div>

      <DialogFooter class="gap-2.5 border-t border-border px-4.75 md:px-7 py-4">
        <Button type="button" variant="line" size="pill" :disabled="isSubmitting" @click="open = false">Cancel</Button>
        <Button type="submit" :form="formId" variant="canopy" size="pill" :disabled="isSubmitting" :aria-busy="isSubmitting">{{ isSubmitting ? 'Sending…' : 'Send the offer' }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
