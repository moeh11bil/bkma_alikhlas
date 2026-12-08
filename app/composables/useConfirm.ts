interface ConfirmOptions {
  title?: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
}

interface ConfirmState extends Required<ConfirmOptions> {
  open: boolean
}

let resolver: ((value: boolean) => void) | null = null

export function useConfirm() {
  const state = useState<ConfirmState>('bkma-confirm', () => ({
    open: false,
    title: 'Konfirmasi tindakan',
    message: 'Apakah Anda yakin ingin melanjutkan?',
    confirmLabel: 'Lanjutkan',
    cancelLabel: 'Batal',
    tone: 'danger',
  }))

  function ask(options: ConfirmOptions = {}): Promise<boolean> {
    if (resolver) resolver(false)
    state.value = {
      open: true,
      title: options.title ?? 'Konfirmasi tindakan',
      message: options.message ?? 'Apakah Anda yakin ingin melanjutkan?',
      confirmLabel: options.confirmLabel ?? 'Lanjutkan',
      cancelLabel: options.cancelLabel ?? 'Batal',
      tone: options.tone ?? 'danger',
    }
    return new Promise<boolean>((resolve) => {
      resolver = resolve
    })
  }

  function resolve(value: boolean) {
    state.value.open = false
    if (resolver) resolver(value)
    resolver = null
  }

  return { state, ask, resolve }
}
