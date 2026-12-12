<script setup lang="ts">
import { computed } from "vue";
import { animalImage } from "../case-display.js";
import logo from "../assets/logo-orange.svg";
const props = defineProps<{ speciesKey: string }>();
const url = computed(() => animalImage(props.speciesKey));
</script>
<template>
  <img
    class="portrait"
    :class="{ fallback: !url }"
    :src="url || logo"
    alt=""
    loading="lazy"
    width="50"
    height="50"
  />
</template>
<style scoped>
.portrait {
  object-fit: contain;
  flex-shrink: 0;
}
.fallback {
  padding: 5px;
  background: var(--brand-accent-light);
  border-radius: 14px;
}
</style>
