<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { CalendarClock, ChevronRight, Clock3, Users } from "@lucide/vue";
import SpotlightCard from "./effects/SpotlightCard.vue";
import MatchBadge from "./MatchBadge.vue";
import type { Project } from "../types";

const props = defineProps<{ project: Project }>();

const daysLeft = computed(() => {
  if (!props.project.deadline) return null;
  const diff = Math.ceil((new Date(props.project.deadline + "T23:59:59").getTime() - Date.now()) / 86400000);
  return diff;
});
const deadlineText = computed(() => {
  if (!props.project.deadline) return "时间灵活";
  if (daysLeft.value === null) return props.project.deadline;
  if (daysLeft.value < 0) return `已截止 ${props.project.deadline}`;
  if (daysLeft.value === 0) return "今天截止";
  return `${daysLeft.value} 天后截止 · ${props.project.deadline}`;
});
const appliedLabel = computed(() => {
  if (props.project.isOwner) return "我发起的";
  if (props.project.isMember) return "已加入";
  if (props.project.appliedStatus === "pending") return "申请审核中";
  if (props.project.appliedStatus === "rejected") return "申请未通过";
  return "";
});
</script>

<template>
  <SpotlightCard
    theme="light"
    :intensity="0.09"
    :border-glow="0.5"
    :spotlight-size="220"
    class="project-card h-full"
    :style="{
      padding: '0',
      borderRadius: 'var(--radius-box)',
      '--spotlight-card-surface': 'var(--color-base-100)',
      '--spotlight-card-border': 'color-mix(in oklab, var(--color-primary) 14%, var(--color-base-300))',
      '--spotlight-card-shadow': 'var(--surface-shadow)',
    }"
  >
    <div class="relative z-[2] flex h-full flex-col p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="badge badge-sm border-0 bg-primary/10 font-medium text-primary">{{ project.competition }}</span>
          <span v-if="project.status === 'closed'" class="badge badge-sm badge-ghost">已停止招募</span>
          <span v-else-if="project.isFull" class="badge badge-sm border-0 bg-warning/15 text-warning">已满员</span>
          <span v-else class="badge badge-sm border-0 bg-success/10 text-success">招募中</span>
        </div>
        <span v-if="appliedLabel" class="shrink-0 text-xs font-medium text-primary/80">{{ appliedLabel }}</span>
      </div>

      <RouterLink :to="`/projects/${project.id}`" class="group mt-3 block">
        <h3 class="line-clamp-2 text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-primary">
          {{ project.title }}
        </h3>
        <p class="mt-2 line-clamp-2 text-sm leading-relaxed text-base-content/65">{{ project.tagline }}</p>
      </RouterLink>

      <div class="mt-4">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs text-base-content/50">还缺</span>
          <span
            v-for="role in project.rolesNeeded"
            :key="role"
            class="badge badge-sm border-0 bg-secondary/20 font-medium text-base-content/85"
          >
            {{ role }}
          </span>
        </div>
        <div v-if="project.skillsNeeded.length" class="mt-2 flex flex-wrap gap-1.5">
          <span
            v-for="skill in project.skillsNeeded"
            :key="skill"
            class="rounded-md border border-base-300/80 px-2 py-0.5 text-[11px] text-base-content/60"
          >
            {{ skill }}
          </span>
        </div>
      </div>

      <div class="mt-auto pt-4">
        <MatchBadge v-if="project.match" :match="project.match" class="mb-3" />
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-base-300/60 pt-3 text-xs text-base-content/55">
          <span class="inline-flex items-center gap-1"><Users :size="13" />{{ project.membersCount }}/{{ project.teamSize }} 人</span>
          <span class="inline-flex items-center gap-1"><Clock3 :size="13" />每周 {{ project.weeklyHours }}h</span>
          <span class="inline-flex items-center gap-1"><CalendarClock :size="13" />{{ deadlineText }}</span>
        </div>
        <div class="mt-3 flex items-center justify-between gap-2">
          <span class="inline-flex min-w-0 items-center gap-1.5 text-xs text-base-content/60">
            <span class="grid size-5 shrink-0 place-items-center rounded-full bg-base-200 text-[10px] font-bold">
              {{ project.owner.displayName.slice(0, 1) }}
            </span>
            <span class="truncate">{{ project.owner.displayName }} · {{ project.owner.college }}</span>
          </span>
          <RouterLink :to="`/projects/${project.id}`" class="btn btn-ghost btn-xs gap-0.5 text-primary">
            查看 <ChevronRight :size="14" />
          </RouterLink>
        </div>
      </div>
    </div>
  </SpotlightCard>
</template>
