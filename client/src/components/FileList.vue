<template>
  <div class="animate-[fadeInUp_0.4s_ease]">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-bold flex items-center gap-2.5">
        Files
        <Badge v-if="files.length" variant="outline" class="text-sky-400 border-sky-400/15 bg-sky-400/10">
          {{ files.length }}
        </Badge>
      </h2>
      <Button id="refresh-files-btn" variant="outline" size="sm" :disabled="loading" @click="$emit('refresh')">
        <RefreshCw :class="['size-3.5', loading && 'animate-spin']" />
        Refresh
      </Button>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 4" :key="i" class="flex items-center gap-3.5 p-4 bg-card/50 rounded-lg">
        <Skeleton class="w-9 h-9 rounded-lg" />
        <div class="flex-1 flex flex-col gap-1.5">
          <Skeleton class="h-3 w-1/2" />
          <Skeleton class="h-2.5 w-[30%]" />
        </div>
        <Skeleton class="w-20 h-8 rounded-lg" />
      </div>
    </div>

    <!-- Empty state -->
    <div v-else-if="!files.length" class="flex flex-col items-center gap-2 py-12 text-muted-foreground text-sm">
      <div class="text-4xl mb-1">📄</div>
      <span>No files in this channel</span>
      <span class="text-xs">Upload files using the drop zone above</span>
    </div>

    <!-- File table -->
    <div v-else class="overflow-x-auto">
      <!-- Desktop: Table view -->
      <Table class="hidden md:table">
        <TableHeader>
          <TableRow>
            <TableHead class="w-11" />
            <TableHead>Name</TableHead>
            <TableHead>Size</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead class="text-right" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="(file, idx) in files"
            :key="file.messageId"
            class="group transition-colors animate-[fadeInUp_0.3s_ease_backwards]"
            :style="{ animationDelay: `${idx * 0.04}s` }"
          >
            <TableCell>
              <div
                :class="[
                  'w-9 h-9 flex items-center justify-center text-lg rounded-lg',
                  isPreviewable(file.mimeType)
                    ? 'bg-sky-500/10 cursor-pointer hover:bg-sky-500/20 transition-colors'
                    : 'bg-muted/30',
                ]"
                @click="isPreviewable(file.mimeType) && openPreview(file)"
              >
                {{ getFileEmoji(file.mimeType) }}
              </div>
            </TableCell>
            <TableCell>
              <div class="flex flex-col gap-0.5 max-w-md">
                <span
                  :class="[
                    'text-sm font-medium break-all',
                    isPreviewable(file.mimeType) && 'cursor-pointer hover:text-sky-400 transition-colors',
                  ]"
                  @click="isPreviewable(file.mimeType) && openPreview(file)"
                >
                  {{ file.fileName }}
                </span>
                <span
                  v-if="file.caption && file.caption !== `📁 ${file.fileName}`"
                  class="text-xs text-muted-foreground truncate"
                >
                  {{ file.caption }}
                </span>
              </div>
            </TableCell>
            <TableCell class="text-sm text-muted-foreground whitespace-nowrap">
              {{ formatSize(file.fileSize) }}
            </TableCell>
            <TableCell class="text-sm text-muted-foreground whitespace-nowrap">
              {{ formatDate(file.date) }}
            </TableCell>
            <TableCell>
              <Badge variant="secondary" class="font-mono text-xs">
                {{ shortMime(file.mimeType) }}
              </Badge>
            </TableCell>
            <TableCell class="text-right">
              <div class="flex items-center justify-end gap-1.5">
                <Tooltip v-if="isPreviewable(file.mimeType)">
                  <TooltipTrigger as-child>
                    <Button
                      :id="`preview-${file.messageId}`"
                      variant="outline"
                      size="icon-sm"
                      @click="openPreview(file)"
                    >
                      <Eye class="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Preview</p>
                  </TooltipContent>
                </Tooltip>
                <Button
                  :id="`download-${file.messageId}`"
                  size="sm"
                  @click="$emit('download', file.messageId, file.fileName)"
                >
                  <Download class="size-3.5" />
                  Download
                </Button>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <!-- Mobile: Card view -->
      <div class="md:hidden flex flex-col gap-2">
        <Card
          v-for="(file, idx) in files"
          :key="file.messageId"
          class="animate-[fadeInUp_0.3s_ease_backwards]"
          :style="{ animationDelay: `${idx * 0.04}s` }"
        >
          <CardContent class="p-3">
            <div class="flex flex-col gap-2">
              <div class="flex items-start gap-3">
                <div
                  :class="[
                    'w-9 h-9 flex items-center justify-center text-lg rounded-lg shrink-0',
                    isPreviewable(file.mimeType)
                      ? 'bg-sky-500/10 cursor-pointer hover:bg-sky-500/20 transition-colors'
                      : 'bg-muted/30',
                  ]"
                  @click="isPreviewable(file.mimeType) && openPreview(file)"
                >
                  {{ getFileEmoji(file.mimeType) }}
                </div>
                <div class="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span
                    :class="[
                      'text-sm font-medium break-all',
                      isPreviewable(file.mimeType) && 'cursor-pointer hover:text-sky-400 transition-colors',
                    ]"
                    @click="isPreviewable(file.mimeType) && openPreview(file)"
                  >
                    {{ file.fileName }}
                  </span>
                  <div class="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{{ formatSize(file.fileSize) }}</span>
                    <span>·</span>
                    <span>{{ formatDate(file.date) }}</span>
                  </div>
                </div>
              </div>
              <div class="flex gap-2">
                <Button
                  v-if="isPreviewable(file.mimeType)"
                  :id="`preview-m-${file.messageId}`"
                  variant="outline"
                  size="sm"
                  class="flex-1"
                  @click="openPreview(file)"
                >
                  <Eye class="size-3.5" />
                  Preview
                </Button>
                <Button
                  :id="`download-m-${file.messageId}`"
                  size="sm"
                  :class="isPreviewable(file.mimeType) ? 'flex-1' : 'w-full'"
                  @click="$emit('download', file.messageId, file.fileName)"
                >
                  <Download class="size-3.5" />
                  Download
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <!-- Preview Modal -->
    <FilePreviewModal
      :open="previewOpen"
      :channel-id="channelId"
      :message-id="previewFile?.messageId ?? 0"
      :file-name="previewFile?.fileName ?? ''"
      :file-size="previewFile?.fileSize ?? 0"
      :mime-type="previewFile?.mimeType ?? ''"
      @update:open="previewOpen = $event"
      @download="(msgId: number, fName: string) => $emit('download', msgId, fName)"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, RefreshCw, Eye } from 'lucide-vue-next';
import FilePreviewModal from '@/components/FilePreviewModal.vue';

interface FileInfo {
  messageId: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  date: number;
  caption?: string;
}

defineProps<{
  files: FileInfo[];
  loading: boolean;
  channelId: string;
}>();

defineEmits<{
  download: [messageId: number, fileName: string];
  refresh: [];
}>();

// Preview state
const previewOpen = ref(false);
const previewFile = ref<FileInfo | null>(null);

function openPreview(file: FileInfo) {
  previewFile.value = file;
  previewOpen.value = true;
}

function isPreviewable(mime: string): boolean {
  return mime.startsWith('image/') || mime.startsWith('video/');
}

function getFileEmoji(mime: string): string {
  if (mime.startsWith('image/')) return '🖼️';
  if (mime.startsWith('video/')) return '🎬';
  if (mime.startsWith('audio/')) return '🎵';
  if (mime.includes('pdf')) return '📕';
  if (mime.includes('zip') || mime.includes('rar') || mime.includes('7z') || mime.includes('tar')) return '📦';
  if (mime.includes('text') || mime.includes('json') || mime.includes('xml')) return '📝';
  if (mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) return '📊';
  if (mime.includes('presentation') || mime.includes('powerpoint')) return '📊';
  if (mime.includes('word') || mime.includes('document')) return '📄';
  return '📎';
}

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

function formatDate(timestamp: number): string {
  const d = new Date(timestamp * 1000);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function shortMime(mime: string): string {
  const parts = mime.split('/');
  return parts[parts.length - 1]?.replace(/^x-/, '').toUpperCase().slice(0, 8) || mime;
}
</script>
