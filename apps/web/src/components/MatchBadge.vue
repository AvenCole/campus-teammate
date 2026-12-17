<script setup lang="ts">
import { computed } from "vue";
import { Target } from "@lucide/vue";
import type { MatchResult } from "../types";

const props = defineProps<{ match: MatchResult | null; compact?: boolean }>();
const tone = computed(() => {
  const score = props.match?.score ?? 0;
  if (score >= 80) return { text: "text-success", ring: "stroke-success", bg: "bg-success/10" };
  if (score >= 60) return { text: "text-primary", ring: "stroke-primary", bg: "bg-primary/10" };
  if (score >= 35) return { text: "text-warning", ring: "stroke-warning", bg: "bg-warning/10" };
  return { text: "text-base-content/55", ring: "stroke-base-content/30", bg: "bg-base-200" };
});
const circumference = 2 * Math.PI * 15;
const dash = computed(() => `${((props.match?.score ?? 0) / 100) * circumference} ${circumference}`);
</script>

<template>
  <div
    v-if="match"
    class="flex items-center gap-2.5"
    :class="compact ? '' : 'rounded-xl border border-base-300/70 bg-base-100/60 px-3 py-2'"
    :title="match.reasons.join('；')"
  >
    <div class="relative grid size-10 shrink-0 place-items-center">
      <svg viewBox="0 0 36 36" class="size-10 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r="15" fill="none" stroke-width="3" class="stroke-base-300" />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke-width="3"
          stroke-linecap="round"
          :class="tone.ring"
          :stroke-dasharray="dash"
        />
      </svg>
      <span class="absolute text-[11px] font-bold" :class="tone.text">{{ match.score }}</span>
    </div>
    <div class="min-w-0 leading-tight">
      <div class="flex items-center gap-1 text-xs font-semibold" :class="tone.text">
        <Target :size="12" aria-hidden="true" />
        {{ match.level }}
      </div>
      <div v-if="!compact" class="mt-0.5 line-clamp-2 text-[11px] text-base-content/60">
        {{ match.reasons[0] || "查看匹配理由" }}
      </div>
    </div>
  </div>
  <span v-else-if="!compact" class="inline-flex items-center gap-1 text-xs text-base-content/45">
    <Target :size="12" aria-hidden="true" />
    登录并完善技能名片后查看匹配度
  </span>
</template>
