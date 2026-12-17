<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { ArrowLeft, Check, Info, Send, Sparkles } from "@lucide/vue";
import { api } from "../services/api";
import { meta, notify, refreshStats, user } from "../stores/state";
import type { Project } from "../types";

const router = useRouter();
const submitting = ref(false);
const error = ref("");
const form = reactive({
  title: "",
  tagline: "",
  competition: "",
  description: "",
  rolesNeeded: [] as string[],
  skillsNeeded: [] as string[],
  weeklyHours: 8,
  teamSize: 4,
  deadline: "",
  contact: user.value?.contact || "",
});

const previewTitle = computed(() => form.title.trim() || "项目名称会显示在这里");
const previewTagline = computed(() => form.tagline.trim() || "用一句话说清：做什么、为谁做、现在到哪一步了");
const previewRoles = computed(() => (form.rolesNeeded.length ? form.rolesNeeded : ["待选择所需角色"]));

function toggle(list: string[], value: string, max: number) {
  const idx = list.indexOf(value);
  if (idx >= 0) list.splice(idx, 1);
  else if (list.length >= max) notify(`最多选择 ${max} 项`, "error");
  else list.push(value);
}

async function submit() {
  error.value = "";
  if (form.rolesNeeded.length === 0) {
    error.value = "请至少选择一个正在招募的角色";
    return;
  }
  submitting.value = true;
  try {
    const data = await api.post<{ project: Project }>("/api/projects", form);
    notify("招募已发布，快把链接发给同学吧");
    await refreshStats();
    await router.push(`/projects/${data.project.id}`);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "发布失败";
    notify(error.value, "error");
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <RouterLink to="/" class="inline-flex items-center gap-1.5 text-sm text-base-content/60 hover:text-primary">
        <ArrowLeft :size="15" /> 返回项目列表
      </RouterLink>
      <h1 class="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">发布招募</h1>
      <p class="mt-1.5 text-sm text-base-content/60">
        别只写「招人」。把缺什么角色、每周投多少时间、做到什么时候说清楚，合适的人才知道该不该来。
      </p>
    </div>

    <form class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="submit">
      <div class="space-y-6">
        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <h2 class="section-title text-base font-bold">基本信息</h2>
          <div class="mt-4 space-y-4">
            <label class="form-control w-full">
              <span class="label-text mb-1.5 text-sm font-medium">项目名称 <span class="text-error">*</span></span>
              <input
                v-model="form.title"
                type="text"
                maxlength="60"
                required
                class="input input-bordered w-full"
                placeholder="例如：银龄智享——社区老人智能设备陪诊小程序"
              />
              <span class="mt-1 text-right text-xs text-base-content/45">{{ form.title.length }}/60</span>
            </label>

            <label class="form-control w-full">
              <span class="label-text mb-1.5 text-sm font-medium">一句话介绍 <span class="text-error">*</span></span>
              <input
                v-model="form.tagline"
                type="text"
                maxlength="80"
                required
                class="input input-bordered w-full"
                placeholder="用一句话说清：做什么、给谁用、现在做到哪一步"
              />
              <span class="mt-1 text-right text-xs text-base-content/45">{{ form.tagline.length }}/80</span>
            </label>

            <label class="form-control w-full">
              <span class="label-text mb-1.5 text-sm font-medium">目标赛事 <span class="text-error">*</span></span>
              <select v-model="form.competition" class="select select-bordered w-full" required>
                <option value="" disabled>请选择你要参加的比赛</option>
                <option v-for="item in meta.competitions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>

            <label class="form-control w-full">
              <span class="label-text mb-1.5 text-sm font-medium">项目介绍 <span class="text-error">*</span></span>
              <textarea
                v-model="form.description"
                rows="6"
                maxlength="2000"
                required
                class="textarea textarea-bordered w-full leading-relaxed"
                placeholder="1. 项目解决什么问题、用户是谁；2. 已经做了什么（调研、原型、已有成员）；3. 现在最需要队友帮你完成什么。"
              />
              <span class="mt-1 text-right text-xs text-base-content/45">{{ form.description.length }}/2000（至少 20 字）</span>
            </label>
          </div>
        </section>

        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <h2 class="section-title text-base font-bold">我们在找谁</h2>
          <div class="mt-4 space-y-5">
            <fieldset>
              <legend class="mb-2 text-sm font-medium">还需哪些角色 <span class="text-error">*</span>（选 1—4 项）</legend>
              <div class="flex flex-wrap gap-2">
                <label
                  v-for="item in meta.roles"
                  :key="item"
                  class="role-chip inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-base-300 bg-base-100 px-3 py-1.5 text-sm"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    :checked="form.rolesNeeded.includes(item)"
                    @change="toggle(form.rolesNeeded, item, 4)"
                  />
                  {{ item }}
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend class="mb-2 text-sm font-medium">希望具备的技能（选填，最多 4 项，不选表示不限）</legend>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="item in meta.skills"
                  :key="item"
                  class="role-chip inline-flex items-center gap-1 rounded-full border border-base-300 bg-base-100 px-2.5 py-1 text-xs"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    :checked="form.skillsNeeded.includes(item)"
                    @change="toggle(form.skillsNeeded, item, 4)"
                  />
                  {{ item }}
                </span>
              </div>
            </fieldset>

            <div class="grid gap-4 sm:grid-cols-3">
              <label class="form-control">
                <span class="label-text mb-1.5 text-sm font-medium">每周预计投入（小时）</span>
                <input v-model.number="form.weeklyHours" type="number" min="1" max="40" class="input input-bordered w-full" required />
              </label>
              <label class="form-control">
                <span class="label-text mb-1.5 text-sm font-medium">团队规模（人）</span>
                <input v-model.number="form.teamSize" type="number" min="2" max="10" class="input input-bordered w-full" required />
              </label>
              <label class="form-control">
                <span class="label-text mb-1.5 text-sm font-medium">招募截止日期</span>
                <input v-model="form.deadline" type="date" class="input input-bordered w-full" />
              </label>
            </div>

            <label class="form-control w-full">
              <span class="label-text mb-1.5 text-sm font-medium">联系方式 <span class="text-error">*</span></span>
              <input
                v-model="form.contact"
                type="text"
                maxlength="60"
                required
                class="input input-bordered w-full"
                placeholder="微信号 / QQ 号（仅通过的队友可见）"
              />
              <span class="mt-1 text-xs text-base-content/45">不会公开展示，只有你通过申请的队友和团队成员能看到。</span>
            </label>
          </div>
        </section>

        <div v-if="error" class="alert alert-error">
          <Info :size="18" />
          <span>{{ error }}</span>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <button class="btn btn-primary gap-1.5" type="submit" :disabled="submitting">
            <Send :size="16" /> {{ submitting ? "发布中…" : "发布招募" }}
          </button>
          <RouterLink to="/" class="btn btn-ghost">先不发布</RouterLink>
        </div>
      </div>

      <!-- 右侧实时预览 -->
      <aside class="space-y-4 lg:sticky lg:top-20">
        <div class="rounded-2xl border border-base-300/70 bg-base-100/80 p-5">
          <div class="flex items-center gap-1.5 text-xs font-semibold text-base-content/55">
            <Sparkles :size="14" class="text-secondary" /> 同学在列表里会看到
          </div>
          <div class="mt-3 rounded-2xl border border-base-300/70 bg-base-100 p-4">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="badge badge-sm border-0 bg-primary/10 font-medium text-primary">{{ form.competition || "目标赛事" }}</span>
              <span class="badge badge-sm border-0 bg-success/10 text-success">招募中</span>
            </div>
            <h3 class="mt-2.5 line-clamp-2 font-bold leading-snug">{{ previewTitle }}</h3>
            <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-base-content/60">{{ previewTagline }}</p>
            <div class="mt-3 flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] text-base-content/45">还缺</span>
              <span
                v-for="role in previewRoles"
                :key="role"
                class="badge badge-sm border-0 bg-secondary/20"
              >
                {{ role }}
              </span>
            </div>
            <div class="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-base-300/60 pt-2.5 text-[11px] text-base-content/50">
              <span>1/{{ form.teamSize }} 人</span>
              <span>每周 {{ form.weeklyHours }}h</span>
              <span>{{ form.deadline || "时间灵活" }}</span>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-base-300/70 bg-base-100/65 p-5 text-sm">
          <h3 class="font-bold">一张好招募卡的 4 个要素</h3>
          <ul class="mt-3 space-y-2.5 text-[13px] leading-relaxed text-base-content/65">
            <li class="flex gap-2"><Check :size="15" class="mt-0.5 shrink-0 text-primary" /> 说清楚项目已经做到哪一步，别人好判断值不值得加入</li>
            <li class="flex gap-2"><Check :size="15" class="mt-0.5 shrink-0 text-primary" /> 写明白需要对方交付什么，而不是只写「招技术」</li>
            <li class="flex gap-2"><Check :size="15" class="mt-0.5 shrink-0 text-primary" /> 每周投入时间和截止日期要真实，别写「随时都行」</li>
            <li class="flex gap-2"><Check :size="15" class="mt-0.5 shrink-0 text-primary" /> 联系方式只给对方看，收到申请后及时回复</li>
          </ul>
        </div>
      </aside>
    </form>
  </div>
</template>
