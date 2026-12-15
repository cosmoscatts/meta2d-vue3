<script setup lang="ts">
import type { Ref } from 'vue'

defineOptions({ name: 'PropsCommunication' })

const { t } = useI18n()
const isViewMounted = inject('isViewMounted') as Ref<boolean>

const {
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
} = useMeta2dCommunication()

function onOpened() {
  syncFromStore()
}

onMounted(async () => {
  await until(isViewMounted).toBe(true)
  syncFromStore()
  meta2d?.on('opened', onOpened)
})

onUnmounted(() => {
  meta2d?.off('opened', onOpened)
})
</script>

<template>
  <div flex="~ col" gap-3>
    <a-collapse :default-active-key="['ws']" :bordered="false">
      <a-collapse-item key="ws" header="WebSocket">
        <template #extra>
          <a-tag :color="wsConnected ? 'green' : 'gray'" size="small">
            {{ wsConnected ? t('comm.connected') : t('comm.disconnected') }}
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
            <a-button status="danger" size="small" :disabled="!wsConnected" @click="disconnectWebsocket">
              {{ t('comm.disconnect') }}
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>

      <a-collapse-item key="mqtt" header="MQTT">
        <template #extra>
          <a-tag :color="mqttConnected ? 'green' : 'gray'" size="small">
            {{ mqttConnected ? t('comm.connected') : t('comm.disconnected') }}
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
            <a-button status="danger" size="small" :disabled="!mqttConnected" @click="disconnectMqtt">
              {{ t('comm.disconnect') }}
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>

      <a-collapse-item key="http" header="HTTP">
        <template #extra>
          <a-tag :color="httpConnected ? 'green' : 'gray'" size="small">
            {{ httpConnected ? t('comm.polling') : t('comm.stopped') }}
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
            <a-button status="danger" size="small" :disabled="!httpConnected" @click="disconnectHttp">
              {{ t('comm.stop') }}
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>
    </a-collapse>

    <div text-xs op-60 leading-relaxed px-1>
      {{ t('comm.hint') }}
    </div>
  </div>
</template>
