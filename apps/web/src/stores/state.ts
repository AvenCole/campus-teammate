import { computed, ref } from "vue";
import { api } from "../services/api";
import type { Meta, Stats, User } from "../types";

export const user = ref<User | null>(null);
export const meta = ref<Meta>({
  competitions: [],
  roles: [],
  skills: [],
  grades: [],
  checklistItems: [],
  demo: undefined,
});
export const stats = ref<Stats | null>(null);
export const ready = ref(false);
export const busy = ref(false);
export const message = ref("");
export const messageType = ref<"success" | "error">("success");

export const isLoggedIn = computed(() => Boolean(user.value));

export function notify(text: string, type: "success" | "error" = "success") {
  message.value = text;
  messageType.value = type;
  window.setTimeout(() => {
    if (message.value === text) message.value = "";
  }, 4500);
}

export async function refreshStats() {
  try {
    stats.value = await api.get<Stats>("/api/stats");
  } catch {
    // 统计不是关键路径，失败不打断页面
  }
}

export async function initialize() {
  try {
    const [metaRes, meRes] = await Promise.all([
      api.get<Meta>("/api/meta"),
      api.get<{ user: User | null }>("/api/auth/me"),
    ]);
    meta.value = metaRes;
    user.value = meRes.user;
    await refreshStats();
  } catch (error) {
    notify(error instanceof Error ? error.message : "初始化失败", "error");
  } finally {
    ready.value = true;
  }
}

export function setUser(next: User | null) {
  user.value = next;
  void refreshStats();
}
