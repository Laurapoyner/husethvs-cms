
<script setup>
    import MediaThumbnail from '~/components/molecules/MediaThumbnail.vue'
    import AdminEmptyState from '~/components/molecules/AdminEmptyState.vue'

    const props = defineProps({
        images: {
            type: Array,
            default: () => []
        },
        selectedIds: {
            type: Array,
            default: () => []
        },
        selectable: {
            type: Boolean,
            default: true
        },
        disabled: {
            type: Boolean,
            default: false
        },
        variant: {
            type: String,
            default: 'default',
            validator: value => [
                'default',
                'library'
            ].includes(value)
        }
    })

    const emit = defineEmits(['select'])

    function isSelected(id) {
        return props.selectedIds.some(
            value => String(value) === String(id)
        )
    }
</script>

<template>
    <div v-if="images.length"
         class="media-grid"
         :class="`media-grid--${variant}`">

        <MediaThumbnail v-for="(image, index) in images"
                        :key="image.id ?? image._id ?? index"
                        :image="image"
                        :selected="isSelected(image.id ?? image._id)"
                        :selectable="selectable"
                        :disabled="disabled"
                        :variant="variant"
                        @select="emit('select', $event)" />

    </div>

    <AdminEmptyState v-else
                     title="Ingen billeder"
                     description="Prøv en anden søgning, eller upload et billede." />
</template>

<style scoped>
    .media-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(150px, 100%), 1fr));
        gap: 12px;
        min-width: 0;
    }

    .media-grid--library {
        grid-template-columns: repeat(auto-fill, minmax(min(160px, 100%), 1fr));
        gap: 12px;
    }

    @media (max-width: 600px) {
        .media-grid--default {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
        }
    }
</style>
