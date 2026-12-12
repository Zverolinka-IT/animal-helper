<script setup lang="ts">
import { ref, watch } from "vue";

import { fetchCaseMedia } from "../api.js";

const props = defineProps<{ streamId: string; legacyCount: number }>();
const files = ref<Awaited<ReturnType<typeof fetchCaseMedia>>["files"]>([]);
const loading = ref(false);
const failed = ref(false);
const reload = ref(0);
const urlFor = (id: string) => `/admin/cases/${props.streamId}/media/${id}`;

watch(
  [() => props.streamId, reload],
  async ([streamId], _, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    files.value = [];
    loading.value = true;
    failed.value = false;
    try {
      const result = await fetchCaseMedia(streamId);
      if (current) files.value = result.files;
    } catch {
      if (current) failed.value = true;
    } finally {
      if (current) loading.value = false;
    }
  },
  { immediate: true },
);
</script>

<template>
  <span v-if="loading" role="status">Načítavajú sa prílohy…</span>
  <template v-else-if="failed">
    <span role="alert">Prílohy sa nepodarilo načítať.</span>
    <button type="button" @click="reload++">Skúsiť znova</button>
  </template>
  <template v-else>
    <span>{{ legacyCount + files.length }}</span>
    <ul v-if="files.length" class="case-media">
      <li v-for="(file, index) in files" :key="file.id">
        <a
          v-if="file.contentType.startsWith('image/')"
          :href="urlFor(file.id)"
          target="_blank"
          rel="noopener noreferrer"
          :title="`Stiahnuť originál fotografie ${index + 1}`"
        >
          <img
            :src="`${urlFor(file.id)}/preview`"
            :alt="`Fotografia ${index + 1}`"
            loading="lazy"
          />
        </a>
        <template v-else>
          <a :href="urlFor(file.id)" target="_blank" rel="noopener noreferrer">
            Stiahnuť video {{ index + 1 }}
          </a>
        </template>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.case-media {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 9rem), 1fr));
  margin: 8px 0 0;
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}

.case-media a {
  display: grid;
  place-items: center;
  min-height: 64px;
  height: 100%;
  border: 1px solid var(--primary-light);
  background: var(--canvas);
  border-radius: 14px;
  overflow: hidden;
  font-weight: 600;
  white-space: normal;
}
.case-media a:hover {
  border-color: var(--primary);
}
.case-media img {
  display: block;
  width: 100%;
  height: 9rem;
  object-fit: contain;
}
</style>
