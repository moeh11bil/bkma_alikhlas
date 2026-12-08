<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{ height?: number }>(), { height: 200 })
const emit = defineEmits<{ (event: 'change', value: string | null): void }>()

const canvas = ref<HTMLCanvasElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const drawing = ref(false)
const dirty = ref(false)
const undoStack = ref<ImageData[]>([])

let lastPoint: { x: number; y: number } | null = null

function context() {
  return canvas.value?.getContext('2d') ?? null
}

function prepare() {
  const el = canvas.value
  const ctx = context()
  if (!el || !ctx) return
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2.6
  ctx.fillStyle = '#0f172a'
}

onMounted(prepare)

function pointerPosition(event: PointerEvent) {
  const el = canvas.value
  if (!el) return { x: 0, y: 0 }
  const rect = el.getBoundingClientRect()
  return {
    x: ((event.clientX - rect.left) / rect.width) * el.width,
    y: ((event.clientY - rect.top) / rect.height) * el.height,
  }
}

function snapshot() {
  const ctx = context()
  if (!ctx || !canvas.value) return
  undoStack.value = [
    ...undoStack.value.slice(-9),
    ctx.getImageData(0, 0, canvas.value.width, canvas.value.height),
  ]
}

function start(event: PointerEvent) {
  const el = canvas.value
  const ctx = context()
  if (!el || !ctx) return
  event.preventDefault()
  snapshot()
  drawing.value = true
  el.setPointerCapture(event.pointerId)
  lastPoint = pointerPosition(event)
  ctx.beginPath()
  ctx.moveTo(lastPoint.x, lastPoint.y)
  ctx.lineTo(lastPoint.x + 0.1, lastPoint.y + 0.1)
  ctx.stroke()
  dirty.value = true
}

function move(event: PointerEvent) {
  if (!drawing.value) return
  const ctx = context()
  if (!ctx || !lastPoint) return
  event.preventDefault()
  const point = pointerPosition(event)
  ctx.beginPath()
  ctx.moveTo(lastPoint.x, lastPoint.y)
  ctx.lineTo(point.x, point.y)
  ctx.stroke()
  lastPoint = point
}

function end() {
  if (!drawing.value) return
  drawing.value = false
  lastPoint = null
  emitChange()
}

function emitChange() {
  if (!canvas.value) return
  emit('change', dirty.value ? canvas.value.toDataURL('image/png') : null)
}

function clear() {
  const ctx = context()
  if (!ctx || !canvas.value) return
  snapshot()
  ctx.clearRect(0, 0, canvas.value.width, canvas.value.height)
  dirty.value = false
  emit('change', null)
}

function undo() {
  const ctx = context()
  if (!ctx || !canvas.value || !undoStack.value.length) return
  const image = undoStack.value.pop()
  if (!image) return
  ctx.putImageData(image, 0, 0)
  dirty.value = undoStack.value.length > 0
  emitChange()
}

function upload() {
  fileInput.value?.click()
}

function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    alert('Berkas harus berupa gambar (PNG atau JPG).')
    input.value = ''
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    alert('Ukuran gambar maksimal 2 MB.')
    input.value = ''
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    const image = new Image()
    image.onload = () => {
      const el = canvas.value
      const ctx = context()
      if (!el || !ctx) return
      snapshot()
      ctx.clearRect(0, 0, el.width, el.height)
      const scale = Math.min(el.width / image.width, el.height / image.height) * 0.88
      const width = image.width * scale
      const height = image.height * scale
      ctx.drawImage(image, (el.width - width) / 2, (el.height - height) / 2, width, height)
      dirty.value = true
      emitChange()
    }
    image.src = String(reader.result)
  }
  reader.readAsDataURL(file)
  input.value = ''
}

defineExpose({ clear })
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1.5">
        <span class="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
          <AppIcon name="pen-tool" class="h-3 w-3" /> Gambar langsung
        </span>
        <span class="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500">
          <AppIcon name="upload" class="h-3 w-3" /> atau unggah PNG
        </span>
      </div>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!undoStack.length"
          @click="undo"
        >
          <AppIcon name="undo-2" class="h-3.5 w-3.5" /> Urungkan
        </button>
        <button type="button" class="btn btn-ghost btn-sm" @click="clear">
          <AppIcon name="eraser" class="h-3.5 w-3.5" /> Bersihkan
        </button>
        <button type="button" class="btn btn-outline btn-sm" @click="upload">
          <AppIcon name="upload" class="h-3.5 w-3.5" /> Unggah
        </button>
        <input
          ref="fileInput"
          type="file"
          accept="image/png,image/jpeg"
          class="hidden"
          @change="handleUpload"
        />
      </div>
    </div>

    <div class="relative mt-2 overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-white">
      <canvas
        ref="canvas"
        width="900"
        height="260"
        class="block w-full cursor-crosshair touch-none"
        :style="{ height: `${height}px` }"
        aria-label="Area tanda tangan"
        role="img"
        @pointerdown="start"
        @pointermove="move"
        @pointerup="end"
        @pointercancel="end"
        @pointerleave="end"
      />
      <p
        v-if="!dirty"
        class="pointer-events-none absolute inset-0 grid place-items-center text-xs text-slate-300"
      >
        Tanda tangan di sini menggunakan mouse, trackpad, atau layar sentuh
      </p>
      <div class="pointer-events-none absolute inset-x-5 bottom-7 border-b border-dashed border-slate-200" />
    </div>
    <p class="form-hint">
      Tanda tangan akan disimpan sebagai PNG transparan dan otomatis disisipkan pada dokumen PDF.
    </p>
  </div>
</template>
