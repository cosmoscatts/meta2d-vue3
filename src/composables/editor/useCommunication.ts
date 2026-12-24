import type { HttpOptions, Meta2d } from '@meta2d/core'

import { bindSocketHandler } from '~/runtime/dispatch'
import { showPending } from '~/runtime/telemetry'
import type { ExtendedMeta2dData } from '~/types'

export interface WebsocketConfig {
  url: string
  protocols: string
}

export interface MqttConfig {
  url: string
  topics: string
  clientId: string
  username: string
  password: string
  customClientId: boolean
}

export interface HttpConfig {
  url: string
  method: 'GET' | 'POST'
  interval: number
  headers: string
  body: string
}

function parseJsonRecord(raw: string): Record<string, unknown> | undefined {
  const trimmed = raw.trim()
  if (!trimmed) {
    return undefined
  }
  const result = JSON.parse(trimmed)
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Expected object')
  return result as Record<string, unknown>
}

type ChannelState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'failed'
const wsStatus = ref<ChannelState>('disconnected')
const mqttStatus = ref<ChannelState>('disconnected')
const httpStatus = ref<ChannelState>('disconnected')
let pollTimer: ReturnType<typeof setTimeout> | undefined
let pollController: AbortController | undefined
let wsRetry: ReturnType<typeof setTimeout> | undefined
let wsAttempts = 0
let activeClient: Meta2d['mqttClient'] | undefined

const wsForm = reactive<WebsocketConfig>({
  url: '',
  protocols: '',
})

const mqttForm = reactive<MqttConfig>({
  url: '',
  topics: '',
  clientId: '',
  username: '',
  password: '',
  customClientId: false,
})

const httpForm = reactive<HttpConfig>({
  url: '',
  method: 'GET',
  interval: 3000,
  headers: '',
  body: '',
})

function stopPolling() {
  clearTimeout(pollTimer)
  pollController?.abort()
  pollController = undefined
  httpStatus.value = 'disconnected'
}

export function stopEditorConnections(instance: Meta2d) {
  clearTimeout(wsRetry)
  activeClient = undefined
  instance.closeWebsocket()
  instance.closeMqtt()
  stopPolling()
  wsStatus.value = mqttStatus.value = 'disconnected'
}

export function restoreConnectionForm(instance: Meta2d) {
  const saved = (instance.store.data as ExtendedMeta2dData).editorConnection
  Object.assign(wsForm, { url: saved?.websocket || '', protocols: '' })
  Object.assign(mqttForm, { url: saved?.mqtt || '', topics: saved?.topics || '', clientId: '', username: '', password: '', customClientId: false })
  Object.assign(httpForm, { url: saved?.http || '', method: saved?.method || 'GET', interval: saved?.interval ?? 3000, headers: '', body: '' })
}

function startSocket(url: string) {
  try {
    meta2d.connectWebsocket(url)
    const socket = meta2d.websocket
    socket.onopen = () => {
      if (socket !== meta2d.websocket) return
      wsAttempts = 0
      wsStatus.value = 'connected'
    }
    socket.addEventListener('error', () => {
      if (socket === meta2d.websocket) wsStatus.value = 'failed'
    })
    // 替代内核立即重连，避免地址不可达时持续空转。
    socket.onclose = () => {
      if (socket !== meta2d.websocket) return
      if (++wsAttempts > 5) {
        wsStatus.value = 'failed'
        return
      }
      wsStatus.value = 'reconnecting'
      wsRetry = setTimeout(() => startSocket(url), 1000 * 2 ** (wsAttempts - 1))
    }
    return true
  } catch {
    wsStatus.value = 'failed'
    return false
  }
}

export function useCommunication() {
  const { t } = useI18n()
  const { markDirty } = useProjects()

  function connectWebsocket() {
    const url = wsForm.url.trim()
    if (!url) {
      Message.warning(t('comm.wsUrlRequired'))
      return
    }

    const protocols = wsForm.protocols
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)

    meta2d.store.data.websocket = url
    meta2d.store.data.websocketProtocols = protocols.length > 1 ? protocols : (protocols[0] || undefined)

    bindSocketHandler(meta2d)
    clearTimeout(wsRetry)
    wsAttempts = 0
    wsStatus.value = 'connecting'
    if (!startSocket(url)) return Message.error(t('comm.failed'))
    showPending(meta2d)
    markDirty()
    Message.info(t('comm.wsConnected'))
  }

  function disconnectWebsocket() {
    clearTimeout(wsRetry)
    meta2d.closeWebsocket()
    wsStatus.value = 'disconnected'
    Message.info(t('comm.wsDisconnected'))
  }

  function connectMqtt() {
    const url = mqttForm.url.trim()
    if (!url) {
      Message.warning(t('comm.mqttUrlRequired'))
      return
    }

    const hasUser = Boolean(mqttForm.username.trim())
    const hasPass = Boolean(mqttForm.password.trim())
    if (hasUser !== hasPass) {
      Message.warning(t('comm.mqttAuthPair'))
      return
    }

    bindSocketHandler(meta2d)
    activeClient = undefined
    mqttStatus.value = 'connecting'
    try {
      meta2d.connectMqtt({
        mqtt: url,
        mqttTopics: mqttForm.topics.trim(),
        mqttOptions: {
          clientId: mqttForm.clientId.trim() || undefined,
          username: mqttForm.username.trim() || undefined,
          password: mqttForm.password.trim() || undefined,
          customClientId: mqttForm.customClientId,
        },
      })
      const client = meta2d.mqttClient
      activeClient = client
      const status = (value: ChannelState) => {
        if (client === activeClient) mqttStatus.value = value
      }
      client.on('connect', () => status('connected'))
      client.on('reconnect', () => status('reconnecting'))
      client.on('close', () => status('reconnecting'))
      client.on('end', () => status('disconnected'))
      client.on('offline', () => status('reconnecting'))
      client.on('error', () => status('failed'))
    } catch {
      mqttStatus.value = 'failed'
      return Message.error(t('comm.failed'))
    }
    showPending(meta2d)
    markDirty()
    Message.info(t('comm.mqttConnected'))
  }

  function disconnectMqtt() {
    activeClient = undefined
    meta2d.closeMqtt()
    delete meta2d.store.data.mqttOptions
    mqttForm.username = mqttForm.password = ''
    mqttStatus.value = 'disconnected'
    Message.info(t('comm.mqttDisconnected'))
  }

  function connectHttp() {
    const url = httpForm.url.trim()
    if (!url) {
      Message.warning(t('comm.httpUrlRequired'))
      return
    }

    let parsedHeaders: Record<string, unknown> | undefined
    let parsedBody: Record<string, unknown> | undefined
    try {
      parsedHeaders = parseJsonRecord(httpForm.headers)
    } catch {
      Message.error(t('comm.httpHeadersInvalid'))
      return
    }

    if (httpForm.method === 'POST') {
      try {
        parsedBody = parseJsonRecord(httpForm.body)
      } catch {
        Message.error(t('comm.httpBodyInvalid'))
        return
      }
    }

    const httpOption: HttpOptions = {
      http: url,
      method: httpForm.method,
      httpTimeInterval: Math.max(500, Number(httpForm.interval) || 3000),
      httpHeaders: parsedHeaders as HttpOptions['httpHeaders'],
      body: parsedBody as HttpOptions['body'],
    }

    meta2d.store.data.https = [httpOption]
    bindSocketHandler(meta2d)
    stopPolling()
    httpStatus.value = 'connecting'
    const { method, httpTimeInterval } = httpOption
    const controller = new AbortController()
    pollController = controller
    async function poll() {
      const timeout = new AbortController()
      const deadline = setTimeout(() => timeout.abort(), 15000)
      const cancel = () => timeout.abort()
      controller.signal.addEventListener('abort', cancel, { once: true })
      try {
        const headers = new Headers(parsedHeaders as Record<string, string> | undefined)
        if (method === 'POST' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
        const response = await fetch(url, { method, headers, body: method === 'POST' ? JSON.stringify(parsedBody) : undefined, signal: timeout.signal })
        if (!response.ok) throw new Error(String(response.status))
        const message = await response.text()
        if (controller.signal.aborted) return
        JSON.parse(message)
        meta2d.socketCallback(message, { type: 'http', url, method })
        httpStatus.value = 'connected'
      } catch {
        if (!controller.signal.aborted) httpStatus.value = 'failed'
      } finally {
        clearTimeout(deadline)
        controller.signal.removeEventListener('abort', cancel)
        if (!controller.signal.aborted) pollTimer = setTimeout(poll, httpTimeInterval)
      }
    }
    showPending(meta2d)
    void poll()
    markDirty()
    Message.info(t('comm.httpConnected'))
  }

  function disconnectHttp() {
    stopPolling()
    Message.info(t('comm.httpDisconnected'))
  }

  return {
    wsForm,
    mqttForm,
    httpForm,
    wsStatus,
    mqttStatus,
    httpStatus,
    forgetConnections() {
      stopEditorConnections(meta2d)
      for (const key of ['editorConnection', 'websocket', 'websocketProtocols', 'mqtt', 'mqttOptions', 'mqttTopics', 'http', 'https', 'httpHeaders']) Reflect.deleteProperty(meta2d.store.data, key)
      restoreConnectionForm(meta2d)
      markDirty()
    },
    connectWebsocket,
    disconnectWebsocket,
    connectMqtt,
    disconnectMqtt,
    connectHttp,
    disconnectHttp,
  }
}
