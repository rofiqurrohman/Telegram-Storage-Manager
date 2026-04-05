import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/dashboard',
      name: 'Dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
  ],
})

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()

  // First load: check auth status
  if (!authStore.checked) {
    await authStore.checkStatus()
  }

  if (to.meta.requiresAuth && !authStore.authenticated) {
    next({ name: 'Login' })
  } else if (to.meta.requiresGuest && authStore.authenticated) {
    next({ name: 'Dashboard' })
  } else {
    next()
  }
})

export default router
