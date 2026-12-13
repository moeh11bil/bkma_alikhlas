import { canAccess, type Role, type User } from '~/utils/navigation'
import { seedData } from '~/utils/seed'

export function useAuth() {
  const user = useSessionUser()
  const impersonator = useImpersonator()
  const data = useData()

  async function refreshData() {
    try {
      const boot = await $fetch<any>('/api/bootstrap')
      if (boot?.data) data.value = { ...data.value, ...boot.data }
      useState<string | null>('bkma-load-error').value = null
    } catch {}
  }

  // Menjaga agar data bersama (termasuk TTD) langsung ikut berubah setelah
  // profil/TTD disimpan, tanpa menunggu muat ulang aplikasi.
  function syncUser(fresh: any) {
    if (!fresh?.id) return
    if (!data.value) data.value = seedData()
    const index = data.value.users.findIndex((item) => item.id === fresh.id)
    if (index >= 0) data.value.users[index] = { ...data.value.users[index], ...fresh }
    else data.value.users.push(fresh)
    // Nama kepala madrasah selalu mengikuti akun ber-role kepala.
    if (fresh.role === 'kepala') {
      if (!data.value.pengaturan) data.value.pengaturan = seedData().pengaturan
      data.value.pengaturan.kepala = fresh.nama
      data.value.pengaturan.nipKepala = fresh.nip || data.value.pengaturan.nipKepala
    }
  }

  async function login(email: string, password: string): Promise<User | null> {
    try {
      const res = await $fetch<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      user.value = res.user
      impersonator.value = null
      // refresh bootstrap after login
      await refreshData()
      return res.user
    } catch {
      return null
    }
  }

  async function logout() {
    try { await $fetch('/api/auth/logout', { method: 'POST' }) } catch {}
    user.value = null
    impersonator.value = null
    await navigateTo('/login')
  }

  async function updateUser(patch: Partial<User>) {
    if (!user.value) return
    // Jangan menelan error: pemanggil harus tahu kalau server menolak perubahan,
    // supaya tidak menampilkan pesan "berhasil" palsu.
    const res = await $fetch<{ user: User }>('/api/profile', { method: 'PUT', body: patch })
    user.value = res.user
    syncUser(res.user)
  }

  async function impersonate(targetId: number): Promise<User | null> {
    try {
      const res = await $fetch<{ user: User; impersonator: User }>('/api/admin/impersonate', {
        method: 'POST',
        body: { id: targetId },
      })
      user.value = res.user
      impersonator.value = res.impersonator
      await refreshData()
      await navigateTo('/')
      return res.user
    } catch {
      return null
    }
  }

  async function stopImpersonate(): Promise<User | null> {
    try {
      const res = await $fetch<{ user: User }>('/api/auth/stop-impersonate', { method: 'POST' })
      user.value = res.user
      impersonator.value = null
      await refreshData()
      await navigateTo('/admin/akun')
      return res.user
    } catch {
      return null
    }
  }

  const role = computed(() => user.value?.role ?? null)
  const isLoggedIn = computed(() => !!user.value)
  const isImpersonating = computed(() => !!impersonator.value)

  function hasRole(roles: Role[]) {
    return canAccess(user.value?.role, roles)
  }

  return {
    user,
    impersonator,
    role,
    isLoggedIn,
    isImpersonating,
    login,
    logout,
    updateUser,
    impersonate,
    stopImpersonate,
    refreshData,
    syncUser,
    hasRole,
  }
}
