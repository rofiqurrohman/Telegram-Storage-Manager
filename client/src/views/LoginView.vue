<template>
  <div class="login-root">
    <!-- Animated background -->
    <div class="bg-orbs" aria-hidden="true">
      <div class="orb orb-1" />
      <div class="orb orb-2" />
      <div class="orb orb-3" />
    </div>

    <div class="login-container">
      <!-- Card -->
      <div class="login-card">
        <!-- Header -->
        <div class="login-header">
          <div class="logo-wrap">
            <svg viewBox="0 0 48 48" class="logo-svg" aria-label="Telegram logo">
              <defs>
                <linearGradient id="tg-grad-login" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#2AABEE" />
                  <stop offset="100%" style="stop-color:#229ED9" />
                </linearGradient>
              </defs>
              <circle cx="24" cy="24" r="24" fill="url(#tg-grad-login)" />
              <path
                d="M10.6 23.4c6.5-2.8 10.8-4.7 13-5.6 6.2-2.6 7.5-3 8.3-3 .2 0 .6 0 .8.3.2.2.2.4.2.6 0 .2 0 .4-.1.8-.5 5.3-2.6 18.1-3.7 24-.5 2.5-1.4 3.3-2.3 3.4-2 .2-3.5-1.3-5.4-2.6-3-2-4.7-3.2-7.6-5.2-3.4-2.3-.8-3.5.9-5.3.6-.6 10.8-9.9 11-10.7 0-.1 0-.4-.2-.5-.2-.1-.4-.1-.6 0-.3.1-4.6 2.9-12.9 8.6-1.2.8-2.3 1.2-3.3 1.2-1.1 0-3.2-.6-4.7-1.1-1.9-.6-3.4-1-3.3-2 .1-.6 1-1.2 2.8-1.9z"
                fill="white"
              />
            </svg>
          </div>
          <h1 class="login-title">Telegram Storage</h1>
          <p class="login-subtitle">
            {{
              step === 1
                ? 'Connect your Telegram API credentials'
                : step === 2
                  ? 'Enter your phone number'
                  : step === 3
                    ? 'Enter the verification code'
                    : 'Two-factor authentication'
            }}
          </p>
        </div>

        <!-- Step indicator (4 dots: API → Phone → OTP → 2FA) -->
        <div class="step-dots" role="progressbar" :aria-valuenow="step" aria-valuemin="1" aria-valuemax="4">
          <div
            v-for="s in totalSteps"
            :key="s"
            :class="['dot', step >= s ? 'dot-active' : '', step === s ? 'dot-current' : '']"
          />
        </div>

        <!-- Error message -->
        <transition name="slide-fade">
          <div v-if="error" class="error-box" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            <span>{{ error }}</span>
          </div>
        </transition>

        <!-- STEP 1 — API Credentials -->
        <transition name="step-slide" mode="out-in">
          <form v-if="step === 1" key="step1" class="step-form" @submit.prevent="handleSetup">
            <div class="field-group">
              <div class="field">
                <label for="api-id-input" class="field-label">
                  <span class="label-icon">🔑</span> API ID
                </label>
                <input
                  id="api-id-input"
                  v-model="apiId"
                  type="number"
                  class="field-input"
                  placeholder="e.g. 12345678"
                  autocomplete="off"
                  required
                  :disabled="authStore.loading"
                />
              </div>
              <div class="field">
                <label for="api-hash-input" class="field-label">
                  <span class="label-icon">🔐</span> API Hash
                </label>
                <input
                  id="api-hash-input"
                  v-model="apiHash"
                  type="text"
                  class="field-input field-mono"
                  placeholder="e.g. a3f5b1c2d4e6..."
                  autocomplete="off"
                  required
                  :disabled="authStore.loading"
                />
              </div>
              <div class="hint-box">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                Get your credentials from
                <a href="https://my.telegram.org" target="_blank" rel="noopener" class="hint-link">my.telegram.org</a>
              </div>
            </div>
            <button
              id="setup-btn"
              type="submit"
              class="btn btn-primary"
              :disabled="!apiId || !apiHash.trim() || authStore.loading"
            >
              <svg v-if="authStore.loading" class="spin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span v-else>Continue</span>
            </button>
          </form>

          <!-- STEP 2 — Phone Number -->
          <form v-else-if="step === 2" key="step2" class="step-form" @submit.prevent="handleSendCode">
            <div class="field-group">
              <div class="field">
                <label for="phone-input" class="field-label">
                  <span class="label-icon">📱</span> Phone Number
                </label>
                <input
                  id="phone-input"
                  v-model="phone"
                  type="tel"
                  class="field-input"
                  placeholder="+62 812 3456 7890"
                  autocomplete="tel"
                  required
                  :disabled="authStore.loading"
                />
              </div>
            </div>
            <button
              id="send-code-btn"
              type="submit"
              class="btn btn-primary"
              :disabled="!phone.trim() || authStore.loading"
            >
              <svg v-if="authStore.loading" class="spin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span v-else>Send Code</span>
            </button>
            <button type="button" class="btn btn-ghost" @click="step = 1; error = ''">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5M12 5l-7 7 7 7"/>
              </svg>
              Back
            </button>
          </form>

          <!-- STEP 3 — Verification Code -->
          <form v-else-if="step === 3" key="step3" class="step-form" @submit.prevent="handleVerifyCode">
            <div class="field-group">
              <div class="field">
                <label for="code-input" class="field-label">
                  <span class="label-icon">✉️</span> Verification Code
                </label>
                <input
                  id="code-input"
                  v-model="code"
                  type="text"
                  inputmode="numeric"
                  class="field-input field-otp"
                  placeholder="12345"
                  maxlength="6"
                  autocomplete="one-time-code"
                  required
                  :disabled="authStore.loading"
                />
                <span class="field-hint">Code sent to {{ phone }}</span>
              </div>
            </div>
            <button
              id="verify-code-btn"
              type="submit"
              class="btn btn-primary"
              :disabled="!code.trim() || authStore.loading"
            >
              <svg v-if="authStore.loading" class="spin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span v-else>Verify Code</span>
            </button>
            <button type="button" class="btn btn-ghost" @click="step = 2; error = ''">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5M12 5l-7 7 7 7"/>
              </svg>
              Back
            </button>
          </form>

          <!-- STEP 4 — 2FA Password -->
          <form v-else-if="step === 4" key="step4" class="step-form" @submit.prevent="handleVerifyPassword">
            <div class="field-group">
              <div class="field">
                <label for="password-input" class="field-label">
                  <span class="label-icon">🔒</span> Two-Factor Password
                </label>
                <div class="password-wrap">
                  <input
                    id="password-input"
                    v-model="password"
                    :type="showPassword ? 'text' : 'password'"
                    class="field-input"
                    placeholder="Enter your 2FA password"
                    required
                    :disabled="authStore.loading"
                  />
                  <button
                    type="button"
                    class="password-toggle"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    @click="showPassword = !showPassword"
                  >
                    <svg v-if="!showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                    <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  </button>
                </div>
                <span class="field-hint">Your account has two-factor authentication enabled</span>
              </div>
            </div>
            <button
              id="verify-password-btn"
              type="submit"
              class="btn btn-primary"
              :disabled="!password.trim() || authStore.loading"
            >
              <svg v-if="authStore.loading" class="spin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span v-else>Verify Password</span>
            </button>
          </form>
        </transition>

        <!-- Footer -->
        <p class="login-footer">
          Telegram Storage Manager &mdash; secure cloud storage via Telegram
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const totalSteps = 4
const step = ref(1) // 1=API creds, 2=phone, 3=OTP, 4=2FA

const apiId = ref<number | ''>('')
const apiHash = ref('')
const phone = ref('')
const code = ref('')
const password = ref('')
const phoneCodeHash = ref('')
const error = ref('')
const showPassword = ref(false)

onMounted(() => {
  // If credentials are already configured (not setup required), skip step 1
  if (!authStore.setupRequired) {
    step.value = 2
  }
})

async function handleSetup() {
  if (!apiId.value || !apiHash.value.trim()) return
  error.value = ''
  try {
    await authStore.setupCredentials(Number(apiId.value), apiHash.value.trim())
    step.value = 2
  } catch (e: any) {
    error.value = e.message || 'Failed to save credentials'
  }
}

async function handleSendCode() {
  error.value = ''
  try {
    phoneCodeHash.value = await authStore.sendCode(phone.value)
    step.value = 3
  } catch (e: any) {
    error.value = e.message || 'Failed to send code'
  }
}

async function handleVerifyCode() {
  error.value = ''
  try {
    const result = await authStore.verifyCode(phone.value, code.value, phoneCodeHash.value)
    if (result.requires2FA) {
      step.value = 4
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

<style scoped>
/* ─── Root ─────────────────────────────────────────────────── */
.login-root {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  padding: 1.25rem;
  background: hsl(222, 47%, 7%);
}

/* ─── Animated background orbs ─────────────────────────────── */
.bg-orbs {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  animation: float 20s ease-in-out infinite;
}
.orb-1 {
  width: min(420px, 60vw);
  height: min(420px, 60vw);
  background: rgba(42, 171, 238, 0.18);
  top: -15%;
  left: -15%;
}
.orb-2 {
  width: min(320px, 50vw);
  height: min(320px, 50vw);
  background: rgba(16, 185, 129, 0.12);
  bottom: -10%;
  right: -10%;
  animation-delay: -7s;
}
.orb-3 {
  width: min(280px, 45vw);
  height: min(280px, 45vw);
  background: rgba(139, 92, 246, 0.12);
  top: 50%;
  left: 60%;
  animation-delay: -14s;
}
@keyframes float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33%       { transform: translate(20px, -30px) scale(1.05); }
  66%       { transform: translate(-15px, 20px) scale(0.97); }
}

/* ─── Card container ────────────────────────────────────────── */
.login-container {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 440px;
  animation: fadeInUp 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}

.login-card {
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 2rem 2rem 1.5rem;
  backdrop-filter: blur(24px);
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255,255,255,0.03);
}

/* ─── Header ────────────────────────────────────────────────── */
.login-header {
  text-align: center;
  margin-bottom: 1.5rem;
}
.logo-wrap {
  display: inline-flex;
  margin-bottom: 1rem;
}
.logo-svg {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  filter: drop-shadow(0 4px 16px rgba(42, 171, 238, 0.4));
  animation: pulse-glow 3s ease-in-out infinite;
}
@keyframes pulse-glow {
  0%, 100% { filter: drop-shadow(0 4px 16px rgba(42, 171, 238, 0.4)); }
  50%       { filter: drop-shadow(0 4px 28px rgba(42, 171, 238, 0.7)); }
}
.login-title {
  font-size: 1.6rem;
  font-weight: 700;
  margin: 0 0 0.4rem;
  background: linear-gradient(135deg, #fff 30%, #38bdf8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: -0.02em;
}
.login-subtitle {
  font-size: 0.875rem;
  color: rgba(148, 163, 184, 0.9);
  margin: 0;
  min-height: 1.3em;
  transition: all 0.25s ease;
}

/* ─── Step dots ─────────────────────────────────────────────── */
.step-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-bottom: 1.25rem;
}
.dot {
  height: 6px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.12);
  transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  width: 8px;
}
.dot-active { background: rgba(56, 189, 248, 0.5); }
.dot-current { width: 24px; background: #38bdf8; }

/* ─── Error box ─────────────────────────────────────────────── */
.error-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: #f87171;
  font-size: 0.85rem;
}

/* ─── Form fields ───────────────────────────────────────────── */
.step-form {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}
.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.field-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 500;
  color: rgba(148, 163, 184, 1);
  letter-spacing: 0.01em;
}
.label-icon {
  font-size: 0.9rem;
}
.field-input {
  width: 100%;
  padding: 0.7rem 0.9rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #e2e8f0;
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
  box-sizing: border-box;
  -webkit-appearance: none;
}
.field-input::placeholder { color: rgba(148, 163, 184, 0.4); }
.field-input:focus {
  border-color: rgba(56, 189, 248, 0.6);
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.12);
  background: rgba(255, 255, 255, 0.07);
}
.field-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
/* Remove number input arrows */
.field-input[type="number"]::-webkit-outer-spin-button,
.field-input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.field-input[type="number"] { -moz-appearance: textfield; }

.field-mono { font-family: 'Courier New', Courier, monospace; letter-spacing: 0.03em; }
.field-otp {
  font-size: 1.6rem;
  font-weight: 700;
  letter-spacing: 0.5em;
  text-align: center;
  padding: 0.75rem 1rem;
}
.field-hint {
  font-size: 0.75rem;
  color: rgba(148, 163, 184, 0.7);
}

/* ─── Hint box ──────────────────────────────────────────────── */
.hint-box {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  color: rgba(148, 163, 184, 0.7);
  padding: 0.5rem 0.75rem;
  background: rgba(56, 189, 248, 0.05);
  border: 1px solid rgba(56, 189, 248, 0.1);
  border-radius: 8px;
}
.hint-link {
  color: #38bdf8;
  text-decoration: none;
  font-weight: 500;
}
.hint-link:hover { text-decoration: underline; }

/* ─── Password toggle ───────────────────────────────────────── */
.password-wrap {
  position: relative;
  display: flex;
}
.password-wrap .field-input {
  padding-right: 2.8rem;
}
.password-toggle {
  position: absolute;
  right: 0.7rem;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  color: rgba(148, 163, 184, 0.6);
  display: flex;
  align-items: center;
  padding: 0;
  transition: color 0.2s;
}
.password-toggle:hover { color: #38bdf8; }

/* ─── Buttons ───────────────────────────────────────────────── */
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0.75rem 1.25rem;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: all 0.2s ease;
  width: 100%;
  letter-spacing: 0.01em;
}
.btn:active { transform: scale(0.98); }

.btn-primary {
  background: linear-gradient(135deg, #0ea5e9, #2563eb);
  color: #fff;
  box-shadow: 0 4px 14px rgba(14, 165, 233, 0.35);
}
.btn-primary:hover:not(:disabled) {
  box-shadow: 0 6px 20px rgba(14, 165, 233, 0.5);
  filter: brightness(1.08);
}
.btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}

.btn-ghost {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(148, 163, 184, 0.9);
}
.btn-ghost:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #e2e8f0;
}

/* ─── Spinner ───────────────────────────────────────────────── */
.spin-icon {
  width: 18px;
  height: 18px;
  animation: spin 0.75s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ─── Footer ────────────────────────────────────────────────── */
.login-footer {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 0.72rem;
  color: rgba(148, 163, 184, 0.35);
}

/* ─── Step transitions ──────────────────────────────────────── */
.step-slide-enter-active {
  transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.step-slide-leave-active {
  transition: all 0.2s ease-in;
}
.step-slide-enter-from {
  opacity: 0;
  transform: translateX(28px);
}
.step-slide-leave-to {
  opacity: 0;
  transform: translateX(-28px);
}

/* ─── Error fade ────────────────────────────────────────────── */
.slide-fade-enter-active { transition: all 0.3s ease; }
.slide-fade-leave-active { transition: all 0.2s ease; }
.slide-fade-enter-from,
.slide-fade-leave-to { opacity: 0; transform: translateY(-8px); }

/* ─── Responsive ────────────────────────────────────────────── */
@media (max-width: 480px) {
  .login-root { padding: 1rem 0.875rem; align-items: flex-start; padding-top: 2rem; }
  .login-card { padding: 1.5rem 1.25rem 1.25rem; border-radius: 16px; }
  .login-title { font-size: 1.35rem; }
  .logo-svg { width: 54px; height: 54px; }
  .field-otp { font-size: 1.3rem; letter-spacing: 0.4em; }
}
@media (max-width: 360px) {
  .login-card { padding: 1.25rem 1rem 1rem; }
  .field-input { font-size: 0.875rem; }
}
</style>
