<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useBookings } from '~/composables/useBookings'
import { joinDetailsPayload, joinDetailsSchema, MEETING_ADDRESS_MAX, MEETING_LINK_MAX } from '~/lib/join-details'

/**
 * Lets the lawyer add or change how the client joins a booking after it was
 * made: the meeting link for a video consultation, or the address for one in
 * person. Saving a new one emails it to the client (the server does that).
 */
const props = defineProps<{
  bookingId: string
  kind: 'link' | 'address'
  current: string | null
}>()

const { useUpdateLawyerBooking } = useBookings()
const { mutateAsync: save, isPending: saving } = useUpdateLawyerBooking()

const editing = ref(false)
const apiError = ref('')
const isLink = computed(() => props.kind === 'link')
const LINK_PLACEHOLDER = 'https://meet.google.com/…'

const form = useForm({
  defaultValues: { value: '' },
  // The kind is fixed for each booking, so its schema is too.
  validators: { onChange: joinDetailsSchema(props.kind) },
  listeners: {
    onBlur: ({ fieldApi }) => {
      fieldApi.validate('change')
    },
  },
  onSubmit: async ({ value }) => {
    apiError.value = ''
    try {
      await save({ id: props.bookingId, data: joinDetailsPayload(props.kind, value) })
      editing.value = false
      toast.success(isLink.value ? 'Meeting link saved' : 'Address saved', {
        description: value.value.trim() ? 'The client has been emailed it.' : undefined,
      })
    }
    catch (problem) {
      apiError.value = (problem as Error)?.message || 'We could not save it. Try again.'
    }
  },
})

const { isInvalid } = useAuthFieldInvalid(form)
const fieldId = useId()

function start() {
  apiError.value = ''
  form.reset({ value: props.current ?? '' })
  editing.value = true
}
</script>

<template>
  <form v-if="editing" class="mt-3.5 grid gap-2.5" novalidate @submit.prevent="form.handleSubmit">
    <form.Field v-slot="{ field }" name="value">
      <Field :class="canopyField" :data-invalid="isInvalid(field)">
        <FieldLabel :for="fieldId" :class="canopyLabel">{{ isLink ? 'Meeting link' : 'Address' }}</FieldLabel>
        <Input
          :id="fieldId"
          :name="isLink ? 'meeting-link' : 'meeting-address'"
          :model-value="field.state.value"
          :type="isLink ? 'url' : 'text'"
          :maxlength="isLink ? MEETING_LINK_MAX : MEETING_ADDRESS_MAX"
          :placeholder="isLink ? LINK_PLACEHOLDER : 'Where to meet'"
          :class="authInput"
          :aria-invalid="isInvalid(field)"
          :disabled="saving"
          @blur="field.handleBlur"
          @update:model-value="(v) => field.handleChange(String(v ?? ''))"
        />
        <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
      </Field>
    </form.Field>
    <AuthFormError :message="apiError" />
    <div class="flex flex-wrap gap-2">
      <Button type="submit" variant="canopy" size="pill-sm" :disabled="saving" :aria-busy="saving">{{ saving ? 'Saving…' : 'Save' }}</Button>
      <Button type="button" variant="line" size="pill-sm" :disabled="saving" @click="editing = false">Cancel</Button>
    </div>
  </form>
  <button v-else type="button" class="mt-2.5 min-h-11 cursor-pointer text-sm font-medium underline underline-offset-3" @click="start">
    {{ current ? (isLink ? 'Change the link' : 'Change the address') : (isLink ? 'Add the meeting link' : 'Add the address') }}
  </button>
</template>
