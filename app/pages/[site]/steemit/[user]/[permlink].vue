<script setup lang="ts">
/** One Steemit post, rendered here. Upvotes and comments happen on steemit.com. */
const route = useRoute()
const { site, path } = useSite()

const user = computed(() => normalizeSteemUser(String(route.params.user)))
const entry = computed(() => site.value!.config.menu.find(m => m.type === 'steemit' && m.steemUser === user.value))

const post = ref<SteemPost | null>(null)
const error = ref('')
watchEffect(async () => {
  const permlink = String(route.params.permlink)
  post.value = null
  error.value = ''
  if (!entry.value) return void (error.value = '스팀잇 계정이 메뉴에 없어요.')
  try {
    const p = await steemPost(user.value, permlink)
    if (!p) error.value = '없는 글이에요.'
    else post.value = p
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
})

const html = computed(() => (post.value ? renderSteemBody(post.value.body) : ''))
useHead({ title: () => (post.value ? `${post.value.title} - ${site.value!.config.title}` : site.value!.config.title) })
</script>

<template>
  <div>
    <p v-if="error" class="mh-empty">{{ error }}</p>
    <article v-else-if="post" class="mh-box reader">
      <h1 class="mh-page-title">{{ post.title }}</h1>
      <!-- sanitized with DOMPurify in renderSteemBody -->
      <div class="steem-body" v-html="html" />
      <div v-if="post.tags.length" class="bt-tags">
        <span class="mh-muted">분류 :</span>
        <NuxtLink v-for="t in post.tags" :key="t" :to="{ path: path(`steemit/${user}`), query: { tag: t } }">#{{ t }}</NuxtLink>
      </div>
      <div class="mh-row meta">
        <span class="mh-muted">{{ formatDate(post.created) }}<template v-if="post.updated && post.updated !== post.created"> (수정 {{ formatDate(post.updated) }})</template></span>
        <span class="mh-muted">▲ {{ post.votes }} · 댓글 {{ post.comments }}</span>
        <span class="mh-spacer" />
        <NuxtLink class="mh-btn small" :to="path(`steemit/${user}`)">목록</NuxtLink>
        <a class="mh-btn small primary" :href="post.url" target="_blank" rel="noopener noreferrer">스팀잇에서 업보팅·댓글 ↗</a>
      </div>
    </article>
    <p v-else class="mh-empty">…</p>
  </div>
</template>

<style scoped>
.steem-body {
  overflow-wrap: anywhere;
  line-height: 1.7;
}
.steem-body :deep(img) {
  max-width: 100%;
  height: auto;
}
.steem-body :deep(center) {
  display: block;
  text-align: center;
}
.steem-body :deep(.pull-left) {
  float: left;
  max-width: 50%;
  margin: 0 1em 0.5em 0;
}
.steem-body :deep(.pull-right) {
  float: right;
  max-width: 50%;
  margin: 0 0 0.5em 1em;
}
.steem-body :deep(.text-justify) {
  text-align: justify;
}
.steem-body :deep(blockquote) {
  margin: 0.8em 0;
  padding: 0.2em 1em;
  border-left: 3px solid var(--border);
  color: var(--fg-muted);
}
.steem-body :deep(pre) {
  overflow-x: auto;
  padding: 0.8em;
  background: var(--bg-soft, rgba(127, 127, 127, 0.1));
}
.steem-body :deep(table) {
  border-collapse: collapse;
  max-width: 100%;
  display: block;
  overflow-x: auto;
}
.steem-body :deep(th),
.steem-body :deep(td) {
  padding: 4px 8px;
  border: 1px solid var(--border);
}
.steem-body :deep(hr) {
  border: none;
  border-top: 1px solid var(--border);
}
.steem-body::after {
  content: '';
  display: block;
  clear: both;
}
.meta {
  margin-top: 20px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
  flex-wrap: wrap;
}
</style>
