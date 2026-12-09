export default defineNuxtRouteMiddleware(async (to) => {
  const { user } = useAuth()
  const impersonator = useImpersonator()

  if (!user.value) {
    try {
      const res = await $fetch<any>('/api/auth/me')
      if (res?.user) user.value = res.user
      impersonator.value = res?.impersonator ?? null
    } catch {
      // ignore
    }
  }

  if (to.path === '/login') {
    if (user.value) return navigateTo('/')
    return
  }

  if (!user.value) {
    return navigateTo({
      path: '/login',
      query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
    })
  }

  const roles = to.meta.roles as string[] | undefined
  if (roles?.length && !roles.includes(user.value.role)) {
    return navigateTo('/403')
  }
})
