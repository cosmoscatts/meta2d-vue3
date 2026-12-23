import { Message } from '@arco-design/web-vue'

import { useI18n } from '~/composables/useI18n'

export function getFileBase64(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '')
    }
    reader.onerror = err => reject(err)
    reader.readAsDataURL(file)
  })
}

const IMAGE_LIMIT = 2 * 1024 * 1024
const decoded = new WeakMap<File, HTMLImageElement>()

export async function readImage(file: File) {
  const { t } = useI18n()
  const cached = decoded.get(file)
  if (cached) return cached
  if (!file.type.startsWith('image/')) {
    Message.error(t('msg.uploadImageOnly'))
    return
  }
  try {
    if (file.size > IMAGE_LIMIT) throw new Error('size')
    const image = new Image()
    image.src = await getFileBase64(file)
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 16000000) throw new Error('dimensions')
    decoded.set(file, image)
    return image
  } catch {
    Message.error(t('msg.imageLimit'))
  }
}

export async function checkImageBeforeUpload(file: File) {
  return Boolean(await readImage(file))
}

/**
 * 触发浏览器下载 Blob 文件，并安全释放 Object URL，避免内存泄漏
 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
