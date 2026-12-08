<script setup lang="ts">
export interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  mobileLabel?: string
  width?: string
  cellClass?: string
}

withDefaults(
  defineProps<{
    columns: TableColumn[]
    rows: Record<string, unknown>[]
    rowKey?: string
    caption?: string
    emptyTitle?: string
    emptyDescription?: string
  }>(),
  {
    rowKey: 'id',
    caption: 'Tabel data',
    emptyTitle: 'Belum ada data',
    emptyDescription: 'Tambahkan data baru untuk mulai mengisi tabel ini.',
  }
)
</script>

<template>
  <EmptyState
    v-if="!rows.length"
    :title="emptyTitle"
    :description="emptyDescription"
  >
    <template v-if="$slots.empty" #action>
      <slot name="empty" />
    </template>
  </EmptyState>

  <div
    v-else
    class="table-wrap last:rounded-b-2xl"
    tabindex="0"
    role="region"
    :aria-label="caption"
  >
    <table class="data-table">
      <caption class="visually-hidden">
        {{ caption }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            :style="column.width ? { width: column.width } : undefined"
            :class="{
              'text-right': column.align === 'right',
              'text-center': column.align === 'center',
            }"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in rows" :key="String(row[rowKey] ?? index)">
          <td
            v-for="(column, columnIndex) in columns"
            :key="column.key"
            :data-label="columnIndex === 0 ? '' : column.mobileLabel ?? column.label"
            :class="[
              column.cellClass,
              {
                'num': column.align === 'right',
                'text-center': column.align === 'center',
                'cell-actions': column.key === 'actions',
              },
            ]"
          >
            <slot
              :name="`cell-${column.key}`"
              :row="row"
              :value="row[column.key]"
              :index="index"
            >
              {{ row[column.key] ?? '-' }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
