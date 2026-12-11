<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import logo from '@/assets/brand/logo-orange.svg'
import facebook from '@/assets/privacy/facebook.svg'
import instagram from '@/assets/privacy/instagram.svg'
import linkedin from '@/assets/privacy/linkedin.svg'
import footerDivider from '@/assets/privacy/footer-divider.svg'
import { shellFixture } from '../pages/fixtures/shell'
import { termsPath } from '../terms'
const route = useRoute()

const socialIcons = { facebook, instagram, linkedin }
const socials = shellFixture.socials.map(social => ({
  ...social,
  image: socialIcons[social.icon as keyof typeof socialIcons]
}))
</script>

<template>
  <footer class="privacy-footer border-t border-primary-light bg-surface" lang="sk">
    <div class="privacy-footer__columns">
      <div>
        <RouterLink :to="shellFixture.homeTarget">
          <img :src="logo" :alt="shellFixture.props.home" width="62" height="40" />
        </RouterLink>
        <p class="mt-4">Zverolinka pomáha nájsť zraneným a ohrozeným zvieratám včasnú pomoc.</p>
      </div>
      <div>
        <h2 class="font-bold">Sledujte nás</h2>
        <ul class="mt-6 flex flex-wrap gap-8">
          <li v-for="social in socials" :key="social.name">
            <a :href="social.href" :aria-label="social.name">
              <img :src="social.image" alt="" width="40" height="40" />
            </a>
          </li>
        </ul>
      </div>
      <div>
        <h2 class="font-semibold">Kontakt</h2>
        <p class="mt-1">
          Máte otázky alebo chcete spolupracovať?<br />
          Napíšte nám na <a href="mailto:info@zverolinka.sk">info@zverolinka.sk</a>
        </p>
      </div>
    </div>
    <div class="privacy-footer__legal">
      <p>© 2026 Zverolinka. Všetky práva vyhradené.</p>
      <img :src="footerDivider" alt="" width="1" height="16" class="hidden sm:block" />
      <RouterLink v-if="route.name === 'terms'" :to="{ name: 'privacy' }" class="font-semibold underline"
        >Ochrana osobných údajov</RouterLink
      >
      <RouterLink v-else :to="termsPath" class="font-semibold underline">Podmienky používania</RouterLink>
    </div>
  </footer>
</template>

<style scoped>
.privacy-footer a[href^='mailto:'] {
  color: var(--color-accent);
  font-weight: 600;
  text-decoration: underline;
}

.privacy-footer {
  margin-top: auto;
  padding: 1.5rem clamp(1rem, 3vw, 2.5rem);
  overflow-wrap: anywhere;
}

.privacy-footer__columns {
  display: grid;
  max-width: 85rem;
  margin-inline: auto;
  gap: 1.5rem;
  padding-block-end: 1rem;
  border-block-end: 1px solid var(--color-primary-light);
  font-size: 1.25rem;
  line-height: 1.75rem;
}

.privacy-footer__legal {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 0.5rem 1rem;
  padding-block-start: 1rem;
  color: var(--color-primary);
  font-size: 0.75rem;
  line-height: 1rem;
}

@media (min-width: 48rem) {
  .privacy-footer__columns {
    grid-template-columns: 1fr minmax(12rem, 25%) 1fr;
  }
}
</style>
