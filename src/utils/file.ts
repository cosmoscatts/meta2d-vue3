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

/**
 * 检查上传的是否为图片
 */
export function checkImageBeforeUpload(file: File): Promise<boolean | File> {
  const { t } = useI18n()
  if (!file.type.startsWith('image/')) {
    Message.error(t('msg.uploadImageOnly'))
    return Promise.resolve(false)
  }
  return Promise.resolve(true)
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
