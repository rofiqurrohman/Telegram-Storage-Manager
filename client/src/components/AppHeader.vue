<template>
  <header
    class="flex items-center justify-between px-6 py-3 bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-[10]"
  >
    <div class="flex items-center gap-3">
      <svg viewBox="0 0 48 48" class="w-9 h-9">
        <defs>
          <linearGradient id="hdr-tg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color: #2aabee" />
            <stop offset="100%" style="stop-color: #229ed9" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="24" fill="url(#hdr-tg)" />
        <path
          d="M10.6 23.4c6.5-2.8 10.8-4.7 13-5.6 6.2-2.6 7.5-3 8.3-3 .2 0 .6 0 .8.3.2.2.2.4.2.6 0 .2 0 .4-.1.8-.5 5.3-2.6 18.1-3.7 24-.5 2.5-1.4 3.3-2.3 3.4-2 .2-3.5-1.3-5.4-2.6-3-2-4.7-3.2-7.6-5.2-3.4-2.3-.8-3.5.9-5.3.6-.6 10.8-9.9 11-10.7 0-.1 0-.4-.2-.5-.2-.1-.4-.1-.6 0-.3.1-4.6 2.9-12.9 8.6-1.2.8-2.3 1.2-3.3 1.2-1.1 0-3.2-.6-4.7-1.1-1.9-.6-3.4-1-3.3-2 .1-.6 1-1.2 2.8-1.9z"
          fill="white"
        />
      </svg>
      <div class="flex items-center gap-2.5">
        <h1 class="text-lg font-bold bg-gradient-to-br from-foreground to-sky-400 bg-clip-text text-transparent">
          Telegram Storage
        </h1>
        <Badge variant="outline" class="hidden sm:inline-flex text-sky-400 border-sky-400/20 bg-sky-400/10">
          Manager
        </Badge>
      </div>
    </div>

    <div class="flex items-center gap-4">
      <div v-if="authStore.user" class="flex items-center gap-2.5">
        <Avatar class="h-8 w-8">
          <AvatarFallback class="bg-gradient-to-br from-sky-500 to-sky-700 text-white text-xs font-bold">
            {{ initials }}
          </AvatarFallback>
        </Avatar>
        <div class="hidden sm:flex flex-col">
          <span class="text-sm font-semibold leading-tight">
            {{ authStore.user.firstName }} {{ authStore.user.lastName || '' }}
          </span>
          <span class="text-xs text-muted-foreground">{{ authStore.user.phone }}</span>
        </div>
      </div>
      <Button id="logout-btn" variant="outline" size="sm" @click="handleLogout">
        <LogOut class="size-4" />
        Logout
      </Button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LogOut } from 'lucide-vue-next';

const router = useRouter();
const authStore = useAuthStore();

const initials = computed(() => {
  const u = authStore.user;
  if (!u) return '?';
  const f = u.firstName?.[0] || '';
  const l = u.lastName?.[0] || '';
  return (f + l).toUpperCase() || '?';
});

async function handleLogout() {
  await authStore.logout();
  router.push('/login');
}
</script>

<style scoped>
@media (max-width: 480px) {
  header {
    padding-left: 1rem;
    padding-right: 1rem;
  }
}
</style>
