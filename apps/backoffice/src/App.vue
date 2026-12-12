<script setup lang="ts">
import { useRouter } from "vue-router";

import { t } from "@animal-helper/i18n";

import {
  clearOperator,
  currentEnvironment,
  currentOperator,
} from "./runtime.js";
import { signOutOperator } from "./session.js";
import logo from "./assets/logo-orange.svg";

const router = useRouter();
const operator = currentOperator;
const environment = currentEnvironment;
const isStaging = import.meta.env.BASE_URL === "/backoffice/";

const signOut = async () => {
  try {
    await signOutOperator();
  } finally {
    clearOperator();
    await router.push({ name: "login" });
  }
};
</script>

<template>
  <div class="shell">
    <p v-if="isStaging" class="staging-banner">
      {{ t("backoffice.nav.staging") }}
    </p>
    <header class="app-header">
      <div class="header-content">
        <RouterLink
          class="brand"
          :aria-label="t('backoffice.appName')"
          :to="{ name: operator ? 'queue' : 'login' }"
        >
          <img :src="logo" alt="" width="62" height="40" />
          <span>{{ t("backoffice.nav.brand") }}</span>
        </RouterLink>
        <nav
          v-if="operator"
          class="nav"
          :aria-label="t('backoffice.nav.label')"
        >
          <RouterLink
            :to="{ name: 'queue' }"
            :class="{ current: $route.name === 'case' }"
          >
            {{ t("backoffice.nav.queue") }}
          </RouterLink>
          <RouterLink :to="{ name: 'guidance' }">
            {{ t("backoffice.nav.guidance") }}
          </RouterLink>
          <RouterLink :to="{ name: 'contacts' }">
            {{ t("backoffice.nav.contacts") }}
          </RouterLink>
          <RouterLink :to="{ name: 'clinics' }">
            {{ t("backoffice.nav.clinics") }}
          </RouterLink>
          <RouterLink
            v-if="operator.canManageOperators"
            :to="{ name: 'operators' }"
          >
            {{ t("backoffice.nav.operators") }}
          </RouterLink>
        </nav>
        <p v-if="operator" class="operator">
          <span aria-hidden="true" class="avatar">{{
            operator.email.slice(0, 1).toUpperCase()
          }}</span>
          <span class="operator-email"
            >{{ operator.email }}<small>{{ environment }}</small></span
          >
          <button class="button-quiet" type="button" @click="signOut">
            {{ t("backoffice.signOut") }}
          </button>
        </p>
      </div>
    </header>
    <main :class="{ 'login-layout': !operator }">
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>

<style scoped>
.staging-banner {
  margin: 0;
  padding: 0.4rem 1rem;
  background: #fef3c7;
  color: #78350f;
  font-weight: 700;
  text-align: center;
}
</style>
