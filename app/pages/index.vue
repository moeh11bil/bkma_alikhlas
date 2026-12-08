<script setup lang="ts">
const { role } = useAuth()
</script>

<template>
  <div>
    <DashboardGuru v-if="role === 'guru'" />
    <DashboardWali v-else-if="role === 'wali_kelas'" />
    <DashboardKepala v-else-if="role === 'kepala'" />
    <DashboardAdmin v-else-if="role === 'admin'" />
  </div>
</template>
