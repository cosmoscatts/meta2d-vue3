<script setup lang="ts">
const isViewMounted = inject('isViewMounted') as Ref<boolean>;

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
} = useMeta2dCommunication();

onMounted(async () => {
  await until(isViewMounted);
  syncFromStore();
  meta2d.on('opened', () => syncFromStore());
});
</script>

<template>
  <div flex="~ col" gap-3>
    <a-collapse :default-active-key="['ws']" :bordered="false">
      <a-collapse-item key="ws" header="WebSocket">
        <template #extra>
          <a-tag :color="wsConnected ? 'green' : 'gray'" size="small">
            {{ wsConnected ? '已连接' : '未连接' }}
          </a-tag>
        </template>

        <a-form :model="wsForm" layout="vertical" size="small">
          <a-form-item label="服务地址 (URL)">
            <a-input v-model="wsForm.url" placeholder="ws://localhost:8080/ws" allow-clear />
          </a-form-item>

          <a-form-item label="子协议 (可选，逗号分隔)">
            <a-input v-model="wsForm.protocols" placeholder="protocol1,protocol2" allow-clear />
          </a-form-item>

          <div flex gap-2>
            <a-button type="primary" size="small" flex-1 @click="connectWebsocket">
              保存并连接
            </a-button>
            <a-button status="danger" size="small" :disabled="!wsConnected" @click="disconnectWebsocket">
              断开
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>

      <a-collapse-item key="mqtt" header="MQTT">
        <template #extra>
          <a-tag :color="mqttConnected ? 'green' : 'gray'" size="small">
            {{ mqttConnected ? '已连接' : '未连接' }}
          </a-tag>
        </template>

        <a-form :model="mqttForm" layout="vertical" size="small">
          <a-form-item label="Broker 地址">
            <a-input v-model="mqttForm.url" placeholder="ws://broker.emqx.io:8083/mqtt" allow-clear />
          </a-form-item>

          <a-form-item label="订阅主题 (Topics，逗号分隔)">
            <a-input v-model="mqttForm.topics" placeholder="scada/device/#,scada/alert" allow-clear />
          </a-form-item>

          <a-form-item label="Client ID">
            <a-input v-model="mqttForm.clientId" placeholder="留空自动生成" allow-clear />
          </a-form-item>

          <a-form-item label="固定 Client ID">
            <a-switch v-model="mqttForm.customClientId" size="small" />
          </a-form-item>

          <a-form-item label="用户名">
            <a-input v-model="mqttForm.username" placeholder="可选" allow-clear />
          </a-form-item>

          <a-form-item label="密码">
            <a-input-password v-model="mqttForm.password" placeholder="可选" allow-clear />
          </a-form-item>

          <div flex gap-2>
            <a-button type="primary" size="small" flex-1 @click="connectMqtt">
              保存并连接
            </a-button>
            <a-button status="danger" size="small" :disabled="!mqttConnected" @click="disconnectMqtt">
              断开
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>

      <a-collapse-item key="http" header="HTTP 轮询">
        <template #extra>
          <a-tag :color="httpConnected ? 'green' : 'gray'" size="small">
            {{ httpConnected ? '轮询中' : '未启动' }}
          </a-tag>
        </template>

        <a-form :model="httpForm" layout="vertical" size="small">
          <a-form-item label="接口地址 (URL)">
            <a-input v-model="httpForm.url" placeholder="https://api.example.com/telemetry" allow-clear />
          </a-form-item>

          <a-form-item label="请求方式">
            <a-select v-model="httpForm.method">
              <a-option value="GET" label="GET" />
              <a-option value="POST" label="POST" />
            </a-select>
          </a-form-item>

          <a-form-item label="轮询间隔 (ms)">
            <a-input-number v-model="httpForm.interval" :min="500" :step="500" />
          </a-form-item>

          <a-form-item label="Headers (JSON)">
            <a-textarea v-model="httpForm.headers" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="{&quot;Authorization&quot;: &quot;Bearer ...&quot;}" />
          </a-form-item>

          <a-form-item v-if="httpForm.method === 'POST'" label="Body (JSON)">
            <a-textarea v-model="httpForm.body" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="{&quot;deviceIds&quot;: [&quot;1&quot;]}" />
          </a-form-item>

          <div flex gap-2>
            <a-button type="primary" size="small" flex-1 @click="connectHttp">
              保存并启动
            </a-button>
            <a-button status="danger" size="small" :disabled="!httpConnected" @click="disconnectHttp">
              停止
            </a-button>
          </div>
        </a-form>
      </a-collapse-item>
    </a-collapse>

    <div text-xs op-60 leading-relaxed px-1>
      支持测点消息 <code>{"id":"point-T","value":42.5}</code> 或 Meta2d 原生 <code>{"id":"penId","text":"..."}</code> / <code>{"dataId":"...","value":...}</code>（单条或数组）。配置会随图纸 JSON 一同保存。
    </div>
  </div>
</template>
