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

export function useConfirm() {
  const nuxtApp = useNuxtApp() as any
  const state = useState<ConfirmState>('bkma-confirm', () => ({
    open: false,
    title: 'Konfirmasi tindakan',
    message: 'Apakah Anda yakin ingin melanjutkan?',
    confirmLabel: 'Lanjutkan',
    cancelLabel: 'Batal',
    tone: 'danger',
  }))

  // Resolver disimpan di instance Nuxt app, bukan variabel modul, supaya tetap
  // sama walau composable ini di-bundling ke chunk yang berbeda.
  function ask(options: ConfirmOptions = {}): Promise<boolean> {
    if (nuxtApp._confirmResolver) nuxtApp._confirmResolver(false)
    state.value = {
      open: true,
      title: options.title ?? 'Konfirmasi tindakan',
      message: options.message ?? 'Apakah Anda yakin ingin melanjutkan?',
      confirmLabel: options.confirmLabel ?? 'Lanjutkan',
      cancelLabel: options.cancelLabel ?? 'Batal',
      tone: options.tone ?? 'danger',
    }
    return new Promise<boolean>((resolve) => {
      nuxtApp._confirmResolver = resolve
    })
  }

  function resolve(value: boolean) {
    state.value.open = false
    const current = nuxtApp._confirmResolver
    nuxtApp._confirmResolver = null
    if (current) current(value)
  }

  return { state, ask, resolve }
}
