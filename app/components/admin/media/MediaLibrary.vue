
<script setup>
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref
} from 'vue'

import {
    useAdminMediaUpload,
    getImageRequestError
} from '~/composables/useAdminMedia.js'

// Indstillinger fra ImagePicker og MultiImagePicker.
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

const { uploadImage } = useAdminMediaUpload()

// Modal.
const isOpen = ref(false)
const openButton = ref(null)
const searchInput = ref(null)
const modalDialog = ref(null)

// Bibliotek.
const images = ref([])
const search = ref('')
const page = ref(1)
const total = ref(0)
const totalPages = ref(1)

// Valgte billeder.
const selectedImages = ref([])

// Status.
const loading = ref(false)
const uploading = ref(false)
const errorMessage = ref('')
const selectionError = ref('')
const uploadStatus = ref('')
const uploadError = ref('')
const uploadSuccess = ref('')

// Beregn knappernes status i JavaScript.
// Dermed undgår vi problemer med >= i Vue-template.
const canGoPrevious = computed(() =>
    page.value > 1
)

const canGoNext = computed(() =>
    page.value < totalPages.value
)

const showPagination = computed(() =>
    totalPages.value > 1
)

const canOpenLibrary = computed(() =>
    !props.multiple || props.maxSelection > 0
)

const canConfirmSelection = computed(() =>
    !uploading.value &&
    selectedImages.value.length > 0
)

// Beskyt mod forældede API-svar.
let requestId = 0

/*
 * SCROLLING
 *
 * Vi bruger IKKE længere:
 * document.body.style.overflow = 'hidden'
 *
 * Det var den mistænkte årsag til,
 * at hele administrationssiden kunne
 * miste sin scrollbar.
 *
 * Modalvinduet har sin egen interne scrolling.
 */

// Ryd en eventuel gammel scroll-lås op.
// Kun hvis der ikke allerede er et åbent modalvindue.
onMounted(() => {
    const otherModal = document.querySelector(
        '[aria-modal="true"]'
    )

    if (
        !otherModal &&
        document.body.style.overflow === 'hidden'
    ) {
        document.body.style.removeProperty(
            'overflow'
        )
    }
})

// Åbn mediebibliotek.
async function openLibrary() {
    if (
        isOpen.value ||
        !canOpenLibrary.value
    ) {
        return
    }

    search.value = ''
    page.value = 1
    selectedImages.value = []

    errorMessage.value = ''
    selectionError.value = ''
    uploadStatus.value = ''
    uploadError.value = ''
    uploadSuccess.value = ''

    // Ingen ændring af document.body.
    isOpen.value = true

    await nextTick()

    searchInput.value?.focus()

    await loadImages()
}

// Luk mediebibliotek.
// Der er ingen global scroll-lås at gendanne.
function closeLibrary() {
    if (uploading.value) return

    requestId++
    isOpen.value = false
    loading.value = false
    selectedImages.value = []

    nextTick(() => {
        openButton.value?.focus()
    })
}

// Hent billeder.
async function loadImages() {
    const currentRequest = ++requestId

    loading.value = true
    errorMessage.value = ''

    try {
        const response = await $fetch(
            '/api/admin/images',
            {
                query: {
                    view: 'library',
                    q: search.value.trim(),
                    page: page.value,
                    limit: 24
                }
            }
        )

        if (currentRequest !== requestId) {
            return
        }

        images.value = response.images ?? []
        total.value = response.total ?? 0

        totalPages.value = Math.max(
            1,
            response.totalPages ?? 1
        )
    } catch (error) {
        if (currentRequest === requestId) {
            errorMessage.value =
                error?.data?.statusMessage ||
                'Mediebiblioteket kunne ikke hentes.'
        }
    } finally {
        if (currentRequest === requestId) {
            loading.value = false
        }
    }
}

// Søg i mediebiblioteket.
async function searchImages() {
    if (uploading.value) return

    page.value = 1

    await loadImages()
}

// Skift side.
async function changePage(direction) {
    if (
        loading.value ||
        uploading.value
    ) {
        return
    }

    const nextPage = page.value + direction

    if (
        nextPage < 1 ||
        nextPage > totalPages.value
    ) {
        return
    }

    page.value = nextPage

    await loadImages()
}

// Kontrollér om billedet er valgt.
function isSelected(id) {
    return selectedImages.value.some(
        image => image.id === id
    )
}

// Upload flere billeder via eksisterende funktion.
async function handleUpload(event) {
    const input = event.target

    const allFiles = Array.from(
        input.files ?? []
    )

    const files = allFiles.slice(0, 30)

    // Tillad samme fil at blive valgt igen.
    input.value = ''

    if (
        !files.length ||
        uploading.value
    ) {
        return
    }

    uploading.value = true
    uploadError.value = ''
    uploadSuccess.value = ''
    selectionError.value = ''

    const errors = []
    let uploadedCount = 0

    if (allFiles.length > 30) {
        errors.push(
            'Du kan højst uploade 30 billeder ad gangen.'
        )
    }

    try {
        for (
            let i = 0;
            i < files.length;
            i++
        ) {
            const file = files[i]

            uploadStatus.value =
                `Uploader ${i + 1} af ${files.length}: ${file.name}`

            try {
                // Genbruger billedoptimering
                // og validering i useAdminMedia.js.
                const url = await uploadImage(file)

                uploadedCount++

                // Nye billeder i et galleri
                // markeres automatisk.
                if (props.multiple) {
                    const imageId =
                        url.split('/').pop()

                    const hasRoom =
                        selectedImages.value.length <
                        props.maxSelection

                    if (
                        hasRoom &&
                        !isSelected(imageId)
                    ) {
                        selectedImages.value.push({
                            id: imageId,
                            url,
                            alt: ''
                        })
                    }
                }
            } catch (error) {
                errors.push(
                    `${file.name}: ` +
                    (
                        error.userMessage ||
                        getImageRequestError(error)
                    )
                )
            }
        }

        if (uploadedCount > 0) {
            search.value = ''
            page.value = 1

            await loadImages()

            await refreshNuxtData(
                '/api/admin/images'
            )
        }

        uploadSuccess.value =
            `${uploadedCount} af ${files.length} billeder uploadet.`

        if (errors.length) {
            uploadError.value =
                errors.join('\n')
        }
    } finally {
        uploading.value = false
        uploadStatus.value = ''
    }
}

// Vælg et billede eller flere.
function selectImage(image) {
    if (uploading.value) return

    // Enkeltbillede til Hero eller Billede og tekst.
    if (!props.multiple) {
        emit('select', image.url)
        closeLibrary()
        return
    }

    // Galleri: vælg eller fravælg.
    const index = selectedImages.value.findIndex(
        item => item.id === image.id
    )

    if (index !== -1) {
        selectedImages.value.splice(index, 1)
        selectionError.value = ''
        return
    }

    if (
        selectedImages.value.length >=
        props.maxSelection
    ) {
        selectionError.value =
            `Du kan højst vælge ${props.maxSelection} billeder.`

        return
    }

    selectedImages.value.push({
        id: image.id,
        url: image.url,
        alt: image.seo?.alt ?? ''
    })

    selectionError.value = ''
}

// Tilføj billeder til galleri.
function confirmSelection() {
    if (!canConfirmSelection.value) return

    const result = selectedImages.value.map(
        image => ({
            url: image.url,
            alt: image.alt ?? ''
        })
    )

    emit('select', result)

    closeLibrary()
}

// Tastaturnavigation.
function handleKeys(event) {
    if (event.key === 'Escape') {
        event.preventDefault()
        closeLibrary()
        return
    }

    if (
        event.key !== 'Tab' ||
        !modalDialog.value
    ) {
        return
    }

    const focusable = Array.from(
        modalDialog.value.querySelectorAll(
            'button:not([disabled]), ' +
            'input:not([disabled])'
        )
    ).filter(
        element =>
            element.getClientRects().length > 0
    )

    if (!focusable.length) return

    const first = focusable[0]
    const last = focusable[
        focusable.length - 1
    ]

    if (
        event.shiftKey &&
        document.activeElement === first
    ) {
        event.preventDefault()
        last.focus()
    } else if (
        !event.shiftKey &&
        document.activeElement === last
    ) {
        event.preventDefault()
        first.focus()
    }
}

// Ryd op, hvis komponenten fjernes.
onBeforeUnmount(() => {
    requestId++
})
</script>

<template>
    <div class="media-library">

        <button
            ref="openButton"
            type="button"
            class="open-button"
            :disabled="!canOpenLibrary"
            @click="openLibrary"
        >
            Vælg fra mediebibliotek
        </button>

        <!-- MODAL -->
        <Teleport to="body">
            <div
                v-if="isOpen"
                class="modal-backdrop"
                @click.self="closeLibrary"
            >
                <section
                    ref="modalDialog"
                    class="media-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-title"
                    @keydown="handleKeys"
                >

                    <!-- HEADER -->
                    <header class="modal-header">
                        <div>
                            <h2 id="modal-title">
                                Mediebibliotek
                            </h2>

                            <p v-if="multiple">
                                Vælg billeder til galleriet.
                            </p>

                            <p v-else>
                                Vælg et billede til modulet.
                            </p>
                        </div>

                        <button
                            type="button"
                            class="close-button"
                            aria-label="Luk mediebibliotek"
                            :disabled="uploading"
                            @click="closeLibrary"
                        >
                            ×
                        </button>
                    </header>

                    <!-- UPLOAD FLERE BILLEDER -->
                    <label
                        class="upload-button"
                        :class="{ disabled: uploading }"
                    >
                        <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            :disabled="uploading"
                            @change="handleUpload"
                        />

                        {{
                            uploading
                                ? 'Uploader...'
                                : '+ Upload billeder'
                        }}
                    </label>

                    <!-- UPLOADSTATUS -->
                    <p
                        v-if="uploadStatus"
                        class="upload-note"
                        role="status"
                    >
                        {{ uploadStatus }}
                    </p>

                    <p
                        v-if="uploadSuccess"
                        class="upload-note success"
                        role="status"
                    >
                        {{ uploadSuccess }}
                    </p>

                    <p
                        v-if="uploadError"
                        class="upload-note error"
                        role="alert"
                    >
                        {{ uploadError }}
                    </p>

                    <!-- SØGNING -->
                    <form
                        class="search-form"
                        @submit.prevent="searchImages"
                    >
                        <input
                            ref="searchInput"
                            v-model="search"
                            type="search"
                            placeholder="Søg efter billeder..."
                            aria-label="Søg efter billeder"
                        />

                        <button
                            type="submit"
                            :disabled="loading || uploading"
                        >
                            Søg
                        </button>
                    </form>

                    <!-- OVERBLIK -->
                    <div class="library-status">
                        <span>
                            {{ total }} billeder fundet
                        </span>

                        <span v-if="multiple">
                            {{ selectedImages.length }} valgt
                        </span>
                    </div>

                    <!-- BILLEDER -->
                    <div class="modal-content">

                        <p v-if="loading">
                            Henter billeder...
                        </p>

                        <p
                            v-else-if="errorMessage"
                            class="error"
                        >
                            {{ errorMessage }}
                        </p>

                        <p
                            v-else-if="images.length === 0"
                        >
                            Ingen billeder fundet.
                        </p>

                        <div
                            v-else
                            class="image-grid"
                        >
                            <button
                                v-for="image in images"
                                :key="image.id"
                                type="button"
                                class="image-card"
                                :class="{
                                    selected: isSelected(image.id)
                                }"
                                :disabled="uploading"
                                :aria-pressed="
                                    multiple
                                        ? isSelected(image.id)
                                        : undefined
                                "
                                @click="selectImage(image)"
                            >
                                <img
                                    :src="image.url"
                                    :alt="
                                        image.seo?.alt ||
                                        image.filename
                                    "
                                    loading="lazy"
                                />

                                <span class="filename">
                                    {{ image.filename }}
                                </span>

                                <span
                                    v-if="
                                        multiple &&
                                        isSelected(image.id)
                                    "
                                    class="checkmark"
                                    aria-hidden="true"
                                >
                                    ✓
                                </span>
                            </button>
                        </div>
                    </div>

                    <!-- SIDEINDDELING -->
                    <nav
                        v-if="showPagination"
                        class="pagination"
                        aria-label="Billedsider"
                    >
                        <button
                            type="button"
                            :disabled="!canGoPrevious || loading || uploading"
                            @click="changePage(-1)"
                        >
                            Forrige
                        </button>

                        <span>
                            Side {{ page }} af
                            {{ totalPages }}
                        </span>

                        <button
                            type="button"
                            :disabled="!canGoNext || loading || uploading"
                            @click="changePage(1)"
                        >
                            Næste
                        </button>
                    </nav>

                    <p
                        v-if="selectionError"
                        class="error"
                        role="alert"
                    >
                        {{ selectionError }}
                    </p>

                    <!-- HANDLINGER -->
                    <footer class="modal-footer">
                        <span v-if="multiple">
                            {{ selectedImages.length }}
                            billeder valgt
                        </span>

                        <span v-else>
                            Klik på et billede for at vælge det.
                        </span>

                        <div class="footer-actions">
                            <button
                                type="button"
                                class="cancel-button"
                                :disabled="uploading"
                                @click="closeLibrary"
                            >
                                Annuller
                            </button>

                            <button
                                v-if="multiple"
                                type="button"
                                class="confirm-button"
                                :disabled="!canConfirmSelection"
                                @click="confirmSelection"
                            >
                                Tilføj
                                {{ selectedImages.length }}
                                billeder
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
    border: 1px solid #d5c7be;
    border-radius: 10px;
    background: white;
    color: #302c29;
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

/* MODALVINDUE */
.modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    box-sizing: border-box;
    background: rgba(0, 0, 0, .6);
}

.media-modal {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: min(1050px, 100%);
    max-height: 90dvh;
    min-height: 0;
    overflow: hidden;
    padding: 24px;
    box-sizing: border-box;
    border-radius: 16px;
    background: #fff;
    color: #242321;
    box-shadow: 0 24px 70px rgba(0, 0, 0, .25);
}

/* HEADER */
.modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
}

.modal-header h2 {
    margin: 0 0 6px;
    font-size: 24px;
}

.modal-header p {
    margin: 0;
    color: #72706a;
    font-size: 14px;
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

/* UPLOAD */
.upload-button {
    position: relative;
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 42px;
    padding: 10px 15px;
    border: 1px solid #302c29;
    border-radius: 9px;
    background: #302c29;
    color: #fff;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
}

.upload-button input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
}

.upload-button:focus-within {
    outline: 2px solid #3475a5;
    outline-offset: 3px;
}

.upload-button.disabled {
    opacity: .5;
    cursor: wait;
}

.upload-note {
    margin: 0;
    font-size: 13px;
    white-space: pre-line;
}

.upload-note.success {
    color: #16703c;
}

/* SØGNING */
.search-form {
    display: flex;
    gap: 10px;
}

.search-form input {
    flex: 1;
    min-width: 0;
    min-height: 46px;
    padding: 10px 14px;
    border: 1px solid #d5c7be;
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
    background: #302c29;
    color: #fff;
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
    color: #72706a;
    font-size: 13px;
}

/* BILLEDER – EGEN SCROLLING */
.modal-content {
    flex: 1;
    min-height: 150px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 4px;
}

.image-grid {
    display: grid;
    grid-template-columns:
        repeat(auto-fill, minmax(145px, 1fr));
    gap: 12px;
}

.image-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding: 8px;
    border: 2px solid #e8dfd8;
    border-radius: 10px;
    background: #fff;
    color: #222;
    text-align: left;
    cursor: pointer;
}

.image-card:hover {
    border-color: #9c8b80;
}

.image-card.selected {
    border-color: #765bad;
    background: #f8f5fc;
}

.image-card img {
    width: 100%;
    height: 130px;
    object-fit: contain;
    border-radius: 7px;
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
    background: #765bad;
    color: #fff;
    font-weight: 800;
}

/* SIDEINDDELING */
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
    border: 1px solid #d5c7be;
    border-radius: 8px;
    background: #fff;
    color: #302c29;
    font: inherit;
    cursor: pointer;
}

.pagination button:disabled {
    opacity: .4;
    cursor: not-allowed;
}

/* FOOTER */
.modal-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
    padding-top: 16px;
    border-top: 1px solid #e8dfd8;
    font-size: 13px;
}

.modal-footer span {
    color: #72706a;
}

.footer-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
}

.error {
    color: #b42318;
    white-space: pre-line;
}

.media-library button:focus-visible,
.media-modal button:focus-visible,
.media-modal input:focus-visible {
    outline: 2px solid #3475a5;
    outline-offset: 3px;
}

/* MOBIL */
@media (max-width: 600px) {
    .modal-backdrop {
        padding: 8px;
    }

    .media-modal {
        max-height: 95dvh;
        padding: 14px;
    }

    .image-grid {
        grid-template-columns:
            repeat(2, minmax(0, 1fr));
    }

    .image-card img {
        height: 100px;
    }

    .modal-footer {
        flex-direction: column;
        align-items: stretch;
    }
}
</style>
