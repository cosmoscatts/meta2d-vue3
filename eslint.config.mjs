import cosmos from '@cosmoscatts/lint-config'

export default cosmos(
  {},
  { ignores: ['public/meta2d/canvas2svg.js', 'dist-viewer/**'] },
  {
    name: 'meta2d-vue3/globals',
    files: ['**/*.{ts,tsx,vue}'],
    languageOptions: {
      globals: {
        meta2d: 'readonly',
        C2S: 'readonly',
      },
    },
  },
)
