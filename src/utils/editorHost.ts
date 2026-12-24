import type { ExtendedMeta2dData } from '~/types'

export const embedded = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('embed')
const CHANNEL = 'meta2d-editor/v1'
const ORIGIN = import.meta.env.VITE_EDITOR_HOST_ORIGIN || (embedded ? window.location.origin : '')

export interface HostDocument {
  documentId: string
  diagram: unknown
  catalog?: unknown
}

function send(type: string, payload: Record<string, unknown> = {}) {
  window.parent.postMessage({ channel: CHANNEL, type, ...payload }, ORIGIN)
}

let pending: { requestId: string; documentId: string; finish: (ok: boolean) => void } | undefined
let sequence = 0

export function requestSave(documentId: string, diagram: ExtendedMeta2dData) {
  if (pending || !documentId) return Promise.resolve(false)
  const requestId = `${Date.now()}-${++sequence}`
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => finish(false), 15000)
    function finish(ok: boolean) {
      clearTimeout(timer)
      pending = undefined
      resolve(ok)
    }
    pending = { requestId, documentId, finish }
    try {
      // 内核快照可能含函数，传输内容与导出的可编辑 JSON 保持一致。
      send('save', { documentId, requestId, diagram: JSON.parse(JSON.stringify(diagram)) })
    } catch {
      finish(false)
    }
  })
}

export function reportDirty(documentId: string, dirty: boolean) {
  if (embedded && documentId) send('dirty', { documentId, dirty })
}

// 只有部署方配置的父窗口可以加载图纸或确认保存，URL 不接受任意来源参数。
export function connectHost(load: (doc: HostDocument) => Promise<boolean>) {
  if (!embedded || window.parent === window || !/^https?:\/\/[^/]+$/.test(ORIGIN)) return () => {}
  let loading = false
  async function receive(event: MessageEvent) {
    if (event.source !== window.parent || event.origin !== ORIGIN || event.data?.channel !== CHANNEL) return
    const { type, requestId, documentId, diagram, catalog, ok } = event.data
    if (typeof requestId !== 'string' || !requestId || typeof documentId !== 'string' || !documentId) return
    if (type === 'save-result') {
      if (pending?.requestId === requestId && pending.documentId === documentId) pending.finish(ok === true)
      return
    }
    if (type !== 'load') return
    const reply = (success: boolean, error?: string) => send('load-result', { requestId, documentId, ok: success, error })
    if (loading || pending) return reply(false, 'busy')
    loading = true
    try {
      const loaded = await load({ documentId, diagram, catalog })
      reply(loaded, loaded ? undefined : 'cancelled')
    } catch {
      reply(false, 'invalid')
    } finally {
      loading = false
    }
  }
  window.addEventListener('message', receive)
  send('ready')
  return () => {
    window.removeEventListener('message', receive)
    pending?.finish(false)
  }
}
