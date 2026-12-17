<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  MapPin,
  MessageSquareText,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "@lucide/vue";
import MatchBadge from "../components/MatchBadge.vue";
import { api } from "../services/api";
import { notify, refreshStats, user } from "../stores/state";
import type { Project } from "../types";

const route = useRoute();
const project = ref<Project | null>(null);
const loading = ref(true);
const error = ref("");
const submitting = ref(false);
const handlingId = ref<number | null>(null);
const statusBusy = ref(false);
const applyForm = ref({ role: "", message: "", weeklyHours: 8 });

const loginLink = computed(() => `/login?redirect=${encodeURIComponent(route.fullPath)}`);
const paragraphs = computed(() => (project.value?.description || "").split(/\n+/).filter(Boolean));
const pendingApplications = computed(() => (project.value?.applications || []).filter((a) => a.status === "pending"));
const handledApplications = computed(() => (project.value?.applications || []).filter((a) => a.status !== "pending"));
const checklistDone = computed(() => (project.value?.checklist || []).filter((i) => i.done).length);
const checklistPercent = computed(() =>
  project.value?.checklist?.length ? Math.round((checklistDone.value / project.value.checklist.length) * 100) : 0,
);
const canApply = computed(() => {
  const p = project.value;
  if (!p || !user.value) return false;
  return !p.isOwner && !p.isMember && !p.appliedStatus && p.status === "open" && !p.isFull;
});
const daysLeft = computed(() => {
  const p = project.value;
  if (!p?.deadline) return null;
  return Math.ceil((new Date(p.deadline + "T23:59:59").getTime() - Date.now()) / 86400000);
});

function statusLabel(status: string) {
  if (status === "pending") return "审核中";
  if (status === "accepted") return "已通过";
  if (status === "rejected") return "未通过";
  return status;
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const data = await api.get<{ project: Project }>(`/api/projects/${route.params.id}`);
    project.value = data.project;
    if (data.project.rolesNeeded.length) {
      applyForm.value.role = data.project.rolesNeeded[0];
    }
    applyForm.value.weeklyHours = data.project.weeklyHours || user.value?.weeklyHours || 8;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "加载失败";
  } finally {
    loading.value = false;
  }
}

async function submitApplication() {
  const p = project.value;
  if (!p) return;
  if (applyForm.value.message.trim().length < 5) {
    notify("写一句 5 个字以上的自荐，让发起人知道你能做什么", "error");
    return;
  }
  submitting.value = true;
  try {
    const data = await api.post<{ project: Project }>(`/api/projects/${p.id}/apply`, applyForm.value);
    project.value = data.project;
    notify("申请已发送，等待发起人处理");
    await refreshStats();
  } catch (e) {
    notify(e instanceof Error ? e.message : "申请失败", "error");
  } finally {
    submitting.value = false;
  }
}

async function decide(applicationId: number, action: "accept" | "reject") {
  handlingId.value = applicationId;
  try {
    const data = await api.patch<{ project: Project }>(`/api/applications/${applicationId}`, { action });
    project.value = data.project;
    notify(action === "accept" ? "已通过申请，对方已加入团队" : "已婉拒这份申请");
    await refreshStats();
  } catch (e) {
    notify(e instanceof Error ? e.message : "操作失败", "error");
  } finally {
    handlingId.value = null;
  }
}

async function toggleChecklist(key: string, done: boolean) {
  if (!project.value) return;
  try {
    const data = await api.put<{ project: Project }>(`/api/projects/${project.value.id}/checklist`, { key, done });
    project.value = data.project;
  } catch (e) {
    notify(e instanceof Error ? e.message : "操作失败", "error");
  }
}

async function toggleStatus() {
  const p = project.value;
  if (!p) return;
  statusBusy.value = true;
  try {
    const data = await api.patch<{ project: Project }>(`/api/projects/${p.id}/status`, {
      status: p.status === "open" ? "closed" : "open",
    });
    project.value = data.project;
    notify(p.status === "open" ? "已停止招募" : "已重新开放招募");
    await refreshStats();
  } catch (e) {
    notify(e instanceof Error ? e.message : "操作失败", "error");
  } finally {
    statusBusy.value = false;
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    notify("项目链接已复制，发给同学看看吧");
  } catch {
    notify("复制失败，请手动复制地址栏链接", "error");
  }
}

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <RouterLink to="/" class="inline-flex items-center gap-1.5 text-sm text-base-content/60 hover:text-primary">
      <ArrowLeft :size="15" /> 返回项目列表
    </RouterLink>

    <div v-if="loading" class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="space-y-4">
        <div class="skeleton h-10 w-2/3 rounded-xl" />
        <div class="skeleton h-5 w-1/2 rounded-lg" />
        <div class="skeleton h-64 rounded-2xl" />
      </div>
      <div class="skeleton h-80 rounded-2xl" />
    </div>

    <div v-else-if="error" class="rounded-2xl border border-base-300 bg-base-100 px-6 py-16 text-center">
      <h2 class="text-lg font-bold">{{ error }}</h2>
      <p class="mt-2 text-sm text-base-content/55">这个项目可能已被删除或链接有误。</p>
      <RouterLink to="/" class="btn btn-primary btn-sm mt-5">回到项目列表</RouterLink>
    </div>

    <div v-else-if="project" class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <!-- 左侧主体 -->
      <div class="space-y-6">
        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <div class="flex flex-wrap items-center gap-2">
            <span class="badge border-0 bg-primary/10 font-medium text-primary">{{ project.competition }}</span>
            <span v-if="project.status === 'closed'" class="badge badge-ghost">已停止招募</span>
            <span v-else-if="project.isFull" class="badge border-0 bg-warning/15 text-warning">已满员</span>
            <span v-else class="badge border-0 bg-success/10 text-success">招募中</span>
            <span v-if="project.isOwner" class="badge border-0 bg-secondary/25">我是发起人</span>
            <span v-else-if="project.isMember" class="badge border-0 bg-secondary/25">我已加入</span>
          </div>

          <h1 class="mt-4 text-2xl font-extrabold leading-snug tracking-tight sm:text-3xl">{{ project.title }}</h1>
          <p class="mt-2 text-base leading-relaxed text-base-content/70">{{ project.tagline }}</p>

          <div class="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-base-content/60">
            <span class="inline-flex items-center gap-1.5"><Users :size="15" /> {{ project.membersCount }}/{{ project.teamSize }} 人</span>
            <span class="inline-flex items-center gap-1.5"><Clock3 :size="15" /> 每周预计投入 {{ project.weeklyHours }} 小时</span>
            <span class="inline-flex items-center gap-1.5">
              <CalendarClock :size="15" />
              <template v-if="project.deadline">
                {{ project.deadline }}
                <template v-if="daysLeft !== null && daysLeft >= 0">（剩 {{ daysLeft }} 天）</template>
                <template v-else-if="daysLeft !== null">（已截止）</template>
              </template>
              <template v-else>时间灵活</template>
            </span>
          </div>

          <div class="soft-divider my-6" />

          <h2 class="text-base font-bold">项目介绍</h2>
          <div class="mt-3 space-y-3 text-[15px] leading-7 text-base-content/80">
            <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
          </div>

          <div class="mt-7 grid gap-4 sm:grid-cols-2">
            <div class="rounded-xl bg-base-200/60 p-4">
              <div class="text-xs font-semibold text-base-content/55">还在找这样的角色</div>
              <div class="mt-2 flex flex-wrap gap-1.5">
                <span
                  v-for="item in project.rolesNeeded"
                  :key="item"
                  class="badge border-0 bg-secondary/25 px-3 py-3.5 font-medium"
                >
                  {{ item }}
                </span>
              </div>
            </div>
            <div class="rounded-xl bg-base-200/60 p-4">
              <div class="text-xs font-semibold text-base-content/55">希望你会一点</div>
              <div class="mt-2 flex flex-wrap gap-1.5">
                <span
                  v-for="item in project.skillsNeeded"
                  :key="item"
                  class="rounded-lg border border-base-300 bg-base-100 px-2.5 py-1 text-sm"
                >
                  {{ item }}
                </span>
                <span v-if="!project.skillsNeeded.length" class="text-sm text-base-content/45">不限技能，愿意学就行</span>
              </div>
            </div>
          </div>

          <div v-if="project.contact" class="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-success/25 bg-success/8 px-4 py-3 text-sm">
            <ShieldCheck :size="16" class="text-success" />
            <span class="text-base-content/70">发起人联系方式：</span>
            <strong class="font-semibold">{{ project.contact }}</strong>
            <span v-if="project.isMember" class="text-xs text-base-content/45">（仅团队成员可见）</span>
          </div>
        </section>

        <!-- 团队成员 -->
        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="section-title text-lg font-bold">项目成员</h2>
            <span class="text-xs text-base-content/50">{{ project.membersCount }} / {{ project.teamSize }} 人</span>
          </div>
          <div class="mt-4 grid gap-3 sm:grid-cols-2">
            <div
              v-for="member in project.members"
              :key="member.userId"
              class="flex items-start gap-3 rounded-xl border border-base-300/60 bg-base-100 p-3.5"
            >
              <span class="grid size-10 shrink-0 place-items-center rounded-full bg-primary/12 font-bold text-primary">
                {{ member.displayName.slice(0, 1) }}
              </span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-semibold">{{ member.displayName }}</span>
                  <span class="badge badge-sm border-0 bg-base-200">{{ member.role }}</span>
                </div>
                <div class="mt-0.5 text-xs text-base-content/55">
                  {{ member.college }} · {{ member.major }} · {{ member.grade }}
                </div>
                <div v-if="member.skills.length" class="mt-1.5 flex flex-wrap gap-1">
                  <span
                    v-for="skill in member.skills.slice(0, 4)"
                    :key="skill"
                    class="rounded bg-base-200/70 px-1.5 py-0.5 text-[11px] text-base-content/60"
                  >
                    {{ skill }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 组队清单 -->
        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="section-title text-lg font-bold">组队前先确认这 5 件事</h2>
              <p class="mt-1.5 text-sm text-base-content/55">
                {{ project.isMember ? "团队成员可共同勾选确认，减少中途扯皮。" : "成队后由团队成员逐项确认；这是我们对队友的善意提醒。" }}
              </p>
            </div>
            <div class="text-right">
              <div class="text-2xl font-extrabold text-primary">{{ checklistPercent }}%</div>
              <div class="text-[11px] text-base-content/50">{{ checklistDone }}/{{ project.checklist.length }} 已完成</div>
            </div>
          </div>
          <div class="mt-4 h-1.5 overflow-hidden rounded-full bg-base-200">
            <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${checklistPercent}%` }" />
          </div>
          <ul class="mt-4 space-y-2">
            <li v-for="item in project.checklist" :key="item.key">
              <label
                class="flex items-start gap-3 rounded-xl border border-base-300/60 px-3.5 py-3"
                :class="project.isMember ? 'cursor-pointer hover:bg-base-200/50' : ''"
              >
                <input
                  type="checkbox"
                  class="checkbox checkbox-primary checkbox-sm mt-0.5"
                  :checked="item.done"
                  :disabled="!project.isMember"
                  @change="toggleChecklist(item.key, ($event.target as HTMLInputElement).checked)"
                />
                <span class="min-w-0">
                  <span class="block text-sm font-medium" :class="item.done ? 'text-base-content/55 line-through' : ''">{{ item.label }}</span>
                  <span class="mt-0.5 block text-xs text-base-content/50">{{ item.hint }}</span>
                </span>
              </label>
            </li>
          </ul>
        </section>

        <!-- 发起人视角：申请管理 -->
        <section v-if="project.isOwner" class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="section-title text-lg font-bold">收到的申请</h2>
            <span class="badge border-0 bg-primary/10 text-primary">{{ pendingApplications.length }} 条待处理</span>
          </div>
          <p v-if="!pendingApplications.length && !handledApplications.length" class="mt-4 text-sm text-base-content/55">
            还没有人申请。把项目链接发到班级群或社团群，会更快找到合适的队友。
          </p>

          <div v-if="pendingApplications.length" class="mt-4 space-y-3">
            <article
              v-for="app in pendingApplications"
              :key="app.id"
              class="rounded-xl border border-base-300/70 bg-base-100 p-4"
            >
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="flex items-start gap-3">
                  <span class="grid size-9 shrink-0 place-items-center rounded-full bg-secondary/25 font-bold">
                    {{ app.applicant.displayName.slice(0, 1) }}
                  </span>
                  <div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="font-semibold">{{ app.applicant.displayName }}</span>
                      <span class="badge badge-sm border-0 bg-primary/10 text-primary">申请 {{ app.role }}</span>
                      <span class="text-xs text-base-content/50">每周 {{ app.weeklyHours }}h</span>
                    </div>
                    <div class="mt-0.5 text-xs text-base-content/55">
                      {{ app.applicant.college }} · {{ app.applicant.major }} · {{ app.applicant.grade }}
                      <template v-if="app.applicant.contact"> · 联系：{{ app.applicant.contact }}</template>
                    </div>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button
                    class="btn btn-primary btn-sm gap-1"
                    type="button"
                    :disabled="handlingId === app.id || project.isFull || project.status !== 'open'"
                    @click="decide(app.id, 'accept')"
                  >
                    <Check :size="15" /> 通过
                  </button>
                  <button
                    class="btn btn-ghost btn-sm gap-1"
                    type="button"
                    :disabled="handlingId === app.id"
                    @click="decide(app.id, 'reject')"
                  >
                    <X :size="15" /> 婉拒
                  </button>
                </div>
              </div>
              <p class="mt-3 rounded-lg bg-base-200/60 px-3 py-2.5 text-sm leading-relaxed text-base-content/80">
                {{ app.message }}
              </p>
              <div v-if="app.applicant.skills.length || app.applicant.bio" class="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-base-content/55">
                <span v-for="skill in app.applicant.skills" :key="skill" class="rounded bg-base-200 px-1.5 py-0.5">{{ skill }}</span>
                <span v-if="app.applicant.bio" class="ml-1 line-clamp-1">{{ app.applicant.bio }}</span>
              </div>
            </article>
          </div>

          <template v-if="handledApplications.length">
            <h3 class="mt-6 text-sm font-semibold text-base-content/60">已处理</h3>
            <ul class="mt-2 divide-y divide-base-300/60 rounded-xl border border-base-300/60">
              <li v-for="app in handledApplications" :key="app.id" class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span class="flex flex-wrap items-center gap-2">
                  <span class="font-medium">{{ app.applicant.displayName }}</span>
                  <span class="text-xs text-base-content/50">{{ app.applicant.college }} · 申请 {{ app.role }}</span>
                </span>
                <span
                  class="badge badge-sm border-0"
                  :class="app.status === 'accepted' ? 'bg-success/12 text-success' : 'bg-base-200 text-base-content/55'"
                >
                  {{ statusLabel(app.status) }}
                </span>
              </li>
            </ul>
          </template>

          <div class="mt-5 flex flex-wrap gap-2">
            <button class="btn btn-outline btn-sm" type="button" :disabled="statusBusy" @click="toggleStatus">
              {{ project.status === "open" ? "停止招募" : "重新开放招募" }}
            </button>
          </div>
        </section>

        <!-- 申请表单 / 状态 -->
        <section v-if="!project.isOwner" class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <template v-if="!user">
            <h2 class="text-lg font-bold">想加入这个项目？</h2>
            <p class="mt-1.5 text-sm text-base-content/60">登录后填写自荐，发起人会在「收到的申请」里看到你。</p>
            <RouterLink :to="loginLink" class="btn btn-primary btn-sm mt-4 gap-1.5">
              <UserPlus :size="16" /> 登录后申请加入
            </RouterLink>
          </template>

          <template v-else-if="project.appliedStatus === 'pending'">
            <div class="flex items-start gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-full bg-warning/15 text-warning"><Clock3 :size="18" /></span>
              <div>
                <h2 class="font-bold">申请审核中</h2>
                <p class="mt-1 text-sm text-base-content/60">你已申请「{{ applyForm.role || project.rolesNeeded[0] }}」角色，等待发起人处理。通过后这里会显示发起人的联系方式。</p>
              </div>
            </div>
          </template>

          <template v-else-if="project.appliedStatus === 'rejected'">
            <div class="flex items-start gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-full bg-base-200 text-base-content/50"><X :size="18" /></span>
              <div>
                <h2 class="font-bold">这次没有通过</h2>
                <p class="mt-1 text-sm text-base-content/60">别灰心，项目可能已经找到更合适的人选。去发现页看看其他正在招募的项目吧。</p>
                <RouterLink to="/" class="btn btn-outline btn-sm mt-4">看看其他项目</RouterLink>
              </div>
            </div>
          </template>

          <template v-else-if="project.status === 'closed'">
            <h2 class="font-bold">该项目已停止招募</h2>
            <p class="mt-1 text-sm text-base-content/60">发起人暂时关闭了申请入口，可以关注其他项目。</p>
          </template>

          <template v-else-if="project.isFull">
            <h2 class="font-bold">团队人数已满</h2>
            <p class="mt-1 text-sm text-base-content/60">当前 {{ project.teamSize }} 人已经招满，可以看看其他正在招募的项目。</p>
          </template>

          <template v-else-if="canApply">
            <h2 class="section-title text-lg font-bold">申请加入</h2>
            <p class="mt-1.5 text-sm text-base-content/55">不用写长篇简历，告诉发起人你能负责什么、每周能投入多少时间。</p>
            <form class="mt-4 space-y-4" @submit.prevent="submitApplication">
              <div class="grid gap-4 sm:grid-cols-2">
                <label class="form-control w-full">
                  <span class="label-text mb-1.5 text-sm font-medium">我想申请的角色</span>
                  <select v-model="applyForm.role" class="select select-bordered w-full" required>
                    <option v-for="item in project.rolesNeeded" :key="item" :value="item">{{ item }}</option>
                  </select>
                </label>
                <label class="form-control w-full">
                  <span class="label-text mb-1.5 text-sm font-medium">我每周可投入（小时）</span>
                  <input v-model.number="applyForm.weeklyHours" type="number" min="0" max="60" class="input input-bordered w-full" required />
                </label>
              </div>
              <label class="form-control w-full">
                <span class="label-text mb-1.5 text-sm font-medium">一句自荐</span>
                <textarea
                  v-model="applyForm.message"
                  rows="4"
                  maxlength="300"
                  class="textarea textarea-bordered w-full leading-relaxed"
                  placeholder="例如：我做过两个小程序，可以负责前端页面和接口联调；每周能投入 10 小时，周三晚和周末有空。"
                  required
                />
                <span class="mt-1 text-right text-xs text-base-content/45">{{ applyForm.message.length }}/300</span>
              </label>
              <div class="flex flex-wrap items-center gap-3">
                <button class="btn btn-primary gap-1.5" type="submit" :disabled="submitting">
                  <Send :size="16" /> {{ submitting ? "提交中…" : "发送申请" }}
                </button>
                <RouterLink :to="user ? '/profile' : loginLink" class="text-sm text-primary hover:underline">
                  想让发起人更了解你？完善技能名片 →
                </RouterLink>
              </div>
            </form>
          </template>
        </section>
      </div>

      <!-- 右侧信息栏 -->
      <aside class="space-y-4 lg:sticky lg:top-20">
        <section class="rounded-2xl border border-base-300/70 bg-base-100/85 p-5">
          <div class="flex items-center gap-3">
            <span class="grid size-11 place-items-center rounded-full bg-primary text-lg font-bold text-primary-content">
              {{ project.owner.displayName.slice(0, 1) }}
            </span>
            <div class="min-w-0">
              <div class="truncate font-bold">{{ project.owner.displayName }}</div>
              <div class="mt-0.5 flex items-center gap-1 text-xs text-base-content/55">
                <MapPin :size="12" /> {{ project.owner.college }} · {{ project.owner.major }} · {{ project.owner.grade }}
              </div>
            </div>
          </div>

          <div v-if="project.match && !project.isOwner" class="mt-4">
            <MatchBadge :match="project.match" />
            <ul class="mt-2.5 space-y-1.5">
              <li v-for="reason in project.match.reasons" :key="reason" class="flex items-start gap-1.5 text-xs leading-relaxed text-base-content/65">
                <CheckCircle2 :size="13" class="mt-0.5 shrink-0 text-primary" />
                {{ reason }}
              </li>
              <li v-if="project.match.missingRoles.length" class="flex items-start gap-1.5 text-xs leading-relaxed text-base-content/55">
                <Sparkles :size="13" class="mt-0.5 shrink-0 text-secondary" />
                项目还需要：{{ project.match.missingRoles.join("、") }}
              </li>
            </ul>
          </div>

          <div class="soft-divider my-4" />
          <dl class="space-y-2.5 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-base-content/55">目标赛事</dt>
              <dd class="text-right font-medium">{{ project.competition }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-base-content/55">招募人数</dt>
              <dd class="text-right font-medium">{{ project.membersCount }}/{{ project.teamSize }} 人</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-base-content/55">每周投入</dt>
              <dd class="text-right font-medium">{{ project.weeklyHours }} 小时</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-base-content/55">截止日期</dt>
              <dd class="text-right font-medium">{{ project.deadline || "时间灵活" }}</dd>
            </div>
          </dl>

          <div v-if="project.membersCount < project.teamSize && project.status === 'open'" class="mt-4 rounded-xl bg-primary/8 px-3.5 py-3 text-xs leading-relaxed text-base-content/65">
            还差 <strong class="text-primary">{{ project.teamSize - project.membersCount }}</strong> 人：
            {{ project.rolesNeeded.join("、") }}
          </div>

          <button type="button" class="btn btn-outline btn-sm mt-4 w-full gap-1.5" @click="copyLink">
            <Copy :size="14" /> 复制项目链接
          </button>
        </section>

        <section class="rounded-2xl border border-base-300/70 bg-base-100/65 p-5">
          <h3 class="flex items-center gap-1.5 text-sm font-bold">
            <MessageSquareText :size="15" class="text-primary" /> 组队小提示
          </h3>
          <ul class="mt-2.5 space-y-2 text-xs leading-relaxed text-base-content/60">
            <li>申请前先看「还缺什么角色」，自荐时直接说你能交付什么。</li>
            <li>成队后先把分工、例会时间、成果署名和退出机制聊清楚。</li>
            <li>匹配度只是参考，合不合拍还要聊过才知道。</li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>
