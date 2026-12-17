import { onBeforeUnmount, onMounted, type ShallowRef } from "vue";

/** `<details class="dropdown">` 的开关状态：点击外部时自动收起 */
export function useDropdown(
  root: Readonly<ShallowRef<HTMLDetailsElement | null>>,
) {
  const close = () => root.value?.removeAttribute("open");

  const onDocumentClick = (event: MouseEvent) => {
    if (root.value?.open && !root.value.contains(event.target as Node)) close();
  };

  onMounted(() => document.addEventListener("click", onDocumentClick));
  onBeforeUnmount(() => document.removeEventListener("click", onDocumentClick));

  return { close };
}
