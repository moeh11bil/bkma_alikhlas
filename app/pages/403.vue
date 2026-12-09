<script setup lang="ts">
const { user } = useAuth()
</script>

<template>
  <div class="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
    <div class="grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-rose-700">
      <AppIcon name="shield" class="h-7 w-7" />
    </div>
    <p class="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-rose-700">Akses ditolak</p>
    <h1 class="mt-1 break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Halaman ini bukan untuk peran Anda</h1>
    <p class="mt-2 text-sm leading-relaxed text-slate-500">
      Akun <strong>{{ user?.nama }}</strong> tidak memiliki izin membuka halaman tersebut.
      Silakan kembali ke dashboard atau gunakan akun dengan peran yang sesuai.
    </p>
    <div class="mt-5 flex gap-2">
      <NuxtLink to="/" class="btn btn-primary">
        <AppIcon name="layout-dashboard" class="h-4 w-4" /> Kembali ke Dashboard
      </NuxtLink>
      <NuxtLink to="/profil" class="btn btn-outline">
        <AppIcon name="user" class="h-4 w-4" /> Profil Saya
      </NuxtLink>
    </div>
  </div>
</template>
