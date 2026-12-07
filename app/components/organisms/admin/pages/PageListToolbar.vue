<script setup>
import SearchField from '~/components/molecules/SearchField.vue'
import BaseSelect from '~/components/atoms/BaseSelect.vue'
const props = defineProps({
    search: { type: String, default: '' },
    status: { type: String, default: 'all' },
    disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:search', 'update:status'])
const options = [
    { value: 'all', label: 'Alle sider' },
    { value: 'published', label: 'Publicerede sider' },
    { value: 'draft', label: 'Ikke publicerede sider' },
    { value: 'missing-seo', label: 'Sider med SEO-mangler' }
]
</script>

<template>
    <div class="page-list-toolbar">
        <SearchField
            :model-value="search"
            label="Søg efter side eller URL"
            placeholder="Søg efter side eller URL…"
            :disabled="disabled"
            @update:model-value="emit('update:search', $event)"
        />
        <label class="page-list-toolbar__filter">
            <span class="sr-only">Filtrer sider</span>
            <BaseSelect
                :model-value="status"
                :options="options"
                :disabled="disabled"
                @update:model-value="emit('update:status', $event)"
            />
        </label>
    </div>
</template>

<style scoped>
.page-list-toolbar { display: grid; grid-template-columns: minmax(220px, 1fr) minmax(180px, 240px); gap: 10px; align-items: center; }
.page-list-toolbar__filter { min-width: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
@media (max-width: 620px) { .page-list-toolbar { grid-template-columns: minmax(0, 1fr); } }
</style>
