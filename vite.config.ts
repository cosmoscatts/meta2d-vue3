import Vue from '@vitejs/plugin-vue'
import path from 'node:path'
import Unocss from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  // 在内存渲染器中使用 Vue 客户端模板，测试组件挂载及卸载。
  test: { testTransformMode: { web: ['**/viewer.test.ts'] } },
  publicDir: mode === 'viewer' ? 'src/runtime/types' : 'public',
  build: mode === 'viewer'
    ? {
        lib: { entry: 'src/runtime/ScadaViewer.vue', formats: ['es'], fileName: () => 'viewer.js' },
        outDir: 'dist-viewer',
        rollupOptions: { external: ['vue'] },
      }
    : {},
  base: './',
  resolve: {
    alias: {
      '~/': `${path.resolve(__dirname, 'src')}/`,
    },
  },
  plugins: [
    Vue(),
    mode !== 'viewer' && AutoImport({
      imports: [
        'vue',
        '@vueuse/core',
      ],
      dts: 'src/auto-imports.d.ts',
      dirs: [
        'src/composables/**',
        'src/utils/**',
      ],
      vueTemplate: true,
    }),
    mode !== 'viewer' && Components({
      dts: 'src/components.d.ts',
    }),
    mode !== 'viewer' && Unocss(),
  ],
}))
