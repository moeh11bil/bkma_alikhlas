export interface Toast {
  id: number
  title: string
  message?: string
  tone: 'success' | 'error' | 'info'
}

let sequence = 0

export function useToast() {
  const toasts = useState<Toast[]>('bkma-toasts', () => [])

  function remove(id: number) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function push(
    title: string,
    message = '',
    tone: Toast['tone'] = 'success',
    duration = 3800
  ) {
    const toast: Toast = { id: ++sequence, title, message, tone }
    toasts.value = [...toasts.value, toast]
    if (import.meta.client) {
      window.setTimeout(() => remove(toast.id), duration)
    }
    return toast.id
  }

  return {
    toasts,
    push,
    remove,
    success: (title: string, message?: string) => push(title, message, 'success'),
    error: (title: string, message?: string) => push(title, message, 'error'),
    info: (title: string, message?: string) => push(title, message, 'info'),
  }
}
