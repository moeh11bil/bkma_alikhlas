<script setup lang="ts">
import { ref } from 'vue'
import { roleLabels } from '~/utils/navigation'

definePageMeta({ layout: 'auth' })

const { login } = useAuth()
const toast = useToast()
const route = useRoute()

useHead({ title: 'Masuk - BKMA Al-Ikhlas' })

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const submitting = ref(false)

const features = [
  { icon: 'book-open-check', title: 'Buku Kerja 1-4 terpadu', text: 'Perencanaan, administrasi, penilaian, dan refleksi dalam satu tempat.' },
  { icon: 'signature', title: 'Tanda tangan otomatis', text: 'TTD guru, wali kelas, dan kepala madrasah tersisip rapi di setiap PDF.' },
  { icon: 'printer', title: 'Cetak sekali klik', text: 'Format baku MA Al-Ikhlas, siap dicetak atau diarsipkan.' },
]

async function submit() {
  error.value = ''
  submitting.value = true
  const result = await login(email.value, password.value)
  if (!result) {
    error.value = 'Email atau kata sandi salah.'
    submitting.value = false
    return
  }
  toast.success('Berhasil masuk', `Masuk sebagai ${roleLabels[result.role as keyof typeof roleLabels] || 'pengguna'}.`)
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
  await navigateTo(redirect)
}
</script>

<template>
  <div class="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
    <!-- Brand panel -->
    <section
      class="relative hidden overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-700 p-10 text-white lg:flex lg:flex-col lg:justify-between"
    >
      <div class="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
        <div class="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-400/30 blur-3xl" />
        <div class="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-cyan-300/20 blur-3xl" />
        <svg class="absolute inset-0 h-full w-full opacity-[0.07]" width="100%" height="100%">
          <defs>
            <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M48 0H0v48" fill="none" stroke="white" stroke-width="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div class="relative flex items-center gap-3">
        <div class="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
          <img :src="'/api/logo'" alt="" class="h-8 w-8 object-contain" width="32" height="32" />
        </div>
        <div>
          <p class="text-sm font-bold tracking-tight">BKMA Al-Ikhlas</p>
          <p class="text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-100">
            Buku Kerja Madrasah
          </p>
        </div>
      </div>

      <div class="relative max-w-lg">
        <p class="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-100 ring-1 ring-white/15">
          <AppIcon name="sparkles" class="h-3.5 w-3.5" />
          Versi 2.1 · Multi-Guru
        </p>
        <h1 class="break-words text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          Satu tempat untuk seluruh administrasi mengajar Anda.
        </h1>
        <p class="mt-4 text-sm leading-relaxed text-emerald-100">
          Lengkapi Buku Kerja 1–4, pantau kelengkapan, dan hasilkan laporan PDF
          bertanda tangan sesuai format MA Al-Ikhlas.
        </p>

        <ul class="mt-8 space-y-4">
          <li v-for="feature in features" :key="feature.title" class="flex gap-3">
            <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
              <AppIcon :name="feature.icon" class="h-4 w-4 text-emerald-100" />
            </div>
            <div>
              <p class="text-sm font-semibold">{{ feature.title }}</p>
              <p class="mt-0.5 text-xs leading-relaxed text-emerald-100">{{ feature.text }}</p>
            </div>
          </li>
        </ul>
      </div>

      <div class="relative flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-emerald-100">
        <span>© 2026 MA Al-Ikhlas</span>
        <span class="flex items-center gap-1.5">
          <AppIcon name="shield-check" class="h-3.5 w-3.5" /> Data dipisahkan per akun guru
        </span>
      </div>
    </section>

    <!-- Form panel -->
    <section class="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
      <div class="mx-auto w-full max-w-md">
        <div class="mb-8 flex items-center gap-3 lg:hidden">
          <div class="grid h-11 w-11 place-items-center rounded-xl bg-emerald-700">
            <img :src="'/api/logo'" alt="" class="h-7 w-7 object-contain" width="28" height="28" />
          </div>
          <div>
            <p class="text-sm font-bold text-slate-900">BKMA Al-Ikhlas</p>
            <p class="text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-700">
              Buku Kerja Madrasah
            </p>
          </div>
        </div>

        <div>
          <h2 class="break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Masuk ke akun Anda</h2>
          <p class="mt-1.5 text-sm text-slate-500">
            Gunakan email madrasah dan kata sandi yang diberikan admin.
          </p>
        </div>

        <form class="mt-7 space-y-4" novalidate @submit.prevent="submit">
          <div>
            <label for="email" class="form-label">Email madrasah <span class="text-rose-700">*</span></label>
            <div class="relative">
              <span class="pointer-events-none absolute inset-y-0 left-0 grid w-10 place-items-center text-slate-600">
                <AppIcon name="mail" class="h-4 w-4" />
              </span>
              <input
                id="email"
                v-model="email"
                name="email"
                type="email"
                class="form-input pl-10"
                placeholder="nama@alikhlas.sch.id"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                required
              />
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between">
              <label for="password" class="form-label">Kata sandi <span class="text-rose-700">*</span></label>
              <button
                type="button"
                class="mb-1 text-[11px] font-medium text-emerald-700 hover:underline"
                @click="toast.info('Lupa kata sandi', 'Hubungi Admin/TU madrasah untuk reset akun.')"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div class="relative">
              <span class="pointer-events-none absolute inset-y-0 left-0 grid w-10 place-items-center text-slate-600">
                <AppIcon name="lock" class="h-4 w-4" />
              </span>
              <input
                id="password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                class="form-input px-10"
                placeholder="Masukkan kata sandi"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                class="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-600 hover:text-slate-900"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              >
                <AppIcon :name="showPassword ? 'eye-off' : 'eye'" class="h-4 w-4" />
              </button>
            </div>
          </div>

          <p class="text-[11px] leading-relaxed text-slate-500">
            Gunakan akun yang terdaftar. Untuk reset kata sandi, hubungi admin madrasah.
          </p>

          <p v-if="error" class="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700" role="alert">
            <AppIcon name="triangle-alert" class="mt-0.5 h-4 w-4 shrink-0" />
            {{ error }}
          </p>

          <button type="submit" class="btn btn-primary w-full py-2.5" :disabled="submitting">
            <span v-if="submitting" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            <span>{{ submitting ? 'Memeriksa akun…' : 'Masuk' }}</span>
            <AppIcon v-if="!submitting" name="arrow-right" class="h-4 w-4" />
          </button>
        </form>

        <p class="mt-6 text-center text-[11px] leading-relaxed text-slate-600">
          Akses dashboard hanya tersedia setelah masuk.
        </p>
      </div>
    </section>
  </div>
</template>
