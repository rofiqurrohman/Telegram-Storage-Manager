import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApi } from '@/composables/useApi'

interface TelegramUser {
  id: string
  firstName: string
  lastName?: string
  username?: string
  phone: string
}

export const useAuthStore = defineStore('auth', () => {
  const api = useApi()

  const authenticated = ref(false)
  const user = ref<TelegramUser | null>(null)
  const checked = ref(false)
  const loading = ref(false)
  const setupRequired = ref(false)

  async function checkStatus() {
    try {
      const data = await api.get<{ authenticated: boolean; user?: TelegramUser; setupRequired?: boolean }>(
        '/api/auth/status'
      )
      authenticated.value = data.authenticated
      user.value = data.user || null
      setupRequired.value = data.setupRequired ?? false
    } catch {
      authenticated.value = false
      user.value = null
      setupRequired.value = true
    } finally {
      checked.value = true
    }
  }

  async function setupCredentials(apiId: number, apiHash: string): Promise<void> {
    loading.value = true
    try {
      await api.post<{ success: boolean }>('/api/auth/setup', { apiId, apiHash })
      setupRequired.value = false
    } finally {
      loading.value = false
    }
  }

  async function sendCode(phone: string): Promise<string> {
    loading.value = true
    try {
      const data = await api.post<{ phoneCodeHash: string }>('/api/auth/send-code', { phone })
      return data.phoneCodeHash
    } finally {
      loading.value = false
    }
  }

  async function verifyCode(phone: string, code: string, phoneCodeHash: string): Promise<{ requires2FA?: boolean }> {
    loading.value = true
    try {
      const data = await api.post<{ session?: string; user?: TelegramUser; requires2FA?: boolean }>(
        '/api/auth/verify-code',
        { phone, code, phoneCodeHash }
      )
      if (data.requires2FA) {
        return { requires2FA: true }
      }
      authenticated.value = true
      user.value = data.user || null
      return {}
    } finally {
      loading.value = false
    }
  }

  async function verifyPassword(password: string) {
    loading.value = true
    try {
      const data = await api.post<{ session: string; user: TelegramUser }>(
        '/api/auth/verify-password',
        { password }
      )
      authenticated.value = true
      user.value = data.user
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await api.post('/api/auth/logout', {})
    } catch {
      // ignore
    }
    authenticated.value = false
    user.value = null
    // After logout, we still have api creds, so setupRequired stays false
  }

  return {
    authenticated,
    user,
    checked,
    loading,
    setupRequired,
    checkStatus,
    setupCredentials,
    sendCode,
    verifyCode,
    verifyPassword,
    logout,
  }
})
