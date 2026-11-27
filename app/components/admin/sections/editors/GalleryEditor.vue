
<script setup>
import AdminMultiImagePicker from '~/components/admin/media/MultiImagePicker.vue'

    import { computed } from 'vue'
    import draggable from 'vuedraggable'

    const props = defineProps({
        section: {
            type: Object,
            required: true
        }
    })

    const maxImages = 30

    const images = computed(() =>
        Array.isArray(props.section.images)
            ? props.section.images
            : []
    )

    const remainingImages = computed(() =>
        Math.max(0, maxImages - images.value.length)
    )

    const layoutOptions = [
        { value: 'grid', label: 'Billedgitter' },
        {
            value: 'masonry',
            label: 'Forskellige billedhøjder'
        }
    ]

    const columnOptions = [
        { value: 2, label: '2 kolonner' },
        { value: 3, label: '3 kolonner' },
        { value: 4, label: '4 kolonner' }
    ]

    // Tilføjer flere billeder i én handling
    function addImages(newImages) {
        if (!Array.isArray(props.section.images)) {
            props.section.images = []
        }

        const available = Math.max(
            0,
            maxImages - props.section.images.length
        )

        props.section.images.push(
            ...newImages.slice(0, available)
        )
    }

    // Fjerner kun billedet fra dette modul
    function removeImage(id) {
        props.section.images = images.value.filter(
            image => image.id !== id
        )
    }

    // Alternativ til drag-and-drop
    function moveImage(index, direction) {
        const target = index + direction

        if (target < 0 || target >= images.value.length) {
            return
        }

        const image = props.section.images[index]

        props.section.images.splice(index, 1)
        props.section.images.splice(target, 0, image)
    }
</script>

<template>
    <div class="gallery-editor">
        <div class="gallery-settings">
            <label class="field">
                Galleri-layout

                <select v-model="section.galleryLayout"
                        class="field-select">
                    <option v-for="option in layoutOptions"
                            :key="option.value"
                            :value="option.value">
                        {{ option.label }}
                    </option>
                </select>
            </label>

            <label class="field">
                Antal kolonner på computer

                <select v-model.number="section.galleryColumns"
                        class="field-select">
                    <option v-for="option in columnOptions"
                            :key="option.value"
                            :value="option.value">
                        {{ option.label }}
                    </option>
                </select>
            </label>
        </div>

        <div class="gallery-heading">
            <strong>Billeder i galleriet</strong>
            <span>{{ images.length }} / {{ maxImages }}</span>
        </div>

        <p v-if="images.length === 0" class="empty-message">
            Galleriet er tomt. Tilføj billeder nedenfor.
        </p>

        <draggable v-if="images.length > 0"
                   v-model="section.images"
                   item-key="id"
                   handle=".drag-handle"
                   class="gallery-list"
                   ghost-class="gallery-ghost">
            <template #item="{ element, index }">
                <div class="gallery-item">
                    <button type="button"
                            class="drag-handle"
                            :aria-label="
                            `Træk billede ${index + 1}`
                        "
                            title="Træk for at ændre rækkefølge">
                        <svg viewBox="0 0 24 24"
                             aria-hidden="true"
                             fill="currentColor">
                            <circle cx="8" cy="5" r="1.5" />
                            <circle cx="16" cy="5" r="1.5" />
                            <circle cx="8" cy="12" r="1.5" />
                            <circle cx="16" cy="12" r="1.5" />
                            <circle cx="8" cy="19" r="1.5" />
                            <circle cx="16" cy="19" r="1.5" />
                        </svg>
                    </button>

                    <img :src="element.url"
                         :alt="element.alt || ''"
                         class="gallery-thumbnail" />

                    <div class="gallery-item-content">
                        <span class="image-number">
                            Billede {{ index + 1 }}
                        </span>

                        <input v-model="element.alt"
                               type="text"
                               class="alt-input"
                               :aria-label="
                                `Alternativ tekst til billede ${index + 1}`
                            "
                               placeholder="Beskriv billedet"
                               maxlength="200" />

                        <div class="image-move-actions">
                            <AtomsBaseIconButton icon="up"
                                                 :disabled="index === 0"
                                                 :label="
                                    `Flyt billede ${index + 1} op`
                                "
                                                 @click="moveImage(index, -1)" />

                            <AtomsBaseIconButton icon="down"
                                                 :disabled="
                                    index === images.length - 1
                                "
                                                 :label="
                                    `Flyt billede ${index + 1} ned`
                                "
                                                 @click="moveImage(index, 1)" />
                        </div>
                    </div>

                    <AtomsBaseIconButton icon="trash"
                                         variant="danger"
                                         :label="
                            `Fjern billede ${index + 1}`
                        "
                                         @click="removeImage(element.id)" />
                </div>
            </template>
        </draggable>

        <div class="add-image-section">
            <strong>Tilføj billeder</strong>

            <AdminMultiImagePicker v-if="remainingImages > 0"
                                   :max-files="remainingImages"
                                   @add="addImages" />

            <p v-else class="limit-message">
                Galleriet indeholder det maksimale antal
                billeder. Fjern et billede for at tilføje flere.
            </p>
        </div>

        <p class="help-text">
            Træk billederne for at ændre rækkefølgen.
            Husk at gemme siden efter ændringer.
        </p>
    </div>
</template>

<style scoped>
    .gallery-editor {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
    }

    .gallery-settings {
        display: grid;
        gap: 12px;
    }

    .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
    }

    .field-select,
    .alt-input {
        width: 100%;
        min-width: 0;
        box-sizing: border-box;
        padding: 7px 9px;
        background: #fff;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 6px;
        font: inherit;
        font-size: 12px;
        color: inherit;
    }

    .gallery-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
    }

        .gallery-heading strong,
        .add-image-section strong {
            font-size: 13px;
        }

        .gallery-heading span,
        .help-text,
        .empty-message,
        .limit-message {
            font-size: 12px;
            color: var(--ui-muted, #666);
        }

    .gallery-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .gallery-item {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        padding: 7px;
        background: white;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 8px;
    }

    .drag-handle {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 18px;
        height: 38px;
        padding: 0;
        border: 0;
        background: transparent;
        color: #777;
        cursor: grab;
        touch-action: none;
    }

        .drag-handle:active {
            cursor: grabbing;
        }

        .drag-handle svg {
            width: 16px;
            height: 22px;
        }

    .gallery-thumbnail {
        flex: none;
        width: 50px;
        height: 65px;
        border-radius: 5px;
        object-fit: cover;
        background: #f2f2f2;
    }

    .gallery-item-content {
        display: flex;
        flex-direction: column;
        gap: 7px;
        flex: 1;
        min-width: 0;
    }

    .image-number {
        font-size: 11px;
        font-weight: 600;
    }

    .image-move-actions {
        display: flex;
        gap: 4px;
    }

        .image-move-actions :deep(.base-icon-button) {
            width: 27px;
            height: 27px;
            padding: 5px;
        }

    .gallery-ghost {
        opacity: .35;
        background: #eaf1ff;
    }

    .add-image-section {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding-top: 16px;
        border-top: 1px solid var(--ui-border, #ddd);
        min-width: 0;
    }

    .help-text,
    .empty-message,
    .limit-message {
        margin: 0;
        line-height: 1.5;
    }
</style>
