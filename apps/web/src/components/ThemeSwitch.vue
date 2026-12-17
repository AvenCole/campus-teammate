<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { ChevronDown, Monitor, Moon, Sun } from "@lucide/vue";
import { useDropdown } from "../composables/useDropdown";
import { useTheme } from "../composables/useTheme";

const { theme } = useTheme();
const root = useTemplateRef<HTMLDetailsElement>("root");
const { close } = useDropdown(root);

const options = [
  { value: "system", label: "跟随系统", icon: Monitor },
  { value: "light", label: "浅色", icon: Sun },
  { value: "dark", label: "深色", icon: Moon },
];
const current = computed(
  () => options.find((option) => option.value === theme.value) ?? options[0],
);

function choose(value: string) {
  theme.value = value;
  close();
}
</script>

<template>
  <details ref="root" class="dropdown dropdown-end" @keydown.esc="close">
    <summary
      class="btn btn-sm list-none [&::-webkit-details-marker]:hidden"
      :aria-label="`显示主题：${current.label}`"
    >
      <component :is="current.icon" :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">{{ current.label }}</span>
      <ChevronDown :size="14" aria-hidden="true" />
    </summary>
    <ul
      class="dropdown-content menu z-10 mt-2 w-40 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg"
    >
      <li v-for="option in options" :key="option.value">
        <button
          type="button"
          :class="{ 'menu-active': option.value === theme }"
          :aria-pressed="option.value === theme"
          @click="choose(option.value)"
        >
          <component :is="option.icon" :size="16" aria-hidden="true" />
          <span>{{ option.label }}</span>
        </button>
      </li>
    </ul>
  </details>
</template>
