<script setup lang="ts">
import { CircleAlert, CircleCheck } from "@lucide/vue";
import AppFooter from "./components/AppFooter.vue";
import AppHeader from "./components/AppHeader.vue";
import { message, messageType } from "./stores/state";
</script>

<template>
  <a class="skip-link" href="#main-content">跳转到主要内容</a>
  <AppHeader />
  <main id="main-content" tabindex="-1" class="mx-auto min-h-[70dvh] w-full max-w-7xl px-5 py-8 lg:px-8 lg:py-10">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>
  <AppFooter />
  <div v-if="message" class="toast toast-end toast-bottom z-50" role="status">
    <div class="alert shadow-lg" :class="messageType === 'error' ? 'alert-error' : 'border border-base-300 bg-base-100'">
      <CircleAlert v-if="messageType === 'error'" :size="18" aria-hidden="true" />
      <CircleCheck v-else :size="18" class="text-primary" aria-hidden="true" />
      <span>{{ message }}</span>
    </div>
  </div>
</template>
