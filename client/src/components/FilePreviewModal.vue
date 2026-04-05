<template>
  <Dialog :open="open" @update:open="handleClose">
    <DialogContent
      :show-close-button="false"
      class="file-preview-dialog z-[1000] bg-black/95 backdrop-blur-xl border-white/10 p-0 sm:max-w-[90vw] max-w-[98vw] max-h-[95vh] overflow-hidden"
    >
      <!-- Header bar -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/60">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <div class="w-8 h-8 flex items-center justify-center text-base bg-white/10 rounded-lg shrink-0">
            {{ isVideo ? '🎬' : '🖼️' }}
          </div>
          <div class="flex flex-col min-w-0">
            <span class="text-sm font-medium text-white truncate">{{ fileName }}</span>
            <span class="text-xs text-white/50">{{ formatSize(fileSize) }}</span>
          </div>
        </div>
        <div class="flex items-center gap-1.5">
          <!-- Zoom controls (image only) -->
          <template v-if="!isVideo && previewUrl">
            <Button
              id="preview-zoom-out"
              variant="ghost"
              size="icon-sm"
              class="text-white/70 hover:text-white hover:bg-white/10"
              @click="zoomOut"
              :disabled="zoomLevel <= 0.25"
            >
              <ZoomOut class="size-4" />
            </Button>
            <span class="text-xs text-white/50 w-12 text-center tabular-nums">{{ Math.round(zoomLevel * 100) }}%</span>
            <Button
              id="preview-zoom-in"
              variant="ghost"
              size="icon-sm"
              class="text-white/70 hover:text-white hover:bg-white/10"
              @click="zoomIn"
              :disabled="zoomLevel >= 5"
            >
              <ZoomIn class="size-4" />
            </Button>
            <Button
              id="preview-zoom-reset"
              variant="ghost"
              size="icon-sm"
              class="text-white/70 hover:text-white hover:bg-white/10"
              @click="zoomReset"
            >
              <Maximize2 class="size-4" />
            </Button>
            <Separator orientation="vertical" class="h-5 bg-white/10 mx-1" />
          </template>
          <!-- Download -->
          <Button
            id="preview-download-btn"
            variant="ghost"
            size="icon-sm"
            class="text-white/70 hover:text-white hover:bg-white/10"
            @click="$emit('download', messageId, fileName)"
          >
            <Download class="size-4" />
          </Button>
          <!-- Close -->
          <Button
            id="preview-close-btn"
            variant="ghost"
            size="icon-sm"
            class="text-white/70 hover:text-white hover:bg-white/10"
            @click="handleClose(false)"
          >
            <X class="size-4" />
          </Button>
        </div>
      </div>

      <!-- Content area -->
      <div
        ref="contentRef"
        class="relative flex items-center justify-center overflow-auto"
        style="height: calc(95vh - 60px); min-height: 300px"
        @wheel.prevent="handleWheel"
      >
        <!-- Loading state -->
        <div v-if="loading" class="flex flex-col items-center gap-4">
          <div class="relative">
            <div class="w-16 h-16 rounded-full border-2 border-white/10 border-t-sky-400 animate-spin" />
          </div>
          <span class="text-sm text-white/50">Loading preview...</span>
        </div>

        <!-- Error state -->
        <div v-else-if="error" class="flex flex-col items-center gap-3 text-center px-6">
          <div class="w-14 h-14 flex items-center justify-center rounded-full bg-red-500/10">
            <X class="size-6 text-red-400" />
          </div>
          <p class="text-sm text-white/70">{{ error }}</p>
          <Button
            variant="outline"
            size="sm"
            class="border-white/20 text-white/70 hover:text-white"
            @click="loadPreview"
          >
            <RefreshCw class="size-3.5" />
            Retry
          </Button>
        </div>

        <!-- Image preview -->
        <div
          v-else-if="previewUrl && !isVideo"
          class="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
          @mousedown="startDrag"
          @mousemove="onDrag"
          @mouseup="stopDrag"
          @mouseleave="stopDrag"
        >
          <img
            :src="previewUrl"
            :alt="fileName"
            class="max-w-none transition-transform duration-150 ease-out select-none"
            :style="{
              transform: `scale(${zoomLevel}) translate(${panX / zoomLevel}px, ${panY / zoomLevel}px)`,
              maxWidth: zoomLevel <= 1 ? '100%' : 'none',
              maxHeight: zoomLevel <= 1 ? '100%' : 'none',
            }"
            draggable="false"
          />
        </div>

        <!-- Video preview -->
        <div v-else-if="previewUrl && isVideo" class="w-full h-full flex items-center justify-center p-4">
          <video
            :src="previewUrl"
            controls
            autoplay
            class="max-w-full max-h-full rounded-lg shadow-2xl"
            :style="{ maxHeight: 'calc(95vh - 100px)' }"
          >
            Your browser does not support the video tag
          </video>
        </div>
      </div>

      <!-- Visually hidden title for accessibility -->
      <DialogTitle class="sr-only">Preview: {{ fileName }}</DialogTitle>
      <DialogDescription class="sr-only">Preview of {{ fileName }}</DialogDescription>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { X, Download, ZoomIn, ZoomOut, Maximize2, RefreshCw } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  channelId: string;
  messageId: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  download: [messageId: number, fileName: string];
}>();

const loading = ref(false);
const error = ref('');
const previewUrl = ref('');
const contentRef = ref<HTMLElement | null>(null);

// Zoom state
const zoomLevel = ref(1);
const panX = ref(0);
const panY = ref(0);
const isDragging = ref(false);
const dragStartX = ref(0);
const dragStartY = ref(0);
const panStartX = ref(0);
const panStartY = ref(0);

const isVideo = computed(() => props.mimeType.startsWith('video/'));

function handleClose(value: boolean) {
  if (!value) {
    cleanup();
  }
  emit('update:open', value);
}

function cleanup() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = '';
  }
  error.value = '';
  zoomLevel.value = 1;
  panX.value = 0;
  panY.value = 0;
}

async function loadPreview() {
  if (!props.channelId || !props.messageId) return;
  loading.value = true;
  error.value = '';

  try {
    const res = await fetch(`/api/files/${props.channelId}/${props.messageId}/preview`);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.error || 'Failed to load preview');
    }
    const blob = await res.blob();
    previewUrl.value = URL.createObjectURL(blob);
  } catch (e: any) {
    error.value = e.message || 'Failed to load preview';
  } finally {
    loading.value = false;
  }
}

// Zoom functions
function zoomIn() {
  zoomLevel.value = Math.min(zoomLevel.value * 1.3, 5);
}

function zoomOut() {
  zoomLevel.value = Math.max(zoomLevel.value / 1.3, 0.25);
  if (zoomLevel.value <= 1) {
    panX.value = 0;
    panY.value = 0;
  }
}

function zoomReset() {
  zoomLevel.value = 1;
  panX.value = 0;
  panY.value = 0;
}

function handleWheel(e: WheelEvent) {
  if (isVideo.value) return;
  if (e.deltaY < 0) {
    zoomIn();
  } else {
    zoomOut();
  }
}

// Pan functions
function startDrag(e: MouseEvent) {
  if (zoomLevel.value <= 1) return;
  isDragging.value = true;
  dragStartX.value = e.clientX;
  dragStartY.value = e.clientY;
  panStartX.value = panX.value;
  panStartY.value = panY.value;
}

function onDrag(e: MouseEvent) {
  if (!isDragging.value) return;
  panX.value = panStartX.value + (e.clientX - dragStartX.value);
  panY.value = panStartY.value + (e.clientY - dragStartY.value);
}

function stopDrag() {
  isDragging.value = false;
}

// Keyboard shortcuts
function handleKeydown(e: KeyboardEvent) {
  if (!props.open) return;
  if (e.key === 'Escape') {
    handleClose(false);
  } else if (e.key === '+' || e.key === '=') {
    zoomIn();
  } else if (e.key === '-') {
    zoomOut();
  } else if (e.key === '0') {
    zoomReset();
  }
}

watch(
  () => props.open,
  (newVal) => {
    if (newVal) {
      loadPreview();
      window.addEventListener('keydown', handleKeydown);
    } else {
      cleanup();
      window.removeEventListener('keydown', handleKeydown);
    }
  },
);

onUnmounted(() => {
  cleanup();
  window.removeEventListener('keydown', handleKeydown);
});

function formatSize(bytes: number): string {
  if (!bytes) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}
</script>

<style scoped>
.file-preview-dialog {
  animation: preview-fade-in 0.2s ease;
}

@keyframes preview-fade-in {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}
</style>
