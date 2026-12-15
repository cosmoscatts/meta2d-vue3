import type { HttpOptions, Meta2d } from '@meta2d/core'
import dayjs from 'dayjs'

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
  return JSON.parse(trimmed) as Record<string, unknown>
}

/**
 * 统一遥测消息分发器：
 * - 命中自定义测点（`${id}__value` / `${id}__time`）时自动调用 `setPointData` 更新数值、时间与越限告警
 * - 透传原始 value 给 setPointData 进行严格数值校验（防止 "offline" 等异常值被误判为正常）
 * - 其余标准 Meta2d 消息（`{ id, text, ... }` 或 `{ dataId, value }`）返回供核心库默认逻辑处理
 */
export function dispatchTelemetryPayload(
  message: string | Record<string, unknown> | Record<string, unknown>[],
  instance: Meta2d = meta2d,
) {
  let parsed: unknown
  try {
    parsed = typeof message === 'string' ? JSON.parse(message) : message
  } catch {
    return true
  }

  if (!parsed) {
    return false
  }

  const items = Array.isArray(parsed) ? parsed : [parsed]
  const passthrough: unknown[] = []
  const now = dayjs().format('YY-MM-DD HH:mm:ss')

  runAsTelemetry(() => {
    for (const item of items) {
      if (item && typeof item === 'object' && 'id' in item && item.id && 'value' in item && item.value !== undefined) {
        const record = item as Record<string, unknown>
        const handled = setPointData(
          {
            id: String(record.id),
            value: record.value,
            time: record.time ? String(record.time) : now,
          },
          instance,
        )
        if (!handled) {
          passthrough.push(item)
        }
      } else {
        passthrough.push(item)
      }
    }
  })

  if (!passthrough.length) {
    return false
  }

  return passthrough.length === 1 ? passthrough[0] : passthrough
}

/**
 * 为 Meta2d 实例绑定统一通信回调
 */
export function bindSocketHandler(instance: Meta2d = meta2d) {
  if (!instance) {
    return
  }

  instance.socketFn = (message: string) => dispatchTelemetryPayload(message, instance) as string | boolean
}

const wsConnected = ref(false)
const mqttConnected = ref(false)
const httpConnected = ref(false)

export function useMeta2dCommunication() {
  const { t } = useI18n()
  const { markDirty } = useProjects()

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

  function syncFromStore(instance: Meta2d = meta2d) {
    if (!instance?.store?.data) {
      return
    }

    const data = instance.store.data

    wsForm.url = data.websocket || ''
    wsForm.protocols = Array.isArray(data.websocketProtocols)
      ? data.websocketProtocols.join(',')
      : (data.websocketProtocols || '')

    mqttForm.url = data.mqtt || ''
    mqttForm.topics = data.mqttTopics || ''
    mqttForm.clientId = data.mqttOptions?.clientId || ''
    mqttForm.username = data.mqttOptions?.username || ''
    mqttForm.password = data.mqttOptions?.password || ''
    mqttForm.customClientId = Boolean(data.mqttOptions?.customClientId)

    const firstHttp = data.https?.[0]
    if (firstHttp) {
      httpForm.url = firstHttp.http || ''
      httpForm.method = (firstHttp.method?.toUpperCase() === 'POST' ? 'POST' : 'GET')
      httpForm.interval = firstHttp.httpTimeInterval ?? 3000
      httpForm.headers = firstHttp.httpHeaders ? JSON.stringify(firstHttp.httpHeaders, null, 2) : ''
      httpForm.body = firstHttp.body
        ? (typeof firstHttp.body === 'string' ? firstHttp.body : JSON.stringify(firstHttp.body, null, 2))
        : ''
    } else {
      httpForm.url = data.http || ''
      httpForm.method = 'GET'
      httpForm.interval = data.httpTimeInterval ?? 3000
      httpForm.headers = data.httpHeaders ? JSON.stringify(data.httpHeaders, null, 2) : ''
      httpForm.body = ''
    }

    wsConnected.value = Boolean(instance.websocket)
    mqttConnected.value = Boolean(instance.mqttClient)
    httpConnected.value = Boolean(instance.httpTimer || instance.httpTimerList?.some(Boolean))
  }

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
    meta2d.connectWebsocket(url)
    wsConnected.value = true
    markDirty()
    Message.success(t('comm.wsConnected'))
  }

  function disconnectWebsocket() {
    meta2d.closeWebsocket()
    meta2d.store.data.websocket = ''
    meta2d.store.data.websocketProtocols = undefined
    wsConnected.value = false
    markDirty()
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
    mqttConnected.value = true
    markDirty()
    Message.success(t('comm.mqttConnected'))
  }

  function disconnectMqtt() {
    meta2d.closeMqtt()
    meta2d.store.data.mqtt = ''
    meta2d.store.data.mqttTopics = ''
    mqttConnected.value = false
    markDirty()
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
    meta2d.connectHttp()
    httpConnected.value = true
    markDirty()
    Message.success(t('comm.httpConnected'))
  }

  function disconnectHttp() {
    meta2d.closeHttp()
    meta2d.store.data.https = undefined
    meta2d.store.data.http = undefined
    httpConnected.value = false
    markDirty()
    Message.info(t('comm.httpDisconnected'))
  }

  return {
    wsForm,
    mqttForm,
    httpForm,
    wsConnected,
    mqttConnected,
    httpConnected,
    syncFromStore,
    connectWebsocket,
    disconnectWebsocket,
    connectMqtt,
    disconnectMqtt,
    connectHttp,
    disconnectHttp,
  }
}
