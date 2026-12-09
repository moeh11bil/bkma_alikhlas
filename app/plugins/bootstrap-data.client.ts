export default defineNuxtPlugin(async () => {
  const data = useState('bkma-data')
  const session = useSessionUser()
  const impersonator = useImpersonator()
  const loadError = useState<string | null>('bkma-load-error', () => null)

  try {
    const res = await $fetch<any>('/api/bootstrap')
    if (res?.data) {
      data.value = { ...data.value, ...res.data }
    }
    if (res?.user) {
      session.value = res.user
    } else {
      session.value = null
    }
    impersonator.value = res?.impersonator ?? null
    loadError.value = null
  } catch (error: any) {
    const status = error?.statusCode ?? error?.response?.status
    // 401 wajar sebelum login; middleware akan mengarahkan ke halaman masuk.
    if (status === 401) return

    // Jangan sembunyikan kegagalan: seed lokal hanya placeholder, bukan data madrasah.
    loadError.value =
      'Gagal memuat data dari server. Data yang tampil saat ini adalah data contoh, bukan isi database.'
  }
})
