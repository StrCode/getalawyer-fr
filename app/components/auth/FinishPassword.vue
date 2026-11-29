<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { httpClient } from '~/lib/api/client'
import { authPasswordSchema } from '~/lib/auth-password'

/**
 * Finish a phone sign-up that never got its password.
 *
 * Phone sign-up verifies the number first (which creates the account and signs
 * the person in) and saves the password in a second request. If that request
 * never lands, the account has no password and the person could not sign in
 * again. This asks the server whether a password exists and, if not, lets them
 * set one while they are still signed in. It renders nothing otherwise.
 */
const { session } = useAuth()
const { setPasswordAfterVerify } = usePhoneAuth()

// Only phone accounts can be in this state; do not ask for anyone else.
const hasPhone = computed(() => Boolean((session.value?.user as { phoneNumber?: string | null } | undefined)?.phoneNumber))
const missing = ref(false)

onMounted(async () => {
  if (!hasPhone.value) return
  try {
    const result = await httpClient.getAuth<{ hasPassword: boolean }>('/api/account/password-status')
    missing.value = result?.hasPassword === false
  }
  catch {
    // Could not ask: say nothing rather than alarm someone whose password is fine.
  }
})

const apiError = ref('')
const saving = ref(false)

const form = useForm({
  defaultValues: { password: '' },
  validators: { onChange: z.object({ password: authPasswordSchema }) },
  listeners: {
    onBlur: ({ fieldApi }) => {
      fieldApi.validate('change')
    },
  },
  onSubmit: async ({ value }) => {
    saving.value = true
    apiError.value = ''
    try {
      const { error: saveError } = await setPasswordAfterVerify(value.password)
      if (saveError) {
        apiError.value = saveError.message || 'We could not save your password. Try again.'
        return
      }
      missing.value = false
      toast.success('Password saved', { description: 'Use it with your phone number the next time you sign in.' })
    }
    finally {
      saving.value = false
    }
  },
})

const { isInvalid } = useAuthFieldInvalid(form)
</script>

<template>
  <form v-if="missing" class="mb-5.5 rounded-card border border-warning/30 bg-warning/10 p-4" novalidate @submit.prevent="form.handleSubmit">
    <h2 class="font-display text-lg font-normal tracking-tight text-warning-subtle-foreground">Set your password</h2>
    <p class="mt-1 text-base text-warning-subtle-foreground">
      Your phone number is confirmed, but your password was not saved. Set one now, or you will not be able to sign in again.
    </p>
    <form.Field v-slot="{ field }" name="password">
      <Field :class="canopyField" class="mt-3" :data-invalid="isInvalid(field)">
        <FieldLabel for="finish-password" :class="canopyLabel">Password</FieldLabel>
        <AuthPasswordInput
          id="finish-password"
          name="new-password"
          :model-value="field.state.value"
          autocomplete="new-password"
          placeholder="At least 8 characters"
          :aria-invalid="isInvalid(field)"
          :disabled="saving"
          @blur="field.handleBlur"
          @update:model-value="(v) => field.handleChange(String(v ?? ''))"
        />
        <FieldDescription :class="canopyHint">At least 8 characters, with one uppercase letter and one number.</FieldDescription>
        <FieldError v-if="isInvalid(field)" :errors="field.state.meta.errors" />
      </Field>
    </form.Field>
    <AuthFormError :message="apiError" class="mt-2" />
    <AuthSubmit :loading="saving" class="mt-3">Save password</AuthSubmit>
  </form>
</template>
