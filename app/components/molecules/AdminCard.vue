<script setup>
const props = defineProps({
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    compact: { type: Boolean, default: false },
    id: { type: String, default: undefined }
})
</script>

<template>
    <section :id="id" class="admin-card" :class="{ 'admin-card--compact': compact }">
        <header v-if="title || description || $slots.actions || $slots.header" class="admin-card__header">
            <slot name="header">
                <div class="admin-card__heading">
                    <h2 v-if="title">{{ title }}</h2>
                    <p v-if="description">{{ description }}</p>
                </div>
            </slot>
            <div v-if="$slots.actions" class="admin-card__actions"><slot name="actions" /></div>
        </header>
        <div class="admin-card__body"><slot /></div>
        <footer v-if="$slots.footer" class="admin-card__footer"><slot name="footer" /></footer>
    </section>
</template>

<style scoped>
.admin-card {
    min-width: 0;
    background: var(--huset-surface, #fff);
    border: 1px solid var(--huset-border, #dedbd3);
    border-radius: var(--huset-radius-card, 20px);
    box-shadow: var(--huset-shadow, 0 3px 12px #1919190b);
    scroll-margin-top: 100px;
}
.admin-card__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 14px;
    padding: 22px 22px 0;
}
.admin-card__heading { min-width: 0; }
.admin-card__heading h2 { margin: 0 0 6px; font-size: 21px; line-height: 1.25; }
.admin-card__heading p { margin: 0; color: var(--huset-muted, #72706a); font-size: 13px; }
.admin-card__actions { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
.admin-card__body { padding: 22px; min-width: 0; }
.admin-card__header + .admin-card__body { padding-top: 18px; }
.admin-card__footer { padding: 15px 22px; border-top: 1px solid var(--huset-border, #dedbd3); }
.admin-card--compact .admin-card__header { padding: 16px 16px 0; }
.admin-card--compact .admin-card__body { padding: 16px; }
.admin-card--compact .admin-card__header + .admin-card__body { padding-top: 12px; }
.admin-card--compact .admin-card__footer { padding: 12px 16px; }
@media (max-width: 600px) {
    .admin-card__header { padding: 16px 16px 0; }
    .admin-card__body { padding: 16px; }
    .admin-card__header + .admin-card__body { padding-top: 12px; }
    .admin-card__footer { padding: 12px 16px; }
}
</style>
