
<script setup>
    import Draggable from 'vuedraggable'

    // Moduler fra sideeditoren
    defineProps({
        sections: {
            type: Array,
            default: () => []
        },
        selectedId: {
            type: String,
            default: null
        }
    })

    // Sender valg og ændret rækkefølge til editoren
    const emit = defineEmits([
        'select',
        'update:sections',
        'reorder'
    ])

    // Opdaterer rækkefølgen i den overordnede komponent
    function updateSections(newSections) {
        emit('update:sections', newSections)
    }
</script>

<template>
    <ClientOnly>
        <Draggable :model-value="sections"
                   item-key="id"
                   tag="div"
                   class="page-preview"
                   handle=".drag-handle"
                   ghost-class="drag-ghost"
                   chosen-class="drag-chosen"
                   :animation="200"
                   :force-fallback="true"
                   :touch-start-threshold="5"
                   @update:model-value="updateSections"
                   @change="emit('reorder')">
            <template #item="{ element: section, index }">
                <div class="preview-section"
                     :class="{
                        'preview-section--selected':
                            selectedId === section.id
                    }">
                    <!-- Flyt modulet med mus eller touch -->
                    <button type="button"
                            class="drag-handle"
                            :aria-label="`Træk modul ${index + 1} for at flytte det`"
                            title="Træk for at flytte modulet"
                            @click.stop>
                        <span aria-hidden="true">⠿</span>
                    </button>

                    <!-- Klik for at redigere modulet -->
                    <div class="preview-content"
                         role="button"
                         tabindex="0"
                         :aria-label="`Rediger modul ${index + 1}: ${section.title || section.type}`"
                         :aria-pressed="selectedId === section.id"
                         @click="emit('select', section.id)"
                         @keydown.enter.prevent="emit('select', section.id)"
                         @keydown.space.prevent="emit('select', section.id)">
                        <SectionRenderer :sections="[section]" />
                    </div>
                </div>
            </template>
        </Draggable>

        <!-- Preview under server-rendering -->
        <template #fallback>
            <div class="page-preview">
                <SectionRenderer :sections="sections" />
            </div>
        </template>
    </ClientOnly>
</template>

<style scoped>
    .preview-section {
        position: relative;
        outline: 2px solid transparent;
        outline-offset: -2px;
        transition: outline-color 0.15s ease;
    }

    .preview-content {
        cursor: pointer;
        outline: none;
    }

    .preview-section:hover,
    .preview-section:focus-within {
        outline-color: var(--color-primary, #222);
    }

    .preview-section--selected {
        outline: 3px solid var(--color-primary, #222);
        outline-offset: -3px;
    }

    /* Håndtaget til drag-and-drop */
    .drag-handle {
        position: absolute;
        z-index: 10;
        top: 12px;
        right: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        padding: 0;
        background: #222;
        color: white;
        border: 1px solid white;
        border-radius: 8px;
        font-size: 26px;
        cursor: grab;
        touch-action: none;
        user-select: none;
    }

        .drag-handle:active {
            cursor: grabbing;
        }

        .drag-handle:focus-visible {
            outline: 3px solid #888;
            outline-offset: 2px;
        }

    /* Det modul, der trækkes */
    .drag-ghost {
        opacity: 0.35;
        background: #e8e8e8;
    }

    .drag-chosen {
        cursor: grabbing;
    }

    @media (max-width: 600px) {
        .drag-handle {
            top: 8px;
            right: 8px;
        }
    }
</style>
