<template>
  <div class="dashboard-view">
    <AppHeader />
    <div class="container-main">
      <!-- Sidebar -->
      <!-- <aside
        class="w-full md:w-[300px] md:min-w-[260px] bg-card/50 backdrop-blur-xl border-b md:border-b-0 md:border-r border-border/50 overflow-y-auto max-h-[220px] md:max-h-none"
      > -->
      <aside class="container-sidebar bg-card/50 border-border/50">
        <ChannelSelector
          :channels="channels"
          :selected-id="selectedChannelId"
          :loading="loadingChannels"
          @select="selectChannel"
          @refresh="fetchChannels"
        />
      </aside>

      <!-- Main content -->
      <!-- <main class="flex-1 p-5 md:p-7 overflow-y-auto flex flex-col gap-6"> -->
      <main class="container-content">
        <div v-if="!selectedChannelId" class="flex-1 flex flex-col items-center justify-center gap-3 opacity-60">
          <div class="text-5xl mb-2">📂</div>
          <h2 class="text-xl font-semibold">Select a Channel</h2>
          <p class="text-muted-foreground text-sm text-center max-w-[280px]">
            Choose a channel or group from the sidebar to use as your file storage
          </p>
        </div>
        <template v-else>
          <FileUpload :channel-id="selectedChannelId" :uploading="uploading" @upload="handleUpload" />
          <FileList
            :files="files"
            :loading="loadingFiles"
            :channel-id="selectedChannelId"
            @download="handleDownload"
            @refresh="fetchFiles"
          />
        </template>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, inject } from 'vue';
import AppHeader from '@/components/AppHeader.vue';
import ChannelSelector from '@/components/ChannelSelector.vue';
import FileUpload from '@/components/FileUpload.vue';
import FileList from '@/components/FileList.vue';
import { useApi } from '@/composables/useApi';

interface ChannelInfo {
  id: string;
  title: string;
  username?: string;
  participantsCount?: number;
  isChannel: boolean;
  isGroup: boolean;
  isMegagroup: boolean;
}

interface FileInfo {
  messageId: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  date: number;
  caption?: string;
}

const api = useApi();
const showToast = inject<(msg: string, type: string) => void>('showToast')!;

const channels = ref<ChannelInfo[]>([]);
const files = ref<FileInfo[]>([]);
const selectedChannelId = ref('');
const loadingChannels = ref(false);
const loadingFiles = ref(false);
const uploading = ref(false);

async function fetchChannels() {
  loadingChannels.value = true;
  try {
    const data = await api.get<{ channels: ChannelInfo[] }>('/api/channels');
    channels.value = data.channels;
  } catch (e: any) {
    showToast(e.message || 'Failed to load channels', 'error');
  } finally {
    loadingChannels.value = false;
  }
}

async function selectChannel(id: string) {
  selectedChannelId.value = id;
  await fetchFiles();
}

async function fetchFiles() {
  if (!selectedChannelId.value) return;
  loadingFiles.value = true;
  try {
    const data = await api.get<{ files: FileInfo[] }>(`/api/files/${selectedChannelId.value}`);
    files.value = data.files;
  } catch (e: any) {
    showToast(e.message || 'Failed to load files', 'error');
  } finally {
    loadingFiles.value = false;
  }
}

async function handleUpload(fileList: File[]) {
  if (!selectedChannelId.value) return;
  uploading.value = true;
  let successCount = 0;
  try {
    for (const file of fileList) {
      const formData = new FormData();
      formData.append('file', file);
      await api.upload(`/api/files/${selectedChannelId.value}/upload`, formData);
      successCount++;
    }
    showToast(`${successCount} file(s) uploaded successfully`, 'success');
    await fetchFiles();
  } catch (e: any) {
    showToast(e.message || 'Upload failed', 'error');
  } finally {
    uploading.value = false;
  }
}

async function handleDownload(messageId: number, fileName: string) {
  if (!selectedChannelId.value) return;
  try {
    showToast(`Downloading ${fileName}...`, 'info');
    const res = await fetch(`/api/files/${selectedChannelId.value}/${messageId}/download`);
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${fileName}`, 'success');
  } catch (e: any) {
    showToast(e.message || 'Download failed', 'error');
  }
}

// Fetch channels on mount
fetchChannels();
</script>

<style lang="scss" scoped>
.dashboard-view {
  .container-main {
    display: flex;
    height: calc(100dvh - 64px);
    overflow: hidden;

    .container-sidebar {
      overflow-y: auto;
      width: 280px;
      min-width: 260px;
      flex-shrink: 0;
      backdrop-filter: blur(10px);
      border-right: 1px solid rgba(255, 255, 255, 0.06);
    }

    .container-content {
      padding: 1.5rem;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      overflow-y: auto;
      min-width: 0; // prevent flex overflow
    }
  }
}

/* ─── Mobile responsive ────────────────────────────────── */
@media (max-width: 768px) {
  .dashboard-view {
    .container-main {
      flex-direction: column;
      height: auto;
      min-height: calc(100dvh - 64px);
      overflow: visible;

      .container-sidebar {
        width: 100%;
        min-width: unset;
        max-height: 220px;
        overflow-y: auto;
        border-right: none;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      }

      .container-content {
        padding: 1rem;
        overflow-y: visible;
        flex: unset;
      }
    }
  }
}

@media (max-width: 480px) {
  .dashboard-view {
    .container-main {
      .container-content {
        padding: 0.75rem;
        gap: 0.875rem;
      }
    }
  }
}
</style>
