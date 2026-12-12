<script setup lang="ts">
import search from "../../../customer/src/assets/icons/search.svg";
import filter from "../../../customer/src/assets/icons/filter.svg";
import place from "../../../customer/src/assets/icons/place.svg";
import time from "../../../customer/src/assets/icons/time.svg";
import back from "../../../customer/src/assets/icons/back.svg";
import volunteer from "../../../customer/src/assets/icons/volunteer.svg";
import info from "../../../customer/src/assets/icons/info.svg";
import save from "../../../customer/src/assets/icons/save.svg";
import cases from "../../../customer/src/assets/icons/my-cases.svg";
import contacts from "../../../customer/src/assets/icons/phone.svg";
import clinics from "../../../customer/src/assets/icons/first-aid.svg";
import guidance from "../../../customer/src/assets/icons/compass.svg";
const icons = {
  search,
  filter,
  place,
  time,
  back,
  volunteer,
  info,
  save,
  cases,
  contacts,
  clinics,
  guidance,
};
defineProps<{ name: keyof typeof icons }>();
</script>
<template>
  <span
    aria-hidden="true"
    class="brand-icon"
    :style="{ maskImage: 'url(' + JSON.stringify(icons[name]) + ')' }"
  ></span>
</template>
<style scoped>
.brand-icon {
  display: inline-block;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  background: currentColor;
  mask: center / contain no-repeat;
  vertical-align: middle;
}
</style>
