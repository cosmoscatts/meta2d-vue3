<script setup lang="ts">
import type { Ref } from 'vue'

import type { ExtendedMeta2dData, PayloadMapping } from '~/types'

defineOptions({ name: 'PropsCommunication' })

const { t } = useI18n()
const isViewMounted = inject('isViewMounted') as Ref<boolean>

const {
  wsForm,
  mqttForm,
  httpForm,
  wsStatus,
  mqttStatus,
  httpStatus,
  forgetConnections,
  connectWebsocket,
  disconnectWebsocket,
  connectMqtt,
  disconnectMqtt,
  connectHttp,
  disconnectHttp,
} = useCommunication()

const { markDirty } = useProjects()
const mapping = reactive<PayloadMapping>({ listPath: '', idPath: '', valuePath: '', timePath: '' })
const keys = Object.keys(mapping) as (keyof PayloadMapping)[]
const hints = { listPath: 'data.rows', idPath: 'id', valuePath: 'value', timePath: 'time' }

function updateMapping() {
  const data = meta2d.store.data as ExtendedMeta2dData
  keys.forEach((k) => {
    mapping[k] = mapping[k].trim()
  })
  data.payloadMapping = keys.some(k => mapping[k]) ? { ...mapping } : undefined
  markDirty()
}

function onOpened() {
  const saved = (meta2d.store.data as ExtendedMeta2dData).payloadMapping
  keys.forEach((k) => {
    mapping[k] = saved?.[k] || ''
  })
}

onMounted(async () => {
  await until(isViewMounted).toBe(true)
  onOpened()
  meta2d?.on('opened', onOpened)
})

onUnmounted(() => {
  meta2d?.off('opened', onOpened)
})
</script>

<template>
  <div flex="~ col" gap-3>
    <a-collapse :default-active-key="['ws']" :bordered="false">
      <a-collapse-item key="mapping" :header="t('data.mapping')">
        <p text-xs leading-relaxed>{{ t('data.hint') }}</p>
        <a-form :model="mapping" layout="vertical" size="small">
          <a-form-item v-for="key in keys" :key="key" :label="t(`data.${key}`)">
            <a-input
              v-model="mapping[key]"
              :placeholder="hints[key]"
              :max-length="100"
              allow-clear
              @change="updateMapping"
            />
          </a-form-item>
        </a-form>
      </a-collapse-item>
      <a-collapse-item key="ws" header="WebSocket">
        <template #extra>
          <a-tag :color="wsStatus === 'connected' ? 'green' : wsStatus === 'failed' ? 'red' : 'gray'" size="small">
            {{ t(`comm.${wsStatus}`) }}
          </a-tag>
        </template>

        <a-form :model="wsForm" layout="vertical" size="small">
          <a-form-item :label="t('comm.wsUrl')">
            <a-input v-model="wsForm.url" placeholder="ws://localhost:8080/ws" allow-clear />
          </a-form-item>

          <a-form-item :label="t('comm.wsProtocols')">
            <a-input v-model="wsForm.protocols" placeholder="protocol1,protocol2" allow-clear />
          </a-form-item>

          <div flex gap-2>
            <a-button type="primary" size="small" flex-1 @click="connectWebsocket">
              {{ t('comm.saveAndConnect') }}
            </a-button>
            <a-button status="danger" size="small" :disabled="wsStatus === 'disconnected'" @click="disconnectWebsocket">
              {{ t('comm.disconnect') }}
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>

      <a-collapse-item key="mqtt" header="MQTT">
        <template #extra>
          <a-tag :color="mqttStatus === 'connected' ? 'green' : mqttStatus === 'failed' ? 'red' : 'gray'" size="small">
            {{ t(`comm.${mqttStatus}`) }}
          </a-tag>
        </template>

        <a-form :model="mqttForm" layout="vertical" size="small">
          <a-form-item :label="t('comm.mqttBroker')">
            <a-input v-model="mqttForm.url" placeholder="ws://broker.emqx.io:8083/mqtt" allow-clear />
          </a-form-item>

          <a-form-item :label="t('comm.mqttTopics')">
            <a-input v-model="mqttForm.topics" placeholder="scada/device/#,scada/alert" allow-clear />
          </a-form-item>

          <a-form-item :label="t('comm.mqttClientId')">
            <a-input v-model="mqttForm.clientId" :placeholder="t('comm.mqttClientIdPlaceholder')" allow-clear />
          </a-form-item>

          <a-form-item :label="t('comm.mqttFixedClientId')">
            <a-switch v-model="mqttForm.customClientId" size="small" />
          </a-form-item>

          <a-form-item :label="t('comm.username')">
            <a-input v-model="mqttForm.username" :placeholder="t('comm.optional')" allow-clear />
          </a-form-item>

          <a-form-item :label="t('comm.password')">
            <a-input-password v-model="mqttForm.password" :placeholder="t('comm.optional')" allow-clear />
          </a-form-item>

          <div flex gap-2>
            <a-button type="primary" size="small" flex-1 @click="connectMqtt">
              {{ t('comm.saveAndConnect') }}
            </a-button>
            <a-button status="danger" size="small" :disabled="mqttStatus === 'disconnected'" @click="disconnectMqtt">
              {{ t('comm.disconnect') }}
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>

      <a-collapse-item key="http" header="HTTP">
        <template #extra>
          <a-tag :color="httpStatus === 'connected' ? 'green' : httpStatus === 'failed' ? 'red' : 'gray'" size="small">
            {{ httpStatus === 'connected' ? t('comm.polling') : httpStatus === 'failed' ? t('comm.pollError') : t(`comm.${httpStatus}`) }}
          </a-tag>
        </template>

        <a-form :model="httpForm" layout="vertical" size="small">
          <a-form-item :label="t('comm.httpUrl')">
            <a-input v-model="httpForm.url" placeholder="https://api.example.com/telemetry" allow-clear />
          </a-form-item>

          <a-form-item :label="t('comm.httpMethod')">
            <a-select v-model="httpForm.method">
              <a-option value="GET" label="GET" />
              <a-option value="POST" label="POST" />
            </a-select>
          </a-form-item>

          <a-form-item :label="t('comm.httpInterval')">
            <a-input-number v-model="httpForm.interval" :min="500" :step="500" />
          </a-form-item>

          <a-form-item :label="t('comm.httpHeaders')">
            <a-textarea v-model="httpForm.headers" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="{&quot;Authorization&quot;: &quot;Bearer ...&quot;}" />
          </a-form-item>

          <a-form-item v-if="httpForm.method === 'POST'" :label="t('comm.httpBody')">
            <a-textarea v-model="httpForm.body" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="{&quot;deviceIds&quot;: [&quot;1&quot;]}" />
          </a-form-item>

          <div flex gap-2>
            <a-button type="primary" size="small" flex-1 @click="connectHttp">
              {{ t('comm.saveAndStart') }}
            </a-button>
            <a-button status="danger" size="small" :disabled="httpStatus === 'disconnected'" @click="disconnectHttp">
              {{ t('comm.stop') }}
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>
    </a-collapse>
    <p text-xs leading-relaxed op75>{{ t('comm.private') }}</p>
    <a-button size="small" @click="useConfirm({ content: t('comm.forgetHint'), ok: forgetConnections })">{{ t('comm.forget') }}</a-button>

    <div text-xs op-60 leading-relaxed px-1>
      {{ t('comm.hint') }}
    </div>
  </div>
</template>
