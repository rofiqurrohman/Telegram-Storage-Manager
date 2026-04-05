<template>
  <TooltipProvider>
  <div id="telegram-app" class="dark min-h-screen">
    <router-view v-slot="{ Component, route }">
      <transition name="page-fade" mode="out-in">
        <component :is="Component" :key="route.path" />
      </transition>
    </router-view>

    <!-- Toast notifications -->
    <Teleport to="body">
      <div v-if="toasts.length" class="fixed top-6 right-6 z-[10000] flex flex-col gap-2.5 max-w-[380px]">
        <transition-group name="toast">
          <div
            v-for="toast in toasts"
            :key="toast.id"
            :class="[
              'flex items-center gap-2.5 px-5 py-3.5 rounded-xl backdrop-blur-xl border text-sm shadow-lg',
              'bg-card/95 text-card-foreground',
              toast.type === 'success' ? 'border-emerald-500/30' : '',
              toast.type === 'error' ? 'border-red-500/30' : '',
              toast.type === 'info' ? 'border-sky-500/30' : ''
            ]"
          >
            <span :class="[
              'text-base font-bold',
              toast.type === 'success' ? 'text-emerald-400' : '',
              toast.type === 'error' ? 'text-red-400' : '',
              toast.type === 'info' ? 'text-sky-400' : ''
            ]">
              {{ toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : 'ℹ' }}
            </span>
            <span>{{ toast.message }}</span>
          </div>
        </transition-group>
      </div>
    </Teleport>
  </div>
  </TooltipProvider>
</template>

<script setup lang="ts">
import { ref, provide } from 'vue'
import { TooltipProvider } from '@/components/ui/tooltip'

interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

const toasts = ref<Toast[]>([])
let toastId = 0

function showToast(message: string, type: Toast['type'] = 'info') {
  const id = ++toastId
  toasts.value.push({ id, message, type })
  setTimeout(() => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }, 4000)
}

provide('showToast', showToast)
</script>

<style>
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.page-fade-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}

.toast-enter-active {
  transition: all 0.35s cubic-bezier(0.21, 1.02, 0.73, 1);
}
.toast-leave-active {
  transition: all 0.25s ease-in;
}
.toast-enter-from {
  opacity: 0;
  transform: translateX(60px) scale(0.9);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(60px) scale(0.9);
}
</style>
