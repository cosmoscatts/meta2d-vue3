import cosmos from '@cosmoscatts/lint-config'

export default cosmos(
  {},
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
