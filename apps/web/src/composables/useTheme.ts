import { ref, watch } from "vue";

const theme = ref(localStorage.getItem("theme") || "system");

watch(
  theme,
  (value) => {
    if (value === "system") {
      localStorage.removeItem("theme");
      delete document.documentElement.dataset.theme;
    } else {
      localStorage.setItem("theme", value);
      document.documentElement.dataset.theme = value;
    }
  },
  { immediate: true },
);

/** 显示主题：跟随系统、浅色或深色，页头与页脚共用同一状态 */
export function useTheme() {
  return { theme };
}
