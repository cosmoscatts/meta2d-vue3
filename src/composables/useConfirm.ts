interface ConfirmProps {
  title?: string
  content?: string
  ok?: () => void
  okText?: string
  cancelText?: string
}

/**
 * 通用确认框
 */
export function useConfirm(opts?: ConfirmProps) {
  const { isZh } = useI18n()
  return Modal.confirm({
    title: opts?.title,
    content: opts?.content || '',
    okText: opts?.okText || (isZh.value ? '确定' : 'Confirm'),
    cancelText: opts?.cancelText || (isZh.value ? '取消' : 'Cancel'),
    onOk: opts?.ok,
  })
}
