
<script setup>import { ref } from 'vue'

const props = defineProps({
    maxFiles: {
        type: Number,
        default: 30
    }
})

const emit = defineEmits(['add'])

const fileInput = ref(null)
const isDragging = ref(false)
const isUploading = ref(false)
const uploadProgress = ref('')
const errorMessage = ref('')

const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
]

const maxOriginalSize = 20 * 1024 * 1024
const maxUploadSize = 5 * 1024 * 1024
const maxDimension = 1920

function openFilePicker() {
    if (!isUploading.value && props.maxFiles > 0) {
        fileInput.value?.click()
    }
}

// Konverterer billeder til WebP før upload
async function optimizeImage(file) {
    const bitmap = await createImageBitmap(file)

    try {
        const scale = Math.min(
            1,
            maxDimension / Math.max(
                bitmap.width,
                bitmap.height
            )
        )

        let width = Math.max(
            1,
            Math.round(bitmap.width * scale)
        )

        let height = Math.max(
            1,
            Math.round(bitmap.height * scale)
        )

        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')

        if (!context) {
            throw new Error('Canvas kunne ikke oprettes')
        }

        // Reducerer kvalitet og størrelse efter behov
        for (let attempt = 0; attempt < 5; attempt++) {
            canvas.width = width
            canvas.height = height

            context.clearRect(0, 0, width, height)
            context.drawImage(bitmap, 0, 0, width, height)

            const quality = Math.max(
                0.5,
                0.85 - attempt * 0.1
            )

            const blob = await new Promise(resolve => {
                canvas.toBlob(resolve, 'image/webp', quality)
            })

            if (!blob || blob.type !== 'image/webp') {
                throw new Error('WebP-konvertering fejlede')
            }

            if (blob.size <= maxUploadSize) {
                return new File(
                    [blob],
                    `image-${Date.now()}-${attempt}.webp`,
                    { type: 'image/webp' }
                )
            }

            width = Math.max(
                1,
                Math.round(width * 0.8)
            )

            height = Math.max(
                1,
                Math.round(height * 0.8)
            )
        }

        throw new Error('Billedet er for stort')
    } finally {
        bitmap.close()
    }
}

// Uploader alle billeder et ad gangen
async function uploadFiles(fileList) {
    if (isUploading.value || props.maxFiles <= 0) return

    errorMessage.value = ''
    uploadProgress.value = ''

    const files = Array.from(fileList ?? [])
    if (!files.length) return

    const selectedFiles = files.slice(0, props.maxFiles)

    if (files.length > props.maxFiles) {
        errorMessage.value =
            `Der er kun plads til ${props.maxFiles} flere billeder.`
    }

    const uploadedImages = []
    let failed = 0

    isUploading.value = true

    try {
        for (let i = 0; i < selectedFiles.length; i++) {
            const file = selectedFiles[i]

            uploadProgress.value =
                `Uploader ${i + 1} af ${selectedFiles.length}...`

            if (
                !allowedTypes.includes(file.type) ||
                file.size > maxOriginalSize
            ) {
                failed++
                continue
            }

            try {
                const optimizedFile = await optimizeImage(file)

                const formData = new FormData()
                formData.append('file', optimizedFile)

                // Genbruger vores eksisterende upload-endpoint
                const response = await $fetch(
                    '/api/admin/images',
                    {
                        method: 'POST',
                        body: formData
                    }
                )

                if (!response?.imageId) {
                    throw new Error('Manglende billed-id')
                }

                uploadedImages.push({
                    id: crypto.randomUUID(),
                    url: `/api/images/${response.imageId}`,
                    alt: ''
                })
            } catch {
                failed++
            }
        }

        // Sender alle gennemførte uploads til modulet
        if (uploadedImages.length > 0) {
            emit('add', uploadedImages)
        }

        uploadProgress.value =
            `${uploadedImages.length} billede(r) uploadet.`

        if (failed > 0) {
            errorMessage.value =
                `${failed} billede(r) kunne ikke uploades. ` +
                'Kontrollér filtype og størrelse.'
        }
    } finally {
        isUploading.value = false
    }
}

async function handleFileChange(event) {
    await uploadFiles(event.target.files)
    event.target.value = ''
}

function handleDragOver(event) {
    event.preventDefault()

    if (!isUploading.value && props.maxFiles > 0) {
        isDragging.value = true
    }
}

function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
        isDragging.value = false
    }
}

async function handleDrop(event) {
    event.preventDefault()
    isDragging.value = false

    await uploadFiles(event.dataTransfer?.files)
}

// Billeder valgt i det eksisterende mediebibliotek
function selectExistingImages(images) {
    const selectedImages = images
        .slice(0, props.maxFiles)
        .map(image => ({
            id: crypto.randomUUID(),
            url: image.url,
            alt: image.alt ?? ''
        }))

    emit('add', selectedImages)
}</script>

<template>
    <div class="multi-image-picker">
        <div class="upload-area"
             :class="{
                'upload-area--dragging': isDragging,
                'upload-area--disabled':
                    isUploading || maxFiles === 0
            }"
             @dragover="handleDragOver"
             @dragleave="handleDragLeave"
             @drop="handleDrop">
            <div class="upload-icon">
                <svg viewBox="0 0 24 24"
                     aria-hidden="true"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.6"
                     stroke-linecap="round"
                     stroke-linejoin="round">
                    <rect x="3"
                          y="3"
                          width="18"
                          height="18"
                          rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m21 15-5-5L5 21" />
                </svg>
            </div>

            <strong>Upload billeder</strong>

            <p>
                Træk billeder hertil, eller vælg filer
            </p>

            <input ref="fileInput"
                   type="file"
                   accept="image/jpeg,image/png,image/webp"
                   multiple
                   class="hidden-input"
                   :disabled="isUploading || maxFiles === 0"
                   aria-label="Vælg flere billeder"
                   @change="handleFileChange" />

            <button type="button"
                    class="select-files-button"
                    :disabled="isUploading || maxFiles === 0"
                    @click="openFilePicker">
                Vælg billeder
            </button>

            <small>
                JPG, PNG eller WebP · Maks. 20 MB pr. fil
            </small>
        </div>

        <p v-if="uploadProgress"
           class="upload-progress"
           role="status">
            {{ uploadProgress }}
        </p>

        <MoleculesAlertMessage v-if="errorMessage"
                               variant="error">
            {{ errorMessage }}
        </MoleculesAlertMessage>

        <div class="library-selection">
            <span>Eller brug tidligere uploadede billeder</span>

            <AdminMediaLibrary multiple
                               :max-selection="maxFiles"
                               @select="selectExistingImages" />
        </div>
    </div>
</template>

<style scoped>
    .multi-image-picker {
        display: flex;
        flex-direction: column;
        gap: 14px;
        width: 100%;
        min-width: 0;
    }

    .upload-area {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 22px 12px;
        background: #f9fafb;
        border: 2px dashed #cbd5e1;
        border-radius: 10px;
        text-align: center;
        transition: background-color .15s ease, border-color .15s ease;
    }

    .upload-area--dragging {
        background: #eff6ff;
        border-color: #2563eb;
    }

    .upload-area--disabled {
        opacity: .6;
    }

    .upload-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        color: #64748b;
    }

        .upload-icon svg {
            width: 30px;
            height: 30px;
        }

    .upload-area strong {
        font-size: 13px;
    }

    .upload-area p,
    .upload-area small {
        margin: 0;
        color: #64748b;
        font-size: 11px;
    }

    .hidden-input {
        display: none;
    }

    .select-files-button {
        padding: 7px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        background: white;
        color: #303030;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
    }

        .select-files-button:hover:not(:disabled) {
            background: #f1f5f9;
        }

        .select-files-button:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 2px;
        }

        .select-files-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }

    .upload-progress {
        margin: 0;
        font-size: 12px;
        color: #166534;
    }

    .library-selection {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

        .library-selection > span {
            font-size: 12px;
            color: #666;
        }
</style>
