<script setup>
const props = defineProps({
    title: { type: String, default: 'Ingen resultater' },
    description: { type: String, default: '' }
})
</script>

<template>
    <div class="admin-empty-state">
        <div class="admin-empty-state__icon" aria-hidden="true"><slot name="icon">◇</slot></div>
        <h3>{{ title }}</h3>
        <p v-if="description">{{ description }}</p>
        <div v-if="$slots.actions" class="admin-empty-state__actions"><slot name="actions" /></div>
    </div>
</template>

<style scoped>
.admin-empty-state { display: flex; align-items: center; flex-direction: column; padding: 30px 18px; text-align: center; }
.admin-empty-state__icon { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 16px; background: var(--huset-bg, #f6f4ef); color: var(--huset-muted, #72706a); font-size: 26px; }
.admin-empty-state h3 { margin: 13px 0 6px; font-size: 17px; }
.admin-empty-state p { margin: 0; max-width: 410px; font-size: 13px; color: var(--huset-muted, #72706a); }
.admin-empty-state__actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 17px; }
</style>
