<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { RouterLink } from "vue-router";
import { CheckCircle2, Circle, RotateCcw, Save, Sparkles, Target } from "@lucide/vue";
import { api } from "../services/api";
import { meta, notify, setUser, user } from "../stores/state";
import type { User } from "../types";

const saving = ref(false);
const form = reactive({
  displayName: user.value?.displayName || "",
  college: user.value?.college || "",
  major: user.value?.major || "",
  grade: user.value?.grade || "",
  roles: [...(user.value?.roles || [])],
  skills: [...(user.value?.skills || [])],
  competitions: [...(user.value?.competitions || [])],
  weeklyHours: user.value?.weeklyHours || 0,
  bio: user.value?.bio || "",
  contact: user.value?.contact || "",
});

const checks = computed(() => [
  { label: "昵称", done: Boolean(form.displayName.trim()) },
  { label: "学院与专业", done: Boolean(form.college.trim() && form.major.trim()) },
  { label: "年级", done: Boolean(form.grade) },
  { label: "擅长角色", done: form.roles.length > 0 },
  { label: "技能标签", done: form.skills.length >= 2 },
  { label: "每周投入时间", done: form.weeklyHours > 0 },
  { label: "目标赛事", done: form.competitions.length > 0 },
  { label: "个人简介", done: form.bio.trim().length >= 10 },
  { label: "联系方式", done: form.contact.trim().length > 0 },
]);
const completeness = computed(() => Math.round((checks.value.filter((c) => c.done).length / checks.value.length) * 100));

function toggle(list: string[], value: string, max: number) {
  const idx = list.indexOf(value);
  if (idx >= 0) list.splice(idx, 1);
  else if (list.length >= max) notify(`最多选择 ${max} 项`, "error");
  else list.push(value);
}

function reset() {
  const u = user.value;
  if (!u) return;
  form.displayName = u.displayName;
  form.college = u.college;
  form.major = u.major;
  form.grade = u.grade;
  form.roles = [...u.roles];
  form.skills = [...u.skills];
  form.competitions = [...u.competitions];
  form.weeklyHours = u.weeklyHours;
  form.bio = u.bio;
  form.contact = u.contact || "";
  notify("已恢复为上次保存的内容");
}

async function save() {
  saving.value = true;
  try {
    const data = await api.put<{ user: User }>("/api/profile", form);
    setUser(data.user);
    notify("技能名片已保存，匹配度已按新资料更新");
  } catch (e) {
    notify(e instanceof Error ? e.message : "保存失败", "error");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">我的技能名片</h1>
        <p class="mt-1.5 text-sm text-base-content/60">
          不用写简历。勾选你擅长的角色和技能，系统会按「角色 40 + 技能 25 + 时间 20 + 赛事 15」计算匹配度并给出理由。
        </p>
      </div>
      <RouterLink to="/" class="btn btn-outline btn-sm gap-1.5"><Target :size="15" /> 去看匹配的项目</RouterLink>
    </div>

    <form class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]" @submit.prevent="save">
      <div class="space-y-6">
        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <h2 class="section-title text-base font-bold">基本信息</h2>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <label class="form-control">
              <span class="label-text mb-1.5 text-sm font-medium">昵称</span>
              <input v-model="form.displayName" type="text" maxlength="20" class="input input-bordered w-full" required />
            </label>
            <label class="form-control">
              <span class="label-text mb-1.5 text-sm font-medium">年级</span>
              <select v-model="form.grade" class="select select-bordered w-full">
                <option value="">请选择</option>
                <option v-for="item in meta.grades" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label class="form-control">
              <span class="label-text mb-1.5 text-sm font-medium">学院</span>
              <input v-model="form.college" type="text" maxlength="30" class="input input-bordered w-full" placeholder="例如：金融学院" />
            </label>
            <label class="form-control">
              <span class="label-text mb-1.5 text-sm font-medium">专业</span>
              <input v-model="form.major" type="text" maxlength="30" class="input input-bordered w-full" placeholder="例如：金融学" />
            </label>
          </div>
        </section>

        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <h2 class="section-title text-base font-bold">你擅长什么</h2>
          <div class="mt-4 space-y-5">
            <fieldset>
              <legend class="mb-2 text-sm font-medium">擅长角色（选 1—4 项）</legend>
              <div class="flex flex-wrap gap-2">
                <label
                  v-for="item in meta.roles"
                  :key="item"
                  class="role-chip inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-base-300 bg-base-100 px-3 py-1.5 text-sm"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    :checked="form.roles.includes(item)"
                    @change="toggle(form.roles, item, 4)"
                  />
                  {{ item }}
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend class="mb-2 text-sm font-medium">技能标签（选 1—8 项，越具体匹配越准）</legend>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="item in meta.skills"
                  :key="item"
                  class="role-chip inline-flex items-center gap-1 rounded-full border border-base-300 bg-base-100 px-2.5 py-1 text-xs"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    :checked="form.skills.includes(item)"
                    @change="toggle(form.skills, item, 8)"
                  />
                  {{ item }}
                </span>
              </div>
            </fieldset>

            <fieldset>
              <legend class="mb-2 text-sm font-medium">想参加哪些比赛（可多选）</legend>
              <div class="flex flex-wrap gap-2">
                <label
                  v-for="item in meta.competitions"
                  :key="item"
                  class="role-chip inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-base-300 bg-base-100 px-3 py-1.5 text-sm"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs"
                    :checked="form.competitions.includes(item)"
                    @change="toggle(form.competitions, item, 6)"
                  />
                  {{ item }}
                </label>
              </div>
            </fieldset>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="form-control">
                <span class="label-text mb-1.5 text-sm font-medium">每周可投入时间（小时）</span>
                <input v-model.number="form.weeklyHours" type="number" min="0" max="60" class="input input-bordered w-full" />
                <input v-model.number="form.weeklyHours" type="range" min="0" max="30" step="1" class="range range-primary range-xs mt-2" aria-label="每周可投入时间滑块" />
              </label>
              <label class="form-control">
                <span class="label-text mb-1.5 text-sm font-medium">联系方式（仅发起人通过申请后可见）</span>
                <input v-model="form.contact" type="text" maxlength="60" class="input input-bordered w-full" placeholder="微信号 / QQ 号" />
              </label>
            </div>
          </div>
        </section>

        <section class="rounded-2xl border border-base-300/70 bg-base-100/80 p-6 sm:p-8">
          <h2 class="section-title text-base font-bold">用一句话介绍自己</h2>
          <label class="form-control mt-4">
            <textarea
              v-model="form.bio"
              rows="4"
              maxlength="300"
              class="textarea textarea-bordered w-full leading-relaxed"
              placeholder="例如：做过两年班级学习委员，擅长把想法写成能落地的计划书；参加过 1 次大创校赛，负责财务测算和计划书统稿。"
            />
            <span class="mt-1 text-right text-xs text-base-content/45">{{ form.bio.length }}/300</span>
          </label>
        </section>

        <div class="flex flex-wrap items-center gap-3">
          <button class="btn btn-primary gap-1.5" type="submit" :disabled="saving">
            <Save :size="16" /> {{ saving ? "保存中…" : "保存技能名片" }}
          </button>
          <button class="btn btn-ghost gap-1.5" type="button" @click="reset">
            <RotateCcw :size="15" /> 撤销未保存修改
          </button>
        </div>
      </div>

      <aside class="space-y-4 lg:sticky lg:top-20">
        <div class="rounded-2xl border border-base-300/70 bg-base-100/80 p-5">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold">名片完整度</span>
            <span class="text-2xl font-extrabold text-primary">{{ completeness }}%</span>
          </div>
          <div class="mt-2.5 h-1.5 overflow-hidden rounded-full bg-base-200">
            <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${completeness}%` }" />
          </div>
          <ul class="mt-4 space-y-1.5">
            <li v-for="item in checks" :key="item.label" class="flex items-center gap-2 text-xs" :class="item.done ? 'text-base-content/75' : 'text-base-content/45'">
              <CheckCircle2 v-if="item.done" :size="14" class="text-success" />
              <Circle v-else :size="14" />
              {{ item.label }}
            </li>
          </ul>
          <p class="mt-3 text-[11px] leading-relaxed text-base-content/50">
            <Sparkles :size="11" class="mr-0.5 inline" /> 完整度不是门槛，但填得越全，列表里的匹配分越能反映真实情况。
          </p>
        </div>

        <div class="rounded-2xl border border-base-300/70 bg-base-100/65 p-5">
          <h3 class="text-sm font-bold">你的名片预览</h3>
          <div class="mt-3 rounded-xl border border-base-300/70 bg-base-100 p-4">
            <div class="flex items-center gap-2.5">
              <span class="grid size-9 place-items-center rounded-full bg-primary/12 font-bold text-primary">
                {{ (form.displayName || "我").slice(0, 1) }}
              </span>
              <div>
                <div class="text-sm font-semibold">{{ form.displayName || "未填写昵称" }}</div>
                <div class="text-[11px] text-base-content/50">{{ [form.college, form.major, form.grade].filter(Boolean).join(" · ") || "学院 · 专业 · 年级" }}</div>
              </div>
            </div>
            <div class="mt-3 flex flex-wrap gap-1">
              <span v-for="role in form.roles" :key="role" class="badge badge-sm border-0 bg-secondary/25">{{ role }}</span>
              <span v-for="skill in form.skills.slice(0, 6)" :key="skill" class="rounded bg-base-200 px-1.5 py-0.5 text-[11px] text-base-content/65">{{ skill }}</span>
            </div>
            <p class="mt-2.5 line-clamp-3 text-xs leading-relaxed text-base-content/60">{{ form.bio || "写一句自我介绍，让发起人更快了解你。" }}</p>
          </div>
        </div>
      </aside>
    </form>
  </div>
</template>
