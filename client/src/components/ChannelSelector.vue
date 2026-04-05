<template>
  <div class="flex flex-col h-full">
    <div class="m-4">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Channels ({{ channels?.length }})
        </h2>
        <Button
          id="refresh-channels-btn"
          variant="ghost"
          size="icon-sm"
          :disabled="loading"
          title="Refresh channels"
          @click="$emit('refresh')"
        >
          <RefreshCw :class="['size-4', loading && 'animate-spin']" />
        </Button>
      </div>

      <Input v-model="searchQuery" placeholder="Search channels..." size="sm" class="" />
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading && !channels.length" class="px-4 pb-3 flex flex-col gap-2">
      <div v-for="i in 5" :key="i" class="flex items-center gap-3 p-3">
        <Skeleton class="w-9 h-9 rounded-full" />
        <div class="flex-1 flex flex-col gap-1.5">
          <Skeleton class="h-3 w-[70%]" />
          <Skeleton class="h-2.5 w-[40%]" />
        </div>
      </div>
    </div>

    <!-- Channel list -->
    <ScrollArea v-else class="flex-1 overflow-auto">
      <div class="px-2 pb-3">
        <div v-if="!channels.length" class="py-8 px-4 text-center text-muted-foreground text-sm">No channels found</div>
        <button
          v-for="ch in filteredChannels"
          :key="ch.id"
          :id="`channel-${ch.id}`"
          :class="[
            'flex items-center gap-3 w-full p-2.5 px-3 rounded-lg text-left transition-all duration-150 relative group',
            selectedId === ch.id ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50 text-foreground',
          ]"
          @click="$emit('select', ch.id)"
        >
          <!-- Active indicator -->
          <div
            v-if="selectedId === ch.id"
            class="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] bg-sky-500 rounded-r-sm"
          />

          <div
            :class="[
              'w-9 h-9 flex items-center justify-center rounded-full text-lg shrink-0',
              ch.isChannel ? 'bg-sky-500/10' : 'bg-emerald-500/10',
            ]"
          >
            {{ ch.isChannel ? '📢' : '👥' }}
          </div>

          <div class="flex flex-col min-w-0 flex-1">
            <span class="text-sm font-medium truncate">{{ ch.title }}</span>
            <span class="text-xs text-muted-foreground truncate">
              {{ ch.isChannel ? 'Channel' : ch.isMegagroup ? 'Supergroup' : 'Group' }}
              {{ ch.username ? `· @${ch.username}` : '' }}
            </span>
          </div>

          <div v-if="selectedId === ch.id" class="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
        </button>
      </div>
    </ScrollArea>
  </div>
</template>

<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RefreshCw } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { computed, ref } from 'vue';

interface Channel {
  id: string;
  title: string;
  username?: string;
  participantsCount?: number;
  isChannel: boolean;
  isGroup: boolean;
  isMegagroup: boolean;
}

const props = defineProps<{
  channels: Channel[];
  selectedId: string;
  loading: boolean;
}>();

defineEmits<{
  select: [id: string];
  refresh: [];
}>();

const searchQuery = ref('');

const filteredChannels = computed(() => {
  // Implement filtering logic here if needed
  return props.channels.filter((ch) => ch.title.toLowerCase().includes(searchQuery.value.toLowerCase()));
});
</script>
