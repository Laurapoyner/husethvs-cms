
<script setup>
    import { ref, nextTick, onBeforeUnmount } from 'vue'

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
    const openButton = ref(null)
    const searchInput = ref(null)
    const modalDialog = ref(null)

    const search = ref('')
    const page = ref(1)
    const images = ref([])
    const total = ref(0)
    const totalPages = ref(0)

    const loading = ref(false)
    const errorMessage = ref('')
    const selectionError = ref('')
    const selectedImages = ref([])

    let requestId = 0
    let previousOverflow = ''

    // Åbner mediebiblioteket direkte som modal.
    async function openLibrary() {
        search.value = ''
        page.value = 1
        selectedImages.value = []
        errorMessage.value = ''
        selectionError.value = ''

        previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        isOpen.value = true

        await nextTick()
        searchInput.value?.focus()

        await loadImages()
    }

    // Lukker modal og genskaber scrolling.
    function closeLibrary() {
        requestId++
        isOpen.value = false
        loading.value = false
        selectedImages.value = []

        document.body.style.overflow = previousOverflow

        nextTick(() => openButton.value?.focus())
    }

    // Henter billeder fra det eksisterende API.
    async function loadImages() {
        const currentRequest = ++requestId

        loading.value = true
        errorMessage.value = ''

        try {
            const response = await $fetch('/api/admin/images', {
                query: {
                    view: 'library',
                    q: search.value.trim(),
                    page: page.value,
                    limit: 24
                }
            })

            if (currentRequest !== requestId) return

            images.value = response.images ?? []
            total.value = response.total ?? 0
            totalPages.value = response.totalPages ?? 0
        } catch {
            if (currentRequest === requestId) {
                errorMessage.value = 'Billederne kunne ikke hentes.'
            }
        } finally {
            if (currentRequest === requestId) {
                loading.value = false
            }
        }
    }

    // Starter en ny søgning fra side 1.
    async function searchImages() {
        page.value = 1
        await loadImages()
    }

    // Skifter side.
    async function changePage(direction) {
        const nextPage = page.value + direction

        if (nextPage < 1 || nextPage > totalPages.value) {
            return
        }

        page.value = nextPage
        await loadImages()
    }

    // Er billedet allerede valgt?
    function isSelected(id) {
        return selectedImages.value.some(image => image.id === id)
    }

    // Vælger et billede.
    function selectImage(image) {
        // Enkeltbillede: returner URL direkte.
        if (!props.multiple) {
            emit('select', image.url)
            closeLibrary()
            return
        }

        // Flere billeder: tilføj eller fjern fra valget.
        const index = selectedImages.value.findIndex(
            item => item.id === image.id
        )

        if (index !== -1) {
            selectedImages.value.splice(index, 1)
            selectionError.value = ''
            return
        }

        if (selectedImages.value.length >= props.maxSelection) {
            selectionError.value =
                `Du kan højst vælge ${props.maxSelection} billeder.`
            return
        }

        selectedImages.value.push({
            id: image.id,
            url: image.url
        })

        selectionError.value = ''
    }

    // Sender valgte billeder tilbage til galleriet.
    function confirmSelection() {
        if (selectedImages.value.length === 0) return

        const result = selectedImages.value.map(image => ({
            url: image.url,
            alt: ''
        }))

        emit('select', result)
        closeLibrary()
    }

    // Escape lukker vinduet, Tab bliver i vinduet.
    function handleKeys(event) {
        if (event.key === 'Escape') {
            event.preventDefault()
            closeLibrary()
            return
        }

        if (event.key !== 'Tab' || !modalDialog.value) return

        const buttons = Array.from(
            modalDialog.value.querySelectorAll(
                'button:not([disabled]), input:not([disabled])'
            )
        )

        if (buttons.length === 0) return

        const first = buttons[0]
        const last = buttons[buttons.length - 1]

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
        }
    }

    // Ryd op, hvis komponenten fjernes.
    onBeforeUnmount(() => {
        requestId++

        if (isOpen.value) {
            document.body.style.overflow = previousOverflow
        }
    })
</script>

<template>
    <div class="media-library">
        <!-- Åbn hele biblioteket direkte -->
        <button ref="openButton"
                type="button"
                class="open-button"
                :disabled="multiple && maxSelection <= 0"
                @click="openLibrary">
            Vælg fra mediebibliotek
        </button>

        <!-- Modalvindue -->
        <Teleport to="body">
            <div v-if="isOpen"
                 class="modal-backdrop"
                 @click.self="closeLibrary">
                <section ref="modalDialog"
                         class="media-modal"
                         role="dialog"
                         aria-modal="true"
                         aria-labelledby="modal-title"
                         @keydown="handleKeys">
                    <header class="modal-header">
                        <div>
                            <h2 id="modal-title">Mediebibliotek</h2>

                            <p v-if="multiple">
                                Vælg de billeder, du vil tilføje.
                            </p>

                            <p v-else>
                                Vælg et billede.
                            </p>
                        </div>

                        <button type="button"
                                class="close-button"
                                aria-label="Luk"
                                @click="closeLibrary">
                            ×
                        </button>
                    </header>

                    <!-- Søgning -->
                    <form class="search-form"
                          @submit.prevent="searchImages">
                        <input ref="searchInput"
                               v-model="search"
                               type="search"
                               placeholder="Søg efter billeder..."
                               aria-label="Søg efter billeder" />

                        <button type="submit"
                                :disabled="loading">
                            Søg
                        </button>
                    </form>

                    <!-- Status -->
                    <div class="library-status">
                        <span>{{ total }} billeder fundet</span>

                        <span v-if="multiple">
                            {{ selectedImages.length }} valgt
                        </span>
                    </div>

                    <!-- Billed-grid -->
                    <div class="modal-content">
                        <p v-if="loading">
                            Henter billeder...
                        </p>

                        <p v-else-if="errorMessage" class="error">
                            {{ errorMessage }}
                        </p>

                        <p v-else-if="images.length === 0">
                            Ingen billeder fundet.
                        </p>

                        <div v-else class="image-grid">
                            <button v-for="image in images"
                                    :key="image.id"
                                    type="button"
                                    class="image-card"
                                    :class="{ selected: isSelected(image.id) }"
                                    :aria-pressed="multiple ? isSelected(image.id) : undefined"
                                    @click="selectImage(image)">
                                <img :src="image.url"
                                     :alt="image.filename"
                                     loading="lazy" />

                                <span class="filename">
                                    {{ image.filename }}
                                </span>

                                <span v-if="multiple && isSelected(image.id)"
                                      class="checkmark">
                                    ✓
                                </span>
                            </button>
                        </div>
                    </div>

                    <!-- Sideinddeling -->
                    <div v-if="totalPages > 1"
                         class="pagination">
                        <button type="button"
                                :disabled="loading || page <= 1"
                                @click="changePage(-1)">
                            Forrige
                        </button>

                        <span>
                            Side {{ page }} af {{ totalPages }}
                        </span>

                        <button type="button"
                                :disabled="loading || page >= totalPages"
                                @click="changePage(1)">
                            Næste
                        </button>
                    </div>

                    <p v-if="selectionError" class="error">
                        {{ selectionError }}
                    </p>

                    <!-- Handlinger -->
                    <footer class="modal-footer">
                        <span v-if="multiple">
                            {{ selectedImages.length }} billeder valgt
                        </span>

                        <span v-else>
                            Klik på et billede for at vælge det.
                        </span>

                        <div class="footer-actions">
                            <button type="button"
                                    class="cancel-button"
                                    @click="closeLibrary">
                                Annuller
                            </button>

                            <button v-if="multiple"
                                    type="button"
                                    class="confirm-button"
                                    :disabled="selectedImages.length === 0"
                                    @click="confirmSelection">
                                Tilføj {{ selectedImages.length }} billeder
                            </button>
                        </div>
                    </footer>
                </section>
            </div>
        </Teleport>
    </div>
</template>

<style scoped>
    .media-library {
        width: 100%;
    }

    .open-button {
        width: 100%;
        min-height: 46px;
        padding: 11px 16px;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 10px;
        background: white;
        color: #222;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
    }

        .open-button:hover {
            background: #f5f4f1;
        }

        .open-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }

    /* Modal over hele siden */
    .modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        box-sizing: border-box;
        background: rgb(0 0 0 / 60%);
    }

    .media-modal {
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: min(1050px, 100%);
        max-height: 90vh;
        min-height: 0;
        padding: 24px;
        box-sizing: border-box;
        overflow: hidden;
        border-radius: 16px;
        background: white;
        color: #222;
        box-shadow: 0 24px 70px rgb(0 0 0 / 25%);
    }

    /* Header */
    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
    }

        .modal-header h2 {
            margin: 0 0 6px;
            font-size: 24px;
        }

        .modal-header p {
            margin: 0;
            font-size: 14px;
            color: #666;
        }

    .close-button {
        width: 42px;
        height: 42px;
        flex-shrink: 0;
        border: 1px solid #ddd;
        border-radius: 50%;
        background: white;
        color: #222;
        font-size: 26px;
        cursor: pointer;
    }

    /* Søgning */
    .search-form {
        display: flex;
        gap: 10px;
    }

        .search-form input {
            flex: 1;
            min-width: 0;
            min-height: 46px;
            padding: 10px 14px;
            border: 1px solid #ccc;
            border-radius: 8px;
            background: white;
            color: #222;
            font: inherit;
        }

        .search-form button,
        .confirm-button {
            min-height: 44px;
            padding: 10px 18px;
            border: 0;
            border-radius: 9px;
            background: #242321;
            color: white;
            font: inherit;
            font-weight: 600;
            cursor: pointer;
        }

            .search-form button:disabled,
            .confirm-button:disabled {
                opacity: .5;
                cursor: not-allowed;
            }

    .library-status {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        font-size: 13px;
        color: #666;
    }

    /* Billeder */
    .modal-content {
        flex: 1;
        min-height: 150px;
        overflow-y: auto;
        padding: 4px;
    }

    .image-grid {
        display: grid;
        grid-template-columns: repeat( auto-fill, minmax(145px, 1fr) );
        gap: 12px;
    }

    .image-card {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding: 8px;
        border: 2px solid #e5e7eb;
        border-radius: 10px;
        background: white;
        color: #222;
        text-align: left;
        cursor: pointer;
    }

        .image-card:hover {
            border-color: #9ca3af;
        }

        .image-card.selected {
            border-color: #2563eb;
            background: #eff6ff;
        }

        .image-card img {
            width: 100%;
            height: 130px;
            object-fit: contain;
        }

    .filename {
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        color: #555;
    }

    .checkmark {
        position: absolute;
        top: 5px;
        right: 5px;
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #2563eb;
        color: white;
        font-weight: bold;
    }

    /* Sideinddeling */
    .pagination {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        flex-wrap: wrap;
        font-size: 13px;
    }

        .pagination button,
        .cancel-button {
            min-height: 42px;
            padding: 9px 16px;
            border: 1px solid #ddd;
            border-radius: 8px;
            background: white;
            color: #222;
            font: inherit;
            cursor: pointer;
        }

            .pagination button:disabled {
                opacity: .4;
                cursor: not-allowed;
            }

    /* Footer */
    .modal-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
        padding-top: 16px;
        border-top: 1px solid #e5e7eb;
        font-size: 13px;
    }

        .modal-footer span {
            color: #666;
        }

    .footer-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
    }

    .error {
        color: #b42318;
    }

    @media (max-width: 600px) {
        .modal-backdrop {
            padding: 8px;
        }

        .media-modal {
            max-height: 95vh;
            padding: 14px;
        }

        .image-grid {
            grid-template-columns: repeat( 2, minmax(0, 1fr) );
        }

        .image-card img {
            height: 100px;
        }
    }
</style>
