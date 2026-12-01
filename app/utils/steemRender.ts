import DOMPurify from 'dompurify'
import { marked } from 'marked'

/*
 * Steemit post bodies are Markdown mixed with raw HTML (<center>, <div class="pull-left">, …).
 * Render like steemit.com does (line breaks kept, bare image URLs shown as images),
 * then sanitize: the body is written by someone else, so no scripts, styles, frames or forms.
 */

const BARE_IMAGE = /(^|[\s>])(https:\/\/[^\s<>"')\]]+?\.(?:png|jpe?g|gif|webp)(?:\?[^\s<>"')\]]*)?)(?=$|[\s<])/gim

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer nofollow')
  }
  if (node.tagName === 'IMG') {
    node.setAttribute('loading', 'lazy')
    node.setAttribute('referrerpolicy', 'no-referrer')
  }
})

export function renderSteemBody(body: string): string {
  const md = body.replace(BARE_IMAGE, '$1![]($2)')
  const html = marked.parse(md, { gfm: true, breaks: true, async: false })
  return DOMPurify.sanitize(html, {
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['style'],
  })
}
