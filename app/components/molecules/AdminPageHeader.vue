<script setup>
const props = defineProps({
    title: { type: String, required: true },
    description: { type: String, default: '' },
    backTo: { type: String, default: '' },
    backLabel: { type: String, default: 'Tilbage' }
})
</script>

<template>
    <header class="admin-page-header">
        <div class="admin-page-header__copy">
            <h1>{{ title }}</h1>
            <p v-if="description">{{ description }}</p>
        </div>
        <div v-if="backTo || $slots.actions" class="admin-page-header__actions">
            <slot name="actions" />
            <NuxtLink v-if="backTo" :to="backTo" class="admin-page-header__back">{{ backLabel }}</NuxtLink>
        </div>
    </header>
</template>

<style scoped>
.admin-page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 24px;
}
.admin-page-header__copy { min-width: 0; }
.admin-page-header h1 {
    margin: 0 0 8px;
    font-size: clamp(29px, 3.4vw, 44px);
    line-height: 1.12;
    font-weight: 850;
    letter-spacing: -.04em;
}
.admin-page-header p { margin: 0; font-size: 14px; color: var(--huset-muted, #72706a); line-height: 1.5; }
.admin-page-header__actions { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
.admin-page-header__back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 10px 15px;
    border: 1px solid var(--huset-border, #dedbd3);
    border-radius: 12px;
    color: var(--huset-text, #191919);
    background: #fff;
    font-size: 13px;
    font-weight: 750;
    text-decoration: none;
}
.admin-page-header__back:hover { background: var(--huset-bg, #f6f4ef); }
@media (max-width: 600px) { .admin-page-header { margin-bottom: 16px; } .admin-page-header h1 { font-size: 30px; } }
</style>
