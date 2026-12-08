import { canAccess, type Role, type User } from '~/utils/navigation'

export function useAuth() {
  const user = useSessionUser()
  const data = useData()

  async function login(email: string, password: string): Promise<User | null> {
    try {
      const res = await $fetch<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      user.value = res.user
      // refresh bootstrap after login
      try {
        const boot = await $fetch<any>('/api/bootstrap')
        if (boot?.data) data.value = { ...data.value, ...boot.data }
        useState<string | null>('bkma-load-error').value = null
      } catch {}
      return res.user
    } catch {
      return null
    }
  }

  async function logout() {
    try { await $fetch('/api/auth/logout', { method: 'POST' }) } catch {}
    user.value = null
    await navigateTo('/login')
  }

  async function updateUser(patch: Partial<User>) {
    if (!user.value) return
    try {
      const res = await $fetch<{ user: User }>('/api/profile', { method: 'PUT', body: patch })
      user.value = res.user
    } catch {
      // fallback local
      user.value = { ...user.value, ...patch }
    }
  }

  const role = computed(() => user.value?.role ?? null)
  const isLoggedIn = computed(() => !!user.value)

  function hasRole(roles: Role[]) {
    return canAccess(user.value?.role, roles)
  }

  return { user, role, isLoggedIn, login, logout, updateUser, hasRole }
}
