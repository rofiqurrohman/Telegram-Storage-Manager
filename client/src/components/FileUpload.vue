<template>
  <Card
    :class="[
      'border-2 border-dashed transition-all duration-300 cursor-pointer relative',
      isDragOver ? 'border-sky-500 bg-sky-500/5 shadow-[0_0_30px_rgba(56,189,248,0.15)] scale-[1.01]' : 'border-border hover:border-sky-500/30 hover:bg-accent/30',
      uploading ? 'border-sky-500/30 pointer-events-none opacity-85' : ''
    ]"
    @dragover.prevent="isDragOver = true"
    @dragleave.prevent="isDragOver = false"
    @drop.prevent="handleDrop"
  >
    <CardContent class="flex flex-col items-center gap-4 py-8 text-center">
      <div :class="[
        'transition-colors duration-300',
        isDragOver ? 'text-sky-400' : 'text-muted-foreground',
        !uploading && 'group-hover:text-sky-400'
      ]">
        <Loader2 v-if="uploading" class="size-10 animate-spin text-sky-400" />
        <Upload v-else class="size-10" />
      </div>
      <div class="flex flex-col gap-1">
        <span v-if="!uploading" class="text-sm font-medium">
          Drop files here or
          <label for="file-input" class="text-sky-400 hover:text-sky-300 cursor-pointer font-semibold hover:underline transition-colors">
            browse
          </label>
        </span>
        <span v-else class="text-sm font-medium">Uploading files...</span>
        <span class="text-xs text-muted-foreground">Files will be uploaded to the selected channel</span>
      </div>
    </CardContent>

    <input
      id="file-input"
      type="file"
      class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      multiple
      @change="handleFileSelect"
      :disabled="uploading"
    />
  </Card>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Card, CardContent } from '@/components/ui/card'
import { Upload, Loader2 } from 'lucide-vue-next'

defineProps<{
  channelId: string
  uploading: boolean
}>()

const emit = defineEmits<{
  upload: [files: File[]]
}>()

const isDragOver = ref(false)

function handleDrop(e: DragEvent) {
  isDragOver.value = false
  if (e.dataTransfer?.files.length) {
    emit('upload', Array.from(e.dataTransfer.files))
  }
}

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    emit('upload', Array.from(input.files))
    input.value = ''
  }
}
</script>
