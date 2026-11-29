<script setup lang="ts">
import { Loading03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/vue'
import { Button } from '@/components/ui/button'
import { authClient } from '~/lib/auth-client'
import { safeNextPath, verifyEmailOutcome, type VerifyEmailOutcome } from '~/lib/verify-email'

/**
 * Where the "confirm your email" link opens. The email links here rather than
 * to the API, so people see getalawyer.ng, and so opening the link does
 * nothing by itself: this page asks the API once it is open in a browser.
 * Then it goes on to `next` (a path on this site; the dashboard by default),
 * which says it is done.
 */
definePageMeta({ layout: 'focus' })

useHead({ title: 'Confirming your email' })
useSeoMeta({ description: 'Confirming your email address.' })

const route = useRoute()
const { session, refetchSession } = useAuth()

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))
const next = computed(() => safeNextPath(route.query.next))

const outcome = ref<VerifyEmailOutcome | 'checking'>('checking')

async function confirm() {
  outcome.value = 'checking'
  if (!token.value) {
    outcome.value = 'invalid'
    return
  }
  try {
    const { error } = await authClient.verifyEmail({ query: { token: token.value } })
    outcome.value = verifyEmailOutcome(error)
  }
  catch {
    outcome.value = 'unreachable'
  }
  if (outcome.value === 'confirmed') {
    // Signed in by the confirmation (or already); the next page shows it is done.
    await refetchSession()
    await navigateTo(next.value, { replace: true })
  }
}

onMounted(confirm)

// ───────── a new link, for an expired one ─────────
const signedIn = computed(() => Boolean(session.value?.user))
const sending = ref(false)
const sent = ref(false)
const sendProblem = ref('')

async function sendNewLink() {
  const email = session.value?.user?.email
  if (!email || sending.value) return
  sending.value = true
  sendProblem.value = ''
  try {
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: `${window.location.origin}/dashboard?emailVerified=1`,
    })
    // Confirmed meanwhile (an older link was used): nothing to send, go on.
    if (error?.code === 'EMAIL_ALREADY_VERIFIED') {
      await refetchSession()
      await navigateTo(next.value, { replace: true })
    }
    else if (error) sendProblem.value = error.message || 'We could not send a new link. Try again.'
    else sent.value = true
  }
  catch {
    sendProblem.value = 'We could not send a new link. Try again.'
  }
  finally {
    sending.value = false
  }
}

const COPY: Record<VerifyEmailOutcome | 'checking', { title: string, line: string }> = {
  checking: { title: 'Confirming your email', line: 'This takes a moment.' },
  confirmed: { title: 'Email confirmed', line: 'Taking you on.' },
  expired: { title: 'This link has expired', line: 'Links to confirm your email last an hour. Get a new one and use it within the hour.' },
  invalid: { title: 'This link does not work', line: 'It may have been copied only in part. Get a new link from your dashboard.' },
  other_account: { title: 'This link is for another account', line: 'You are signed in to a different account here. Sign out, then open the link again.' },
  unreachable: { title: 'We could not confirm your email', line: 'Check your connection and try again. Nothing is lost.' },
}

const copy = computed(() => COPY[outcome.value])
const busy = computed(() => outcome.value === 'checking' || outcome.value === 'confirmed')
</script>

<template>
  <section aria-labelledby="verify-title" aria-live="polite" class="rounded-panel border border-border bg-card p-6 md:p-8 text-center max-sm:rounded-2xl">
    <span
      aria-hidden="true"
      class="mx-auto grid size-14 place-items-center rounded-full"
      :class="outcome === 'confirmed' ? 'bg-mint text-deep' : busy ? 'bg-muted text-foreground' : 'bg-warning/15 text-warning-subtle-foreground'"
    >
      <HugeiconsIcon v-if="outcome === 'checking'" :icon="Loading03Icon" class="size-6 motion-safe:animate-spin" />
      <CanopyGlyph v-else-if="outcome === 'confirmed'" name="tick" :size="24" :stroke="2.4" />
      <CanopyGlyph v-else-if="outcome === 'expired'" name="clock" :size="22" />
      <CanopyGlyph v-else name="mail" :size="22" />
    </span>

    <h1 id="verify-title" class="mt-4.5 font-display text-2xl leading-tight font-normal tracking-tight text-balance">{{ copy.title }}</h1>
    <p class="mx-auto mt-2 max-w-88 text-muted-foreground">{{ sent ? 'We have sent a new link. Open it from the email within the hour.' : copy.line }}</p>
    <p v-if="sendProblem" role="alert" class="mt-3 text-sm font-medium text-destructive">{{ sendProblem }}</p>

    <div v-if="!busy" class="mt-6 flex flex-wrap justify-center gap-2">
      <template v-if="outcome === 'expired' && !sent">
        <Button v-if="signedIn" variant="canopy" size="pill" :disabled="sending" :aria-busy="sending" @click="sendNewLink">
          {{ sending ? 'Sending…' : 'Send a new link' }}
        </Button>
        <Button v-else as-child variant="canopy" size="pill">
          <NuxtLink :to="{ path: '/login', query: { redirect: '/dashboard' } }">Sign in for a new link</NuxtLink>
        </Button>
      </template>
      <Button v-else-if="outcome === 'unreachable'" variant="canopy" size="pill" @click="confirm">Try again</Button>
      <Button as-child variant="line" size="pill">
        <NuxtLink :to="signedIn ? '/dashboard' : '/login'">{{ signedIn ? 'Go to your dashboard' : 'Sign in' }}</NuxtLink>
      </Button>
    </div>
  </section>
</template>
