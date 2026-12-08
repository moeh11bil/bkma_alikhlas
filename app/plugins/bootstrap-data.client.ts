export default defineNuxtPlugin(async () => {
  const data = useState('bkma-data')
  const session = useSessionUser()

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
  } catch {
    // Keep local seed fallback when API/DB is unavailable.
  }
})
