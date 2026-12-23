/**
 * 全局 meta2d 对象保存的是最后一次创建的 meta2d 对象
 *
 * 如果次画布在主画布后面实例化（比如主画布页面弹窗一个次画布），则我们需要转换一下
 *
 * https://doc.le5le.com/document/119752831
 */

import type { Options } from '@meta2d/core'
import { Meta2d } from '@meta2d/core'

export function getExtraMeta2d(id: string | HTMLElement, options?: Options) {
  const globalObj = globalThis as typeof globalThis & { meta2d?: Meta2d }
  const mainMeta2d = globalObj.meta2d
  try {
    return new Meta2d(id, options)
  } finally {
    globalObj.meta2d = mainMeta2d
  }
}
