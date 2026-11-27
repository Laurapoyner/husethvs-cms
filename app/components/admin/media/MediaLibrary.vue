
<script setup>
    import { ref, watch } from 'vue'

    const props = defineProps({
        multiple: {
            type: Boolean,
            default: false
        },
        maxSelection: {
            type: Number,
            default: 30
        }
    })

    const emit = defineEmits(['select'])

    const isOpen = ref(false)
    const selectedIds = ref([])
    const selectionError = ref('')

    const {
        data: images,
        status,
        error,
        refresh
    } = await useFetch('/api/admin/images', {
        server: false,
        immediate: false,
        default: () => []
    })

    // Rydder valg og fejl, når biblioteket lukkes.
    watch(isOpen, open => {
        if (!open) {
            selectedIds.value = []
            selectionError.value = ''
        }
    })

    async function loadImages() {
        selectionError.value = ''
        await refresh()
    }

    async function toggleLibrary() {
        isOpen.value = !isOpen.value

        if (isOpen.value) {
            await loadImages()
        }
    }

    function selectImage(image) {
        if (!props.multiple) {
            emit('select', image.url)
            isOpen.value = false
            return
        }

        const isSelected = selectedIds.value.includes(image.id)

        if (isSelected) {
            selectedIds.value = selectedIds.value.filter(
                id => id !== image.id
            )

            selectionError.value = ''
            return
        }

        if (selectedIds.value.length >= props.maxSelection) {
            selectionError.value =
                props.maxSelection === 0
                    ? 'Der er ikke plads til flere billeder i galleriet.'
                    : `Du kan højst vælge ${props.maxSelection} billeder ad gangen.`
            return
        }

        selectedIds.value.push(image.id)
        selectionError.value = ''
    }

    function confirmSelection() {
        if (selectedIds.value.length === 0) {
            selectionError.value =
                'Vælg mindst ét billede først.'
            return
        }

        const selectedImages = images.value
            .filter(image => selectedIds.value.includes(image.id))
            .map(image => ({
                url: image.url,
                alt: ''
            }))

        emit('select', selectedImages)
        isOpen.value = false
    }
</script>

<template>
    <div class="media-library">
        <AtomsBaseButton variant="secondary"
                         @click="toggleLibrary">
            {{
                isOpen
                    ? 'Luk mediebibliotek'
                    : 'Vælg fra mediebibliotek'
            }}
        </AtomsBaseButton>

        <div v-if="isOpen" class="library-content">
            <div class="library-header">
                <div>
                    <h3>Mediebibliotek</h3>

                    <p v-if="multiple">
                        Vælg de billeder, du vil tilføje.
                    </p>
                </div>

                <AtomsBaseButton variant="secondary"
                                 :disabled="status === 'pending'"
                                 @click="loadImages">
                    {{
                        status === 'pending'
                            ? 'Henter...'
                            : 'Opdater'
                    }}
                </AtomsBaseButton>
            </div>

            <p v-if="status === 'pending'"
               role="status">
                Henter billeder...
            </p>

            <MoleculesAlertMessage v-else-if="error"
                                   variant="error">
                Mediebiblioteket kunne ikke hentes.
                Kontrollér forbindelsen og prøv at
                klikke på Opdater. Hvis problemet
                fortsætter, kan din administratorsession
                være udløbet.
            </MoleculesAlertMessage>

            <p v-else-if="images.length === 0">
                Der er endnu ikke uploadet billeder.
            </p>

            <template v-else>
                <MoleculesAlertMessage v-if="selectionError"
                                       variant="error">
                    {{ selectionError }}
                </MoleculesAlertMessage>

                <div class="image-grid">
                    <button v-for="image in images"
                            :key="image.id"
                            type="button"
                            class="image-card"
                            :class="{
                            'image-card--selected':
                                selectedIds.includes(image.id)
                        }"
                            :title="image.filename"
                            :aria-pressed="
                            multiple
                                ? selectedIds.includes(image.id)
                                : undefined
                        "
                            @click="selectImage(image)">
                        <img :src="image.url"
                             :alt="image.filename"
                             loading="lazy" />

                        <span class="image-name">
                            {{ image.filename }}
                        </span>

                        <span v-if="
                                multiple &&
                                selectedIds.includes(image.id)
                            "
                              class="selected-indicator">
                            ✓
                        </span>
                    </button>
                </div>

                <div v-if="multiple" class="library-footer">
                    <span>
                        {{ selectedIds.length }} valgt
                    </span>

                    <AtomsBaseButton variant="primary"
                                     :disabled="selectedIds.length === 0"
                                     @click="confirmSelection">
                        Tilføj {{ selectedIds.length }} billeder
                    </AtomsBaseButton>
                </div>
            </template>
        </div>
    </div>
</template>

<style scoped>
    .media-library {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        min-width: 0;
    }

    .library-content {
        padding: 12px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

    .library-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 16px;
    }

        .library-header h3 {
            margin: 0;
            font-size: 14px;
        }

        .library-header p {
            margin: 4px 0 0;
            font-size: 12px;
            color: var(--ui-muted, #666);
        }

    .image-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
        gap: 8px;
    }

    .image-card {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
        padding: 6px;
        background: white;
        border: 2px solid #e5e7eb;
        border-radius: 7px;
        text-align: left;
        cursor: pointer;
    }

        .image-card:hover {
            background: #f8fafc;
            border-color: #9ca3af;
        }

    .image-card--selected {
        border-color: #2563eb;
        background: #eff6ff;
    }

    .image-card:focus-visible {
        outline: 2px solid #2563eb;
        outline-offset: 2px;
    }

    .image-card img {
        width: 100%;
        height: 85px;
        object-fit: contain;
    }

    .image-name {
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        color: #666;
    }

    .selected-indicator {
        position: absolute;
        top: 4px;
        right: 4px;
        display: grid;
        place-items: center;
        width: 23px;
        height: 23px;
        border-radius: 50%;
        background: #2563eb;
        color: white;
        font-size: 14px;
        font-weight: bold;
    }

    .library-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid #e5e7eb;
    }

        .library-footer span {
            font-size: 12px;
            color: #555;
        }
</style>
