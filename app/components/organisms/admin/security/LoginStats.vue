<script setup>
import AdminStatCard from '~/components/molecules/AdminStatCard.vue'
const props = defineProps({
    successful: { type: [Number, String], default: 0 },
    failed: { type: [Number, String], default: 0 },
    loading: { type: Boolean, default: false },
    hasError: { type: Boolean, default: false }
})
</script>

<template>
    <div class="login-stats">
        <AdminStatCard
            label="Godkendte login · 7 dage"
            :value="loading || hasError ? '—' : successful"
            variant="success"
        >
            <template #icon>✓</template>
        </AdminStatCard>
        <AdminStatCard
            label="Mislykkede forsøg · 7 dage"
            :value="loading || hasError ? '—' : failed"
            variant="warning"
        >
            <template #icon>!</template>
        </AdminStatCard>
    </div>
</template>

<style scoped>
.login-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
@media (max-width: 600px) { .login-stats { gap: 9px; } }
</style>
