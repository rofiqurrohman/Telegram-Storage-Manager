<template>
  <div class="min-h-screen flex items-center justify-center relative overflow-hidden p-5">
    <!-- Animated background orbs -->
    <div class="absolute inset-0 overflow-hidden z-0">
      <div class="absolute w-[400px] h-[400px] rounded-full blur-[80px] opacity-40 -top-24 -left-24 bg-sky-500/30 animate-[float_20s_ease-in-out_infinite]" />
      <div class="absolute w-[300px] h-[300px] rounded-full blur-[80px] opacity-40 -bottom-12 -right-12 bg-emerald-500/20 animate-[float_20s_ease-in-out_infinite_-7s]" />
      <div class="absolute w-[250px] h-[250px] rounded-full blur-[80px] opacity-40 top-1/2 left-[60%] bg-violet-500/20 animate-[float_20s_ease-in-out_infinite_-14s]" />
    </div>

    <div class="relative z-10 w-full max-w-[420px] animate-[fadeInUp_0.6s_ease]">
      <Card class="bg-card/50 backdrop-blur-2xl border-border/50 shadow-2xl">
        <CardHeader class="text-center pb-2">
          <!-- Logo -->
          <div class="flex justify-center mb-4">
            <svg viewBox="0 0 48 48" class="w-16 h-16 animate-[pulse-glow_3s_ease-in-out_infinite] rounded-full">
              <defs>
                <linearGradient id="tg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#2AABEE"/>
                  <stop offset="100%" style="stop-color:#229ED9"/>
                </linearGradient>
              </defs>
              <circle cx="24" cy="24" r="24" fill="url(#tg-grad)"/>
              <path d="M10.6 23.4c6.5-2.8 10.8-4.7 13-5.6 6.2-2.6 7.5-3 8.3-3 .2 0 .6 0 .8.3.2.2.2.4.2.6 0 .2 0 .4-.1.8-.5 5.3-2.6 18.1-3.7 24-.5 2.5-1.4 3.3-2.3 3.4-2 .2-3.5-1.3-5.4-2.6-3-2-4.7-3.2-7.6-5.2-3.4-2.3-.8-3.5.9-5.3.6-.6 10.8-9.9 11-10.7 0-.1 0-.4-.2-.5-.2-.1-.4-.1-.6 0-.3.1-4.6 2.9-12.9 8.6-1.2.8-2.3 1.2-3.3 1.2-1.1 0-3.2-.6-4.7-1.1-1.9-.6-3.4-1-3.3-2 .1-.6 1-1.2 2.8-1.9z" fill="white"/>
            </svg>
          </div>
          <CardTitle class="text-2xl font-bold bg-gradient-to-br from-foreground to-sky-400 bg-clip-text text-transparent">
            Telegram Storage
          </CardTitle>
          <CardDescription>Login to manage your cloud storage</CardDescription>
        </CardHeader>

        <CardContent class="pt-2">
          <!-- Step indicator -->
          <div class="flex justify-center gap-2 mb-7">
            <div
              v-for="s in 3"
              :key="s"
              :class="[
                'h-2 rounded-full transition-all duration-300',
                step >= s ? 'bg-sky-500' : 'bg-muted',
                step === s ? 'w-6' : 'w-2'
              ]"
            />
          </div>

          <!-- Error message -->
          <transition name="slide-fade">
            <div v-if="error" class="flex items-center gap-2 px-4 py-3 mb-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              <span>✕</span>
              {{ error }}
            </div>
          </transition>

          <!-- Step 1: Phone Number -->
          <transition name="step-slide" mode="out-in">
            <form v-if="step === 1" key="step1" class="flex flex-col gap-5" @submit.prevent="handleSendCode">
              <div class="flex flex-col gap-1.5">
                <label for="phone-input" class="text-sm font-medium text-muted-foreground">
                  Phone Number
                </label>
                <Input
                  id="phone-input"
                  v-model="phone"
                  type="tel"
                  placeholder="+62 812 3456 7890"
                  autocomplete="tel"
                  required
                  :disabled="authStore.loading"
                />
              </div>
              <Button
                id="send-code-btn"
                type="submit"
                class="w-full"
                size="lg"
                :disabled="!phone.trim() || authStore.loading"
              >
                <Loader2 v-if="authStore.loading" class="animate-spin" />
                <span v-else>Send Code</span>
              </Button>
            </form>

            <!-- Step 2: Verification Code -->
            <form v-else-if="step === 2" key="step2" class="flex flex-col gap-5" @submit.prevent="handleVerifyCode">
              <div class="flex flex-col gap-1.5">
                <label for="code-input" class="text-sm font-medium text-muted-foreground">
                  Verification Code
                </label>
                <Input
                  id="code-input"
                  v-model="code"
                  type="text"
                  class="text-2xl tracking-[0.4em] text-center font-semibold"
                  placeholder="12345"
                  maxlength="6"
                  autocomplete="one-time-code"
                  required
                  :disabled="authStore.loading"
                />
                <span class="text-xs text-muted-foreground">Code sent to {{ phone }}</span>
              </div>
              <Button
                id="verify-code-btn"
                type="submit"
                class="w-full"
                size="lg"
                :disabled="!code.trim() || authStore.loading"
              >
                <Loader2 v-if="authStore.loading" class="animate-spin" />
                <span v-else>Verify Code</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                class="w-full"
                size="lg"
                @click="step = 1; error = ''"
              >
                <ArrowLeft class="size-4" />
                Back
              </Button>
            </form>

            <!-- Step 3: 2FA Password -->
            <form v-else-if="step === 3" key="step3" class="flex flex-col gap-5" @submit.prevent="handleVerifyPassword">
              <div class="flex flex-col gap-1.5">
                <label for="password-input" class="text-sm font-medium text-muted-foreground">
                  Two-Factor Password
                </label>
                <Input
                  id="password-input"
                  v-model="password"
                  type="password"
                  placeholder="Enter your 2FA password"
                  required
                  :disabled="authStore.loading"
                />
                <span class="text-xs text-muted-foreground">Your account has 2FA enabled</span>
              </div>
              <Button
                id="verify-password-btn"
                type="submit"
                class="w-full"
                size="lg"
                :disabled="!password.trim() || authStore.loading"
              >
                <Loader2 v-if="authStore.loading" class="animate-spin" />
                <span v-else>Verify Password</span>
              </Button>
            </form>
          </transition>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2, ArrowLeft } from 'lucide-vue-next'

const router = useRouter()
const authStore = useAuthStore()

const step = ref(1)
const phone = ref('')
const code = ref('')
const password = ref('')
const phoneCodeHash = ref('')
const error = ref('')

async function handleSendCode() {
  error.value = ''
  try {
    phoneCodeHash.value = await authStore.sendCode(phone.value)
    step.value = 2
  } catch (e: any) {
    error.value = e.message || 'Failed to send code'
  }
}

async function handleVerifyCode() {
  error.value = ''
  try {
    const result = await authStore.verifyCode(phone.value, code.value, phoneCodeHash.value)
    if (result.requires2FA) {
      step.value = 3
    } else {
      router.push('/dashboard')
    }
  } catch (e: any) {
    error.value = e.message || 'Invalid code'
  }
}

async function handleVerifyPassword() {
  error.value = ''
  try {
    await authStore.verifyPassword(password.value)
    router.push('/dashboard')
  } catch (e: any) {
    error.value = e.message || 'Invalid password'
  }
}
</script>

<style>
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Step transitions */
.step-slide-enter-active {
  transition: all 0.35s cubic-bezier(0.21, 1.02, 0.73, 1);
}
.step-slide-leave-active {
  transition: all 0.2s ease-in;
}
.step-slide-enter-from {
  opacity: 0;
  transform: translateX(30px);
}
.step-slide-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}

.slide-fade-enter-active {
  transition: all 0.3s ease;
}
.slide-fade-leave-active {
  transition: all 0.2s ease;
}
.slide-fade-enter-from,
.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
