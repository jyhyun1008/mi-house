<script setup lang="ts">
/** Steemit board: the account's own posts, listed like Board. Only accounts in the site's menu are shown. */
const route = useRoute()
const { site, path, isOwner } = useSite()

const user = computed(() => normalizeSteemUser(String(route.params.user)))
const entry = computed(() => site.value!.config.menu.find(m => m.type === 'steemit' && m.steemUser === user.value))

const posts = ref<SteemPost[]>([])
const loaded = ref(false)
const error = ref('')
watch(entry, async (m) => {
  posts.value = []
  error.value = ''
  loaded.value = false
  if (!m) return void (loaded.value = true)
  try {
    posts.value = await steemPosts(user.value)
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
  finally {
    loaded.value = true
  }
}, { immediate: true })

const { tags, active, filtered, to } = useTagFilter(posts, p => p.tags)

const PER = 20
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PER)))
const page = computed(() => Math.min(pageCount.value, Math.max(1, Number(route.query.page) || 1)))
const shown = computed(() => filtered.value.slice((page.value - 1) * PER, page.value * PER))

const dot = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { year: '2-digit', month: '2-digit', day: '2-digit' }).replace(/\s/g, '').replace(/\.$/, '')
const isNew = (p: SteemPost) => Date.now() - Date.parse(p.created) < 3 * 86_400_000
</script>

<template>
  <div class="bt">
    <div class="bt-head">
      <h1 class="bt-title">{{ entry?.label || 'Steemit' }}<small v-if="active">#{{ active }}</small></h1>
      <span class="bt-total">Total <b>{{ filtered.length }}</b> · Page <b>{{ page }}</b>/{{ pageCount }}</span>
    </div>
    <table v-if="shown.length" class="bt-list">
      <thead>
        <tr><th class="num hide-sm">No.</th><th>Title</th><th class="date">Date</th><th class="cnt hide-sm">▲</th></tr>
      </thead>
      <tbody>
        <tr v-for="(p, i) in shown" :key="p.id">
          <td class="num hide-sm">{{ filtered.length - (page - 1) * PER - i }}</td>
          <td class="subj">
            <NuxtLink :to="path(`steemit/${user}/${encodeURIComponent(p.permlink)}`)">{{ p.title || p.permlink }}</NuxtLink><span v-if="p.comments" class="cmt">[{{ p.comments }}]</span><span v-if="isNew(p)" class="bt-new">N</span>
            <small class="sum">{{ steemExcerpt(p.body) }}</small>
          </td>
          <td class="date">{{ dot(p.created) }}</td>
          <td class="cnt hide-sm">{{ p.votes }}</td>
        </tr>
      </tbody>
    </table>
    <div v-else class="bt-empty">
      <template v-if="!entry">
        스팀잇 계정이 메뉴에 없어요.
        <p v-if="isOwner"><NuxtLink class="mh-btn primary" :to="path('admin')">관리 → 메뉴에서 스팀잇 유저네임을 넣어요</NuxtLink></p>
      </template>
      <template v-else>{{ error || (!loaded ? 'Now Loading…' : active ? `#${active} 글이 없어요.` : '아직 글이 없어요.') }}</template>
    </div>
    <div class="bt-foot">
      <NuxtLink v-if="active" class="bt-btn" :to="to(null)">목록</NuxtLink>
      <span v-else />
      <a v-if="entry" class="bt-btn" :href="`${STEEMIT_WEB}/@${user}`" target="_blank" rel="noopener noreferrer">@{{ user }} ↗</a>
    </div>
    <BtPaging :page="page" :pages="pageCount" />
    <TagSidebar :tags="tags" :active="active" :total="posts.length" :to="to" />
  </div>
</template>

<style scoped>
.sum {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--fg-muted);
  font-size: 11px;
}
.cmt {
  margin-left: 4px;
  color: var(--accent);
  font-size: 11px;
}
</style>
