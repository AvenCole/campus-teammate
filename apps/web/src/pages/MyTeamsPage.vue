<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FolderKanban,
  Inbox,
  Plus,
  Send,
  UserRound,
  X,
} from "@lucide/vue";
import ProjectCard from "../components/ProjectCard.vue";
import { api } from "../services/api";
import { notify, refreshStats, user } from "../stores/state";
import type { Overview } from "../types";

const overview = ref<Overview | null>(null);
const loading = ref(true);
const activeTab = ref<"created" | "joined" | "sent">("created");
const withdrawing = ref<number | null>(null);

const tabs = computed(() => [
  { key: "created" as const, label: "我发起的", icon: FolderKanban, count: overview.value?.created.length ?? 0 },
  { key: "joined" as const, label: "我加入的", icon: UserRound, count: overview.value?.joined.length ?? 0 },
  { key: "sent" as const, label: "我申请的", icon: Send, count: overview.value?.sentApplications.length ?? 0 },
]);
const pendingOnMine = computed(() =>
  (overview.value?.created || []).reduce((sum, p) => sum + (p.pendingCount || 0), 0),
);
const pendingMyApps = computed(() =>
  (overview.value?.sentApplications || []).filter((a) => a.status === "pending").length,
);

function statusText(status: string) {
  if (status === "pending") return "审核中";
  if (status === "accepted") return "已通过";
  if (status === "rejected") return "未通过";
  return status;
}
function statusClass(status: string) {
  if (status === "pending") return "bg-warning/15 text-warning";
  if (status === "accepted") return "bg-success/12 text-success";
  return "bg-base-200 text-base-content/55";
}
function dateText(value: string) {
  if (!value) return "";
  return value.slice(0, 10);
}

async function load() {
  loading.value = true;
  try {
    overview.value = await api.get<Overview>("/api/me/overview");
  } catch (e) {
    notify(e instanceof Error ? e.message : "加载失败", "error");
  } finally {
    loading.value = false;
  }
}

async function withdraw(applicationId: number) {
  withdrawing.value = applicationId;
  try {
    await api.delete(`/api/applications/${applicationId}`);
    notify("已撤回申请");
    await Promise.all([load(), refreshStats()]);
  } catch (e) {
    notify(e instanceof Error ? e.message : "撤回失败", "error");
  } finally {
    withdrawing.value = null;
  }
}

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">我的组队</h1>
        <p class="mt-1.5 text-sm text-base-content/60">
          {{ user?.displayName }}，这里汇总你发起的项目、加入的团队和发出的申请。
        </p>
      </div>
      <RouterLink to="/publish" class="btn btn-primary btn-sm gap-1.5"><Plus :size="15" /> 发布新招募</RouterLink>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <div class="rounded-2xl border border-base-300/70 bg-base-100/75 p-4">
        <div class="text-xs text-base-content/55">我发起的项目</div>
        <div class="mt-1 text-2xl font-extrabold">{{ overview?.created.length ?? "—" }}</div>
        <div class="mt-1 text-xs text-base-content/50">
          <template v-if="pendingOnMine">有 {{ pendingOnMine }} 条申请等你处理</template>
          <template v-else>暂无待处理申请</template>
        </div>
      </div>
      <div class="rounded-2xl border border-base-300/70 bg-base-100/75 p-4">
        <div class="text-xs text-base-content/55">已加入的团队</div>
        <div class="mt-1 text-2xl font-extrabold">{{ overview?.joined.length ?? "—" }}</div>
        <div class="mt-1 text-xs text-base-content/50">和队友一起把清单逐项确认</div>
      </div>
      <div class="rounded-2xl border border-base-300/70 bg-base-100/75 p-4">
        <div class="text-xs text-base-content/55">我发出的申请</div>
        <div class="mt-1 text-2xl font-extrabold">{{ overview?.sentApplications.length ?? "—" }}</div>
        <div class="mt-1 text-xs text-base-content/50">
          <template v-if="pendingMyApps">{{ pendingMyApps }} 条正在等待回复</template>
          <template v-else>暂无审核中的申请</template>
        </div>
      </div>
    </div>

    <div role="tablist" class="tabs tabs-box w-full flex-wrap bg-base-200/70 p-1 sm:w-fit">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        role="tab"
        type="button"
        class="tab flex-1 gap-1.5 sm:flex-none"
        :class="{ 'tab-active font-semibold': activeTab === tab.key }"
        :aria-selected="activeTab === tab.key"
        @click="activeTab = tab.key"
      >
        <component :is="tab.icon" :size="15" />
        {{ tab.label }}
        <span class="badge badge-sm border-0 bg-base-100/80">{{ tab.count }}</span>
      </button>
    </div>

    <div v-if="loading" class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="n in 3" :key="n" class="skeleton h-64 rounded-2xl" />
    </div>

    <template v-else-if="overview">
      <!-- 我发起的 -->
      <section v-if="activeTab === 'created'">
        <div v-if="overview.created.length" class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <div v-for="project in overview.created" :key="project.id" class="space-y-2">
            <div v-if="project.pendingCount" class="flex items-center justify-between rounded-xl bg-warning/12 px-3.5 py-2 text-xs text-warning">
              <span class="inline-flex items-center gap-1.5"><Inbox :size="14" /> {{ project.pendingCount }} 条申请待处理</span>
              <RouterLink :to="`/projects/${project.id}`" class="font-semibold hover:underline">去处理 <ArrowRight :size="12" class="inline" /></RouterLink>
            </div>
            <ProjectCard :project="project" />
          </div>
        </div>
        <div v-else class="rounded-2xl border border-dashed border-base-300 bg-base-100/60 px-6 py-14 text-center">
          <FolderKanban :size="28" class="mx-auto text-base-content/35" />
          <h3 class="mt-3 font-semibold">还没有发起项目</h3>
          <p class="mt-1 text-sm text-base-content/55">有一个想做的比赛点子？把它写成一张招募卡，让合适的人来找你。</p>
          <RouterLink to="/publish" class="btn btn-primary btn-sm mt-4">发布第一个招募</RouterLink>
        </div>
      </section>

      <!-- 我加入的 -->
      <section v-else-if="activeTab === 'joined'">
        <div v-if="overview.joined.length" class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <ProjectCard v-for="project in overview.joined" :key="project.id" :project="project" />
        </div>
        <div v-else class="rounded-2xl border border-dashed border-base-300 bg-base-100/60 px-6 py-14 text-center">
          <UserRound :size="28" class="mx-auto text-base-content/35" />
          <h3 class="mt-3 font-semibold">还没有加入团队</h3>
          <p class="mt-1 text-sm text-base-content/55">去发现页看看正在招募的项目，用你的技能名片匹配一下。</p>
          <RouterLink to="/" class="btn btn-primary btn-sm mt-4">发现项目</RouterLink>
        </div>
      </section>

      <!-- 我申请的 -->
      <section v-else>
        <div v-if="overview.sentApplications.length" class="space-y-3">
          <article
            v-for="app in overview.sentApplications"
            :key="app.id"
            class="rounded-2xl border border-base-300/70 bg-base-100/80 p-4 sm:p-5"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <RouterLink :to="`/projects/${app.project.id}`" class="font-bold hover:text-primary">
                    {{ app.project.title }}
                  </RouterLink>
                  <span class="badge badge-sm border-0 bg-primary/10 text-primary">{{ app.project.competition }}</span>
                </div>
                <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-base-content/55">
                  <span>申请角色：{{ app.role }}</span>
                  <span>每周 {{ app.weeklyHours }}h</span>
                  <span>发起人：{{ app.project.ownerName }}</span>
                  <span>提交于 {{ dateText(app.createdAt) }}</span>
                </div>
                <p class="mt-2 rounded-lg bg-base-200/55 px-3 py-2 text-sm text-base-content/75">{{ app.message }}</p>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-2">
                <span class="badge border-0 px-3 py-2.5 font-medium" :class="statusClass(app.status)">
                  <Clock3 v-if="app.status === 'pending'" :size="12" class="mr-1" />
                  <CheckCircle2 v-else-if="app.status === 'accepted'" :size="12" class="mr-1" />
                  {{ statusText(app.status) }}
                </span>
                <button
                  v-if="app.status === 'pending'"
                  type="button"
                  class="btn btn-ghost btn-xs gap-1 text-base-content/55"
                  :disabled="withdrawing === app.id"
                  @click="withdraw(app.id)"
                >
                  <X :size="13" /> 撤回申请
                </button>
                <RouterLink :to="`/projects/${app.project.id}`" class="text-xs font-medium text-primary hover:underline">
                  查看项目 →
                </RouterLink>
              </div>
            </div>
          </article>
        </div>
        <div v-else class="rounded-2xl border border-dashed border-base-300 bg-base-100/60 px-6 py-14 text-center">
          <Send :size="28" class="mx-auto text-base-content/35" />
          <h3 class="mt-3 font-semibold">还没有发出申请</h3>
          <p class="mt-1 text-sm text-base-content/55">先在技能名片里填上你能做的事，再去项目详情页申请加入。</p>
          <RouterLink to="/" class="btn btn-primary btn-sm mt-4">去发现项目</RouterLink>
        </div>
      </section>
    </template>
  </div>
</template>
