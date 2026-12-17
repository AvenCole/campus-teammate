<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ChevronDown, LogOut, UserRound, UsersRound } from "@lucide/vue";
import ThemeSwitch from "./ThemeSwitch.vue";
import { useDropdown } from "../composables/useDropdown";
import { api } from "../services/api";
import { notify, setUser, user } from "../stores/state";

const route = useRoute();
const router = useRouter();

const links = [
  { to: "/", label: "发现项目" },
  { to: "/publish", label: "发布招募" },
  { to: "/me", label: "我的组队" },
  { to: "/profile", label: "技能名片" },
];

const isActive = (to: string) => (to === "/" ? route.path === "/" || route.path.startsWith("/projects/") : route.path === to);
const menuRef = ref<HTMLDetailsElement | null>(null);
const { close } = useDropdown(menuRef);
const initial = computed(() => (user.value?.displayName || "").slice(0, 1));

async function logout() {
  close();
  try {
    await api.post("/api/auth/logout");
    setUser(null);
    notify("已退出登录");
    if (route.meta.requiresAuth) await router.push("/");
  } catch (error) {
    notify(error instanceof Error ? error.message : "退出失败", "error");
  }
}
</script>

<template>
  <header class="app-header border-b border-base-300 lg:sticky lg:top-0 lg:z-40">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 lg:px-8">
      <RouterLink to="/" class="flex items-center gap-2.5 font-bold tracking-tight">
        <span class="grid size-8 place-items-center rounded-lg bg-primary text-primary-content" aria-hidden="true">
          <UsersRound :size="18" />
        </span>
        <span class="text-lg">队友</span>
        <span class="hidden text-xs font-normal text-base-content/55 sm:inline">校园项目组队</span>
      </RouterLink>

      <nav aria-label="主导航" class="order-last w-full overflow-x-auto lg:order-none lg:w-auto lg:flex-1 lg:overflow-visible">
        <ul class="menu menu-horizontal w-max gap-1 p-0">
          <li v-for="link in links" :key="link.to">
            <RouterLink
              :to="link.to"
              :class="{ 'menu-active': isActive(link.to) }"
              :aria-current="isActive(link.to) ? 'page' : undefined"
            >
              {{ link.label }}
            </RouterLink>
          </li>
        </ul>
      </nav>

      <div class="ml-auto flex items-center gap-2 lg:ml-0">
        <ThemeSwitch />
        <template v-if="user">
          <RouterLink to="/profile" class="btn btn-ghost btn-sm hidden items-center gap-2 lg:inline-flex">
            <span class="grid size-6 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              {{ initial }}
            </span>
            {{ user.displayName }}
          </RouterLink>
          <details ref="menuRef" class="dropdown dropdown-end lg:hidden" @keydown.esc="close">
            <summary class="btn btn-ghost btn-sm list-none [&::-webkit-details-marker]:hidden">
              <span class="max-w-24 truncate">{{ user.displayName }}</span>
              <ChevronDown :size="14" aria-hidden="true" />
            </summary>
            <ul class="dropdown-content menu z-20 mt-2 w-44 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
              <li>
                <RouterLink to="/profile" @click="close">
                  <UserRound :size="16" aria-hidden="true" />
                  技能名片
                </RouterLink>
              </li>
              <li>
                <button type="button" @click="logout">
                  <LogOut :size="16" aria-hidden="true" />
                  退出登录
                </button>
              </li>
            </ul>
          </details>
          <button class="btn btn-ghost btn-sm hidden lg:inline-flex" type="button" @click="logout">
            退出
          </button>
        </template>
        <RouterLink v-else class="btn btn-primary btn-sm" to="/login">登录 / 注册</RouterLink>
      </div>
    </div>
  </header>
</template>
