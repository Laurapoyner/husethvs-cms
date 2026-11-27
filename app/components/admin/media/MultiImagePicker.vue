
<script setup>
    import { ref } from 'vue'

    import AdminMediaLibrary from '~/components/admin/media/MediaLibrary.vue'

    import {
        useAdminMediaUpload,
        getImageFileError,
        getImageRequestError
    } from '~/composables/useAdminMedia.js'

    const props = defineProps({
        maxFiles: {
            type: Number,
            default: 30
        }
    })

    const emit = defineEmits(['add'])

    const fileInput = ref(null)
    const isDragging = ref(false)

    const { isUploading, uploadImage } = useAdminMediaUpload()

    const uploadProgress = ref('')
    const errorMessage = ref('')

    function openFilePicker() {
        if (!isUploading.value && props.maxFiles > 0) {
            fileInput.value?.click()
        }
    }

    async function uploadFiles(fileList) {
        if (isUploading.value || props.maxFiles <= 0) return

        errorMessage.value = ''
        uploadProgress.value = ''

        const files = Array.from(fileList ?? [])
        if (!files.length) return

        const selectedFiles = files.slice(0, props.maxFiles)
        const errors = []
        const uploadedImages = []

        if (files.length > props.maxFiles) {
            errors.push(
                `Der er kun plads til ${props.maxFiles} flere billeder. ` +
                `${files.length - props.maxFiles} blev ikke behandlet.`
            )
        }

        isUploading.value = true

        try {
            for (let i = 0; i < selectedFiles.length; i++) {
                const file = selectedFiles[i]

                uploadProgress.value =
                    `Behandler billede ${i + 1} af ${selectedFiles.length}: ${file.name}`

                // Valider hvert billede før upload.
                const fileError = getImageFileError(file)

                if (fileError) {
                    errors.push(fileError)
                    continue
                }

                try {
                    const url = await uploadImage(file)

                    uploadedImages.push({
                        id: crypto.randomUUID(),
                        url,
                        alt: ''
                    })

                } catch (error) {
                    errors.push(
                        `"${file.name}": ` +
                        (
                            error.userMessage ||
                            getImageRequestError(error)
                        )
                    )
                }
            }

            // Behold også dem, der lykkedes,
            // hvis nogle af billederne fejlede.
            if (uploadedImages.length > 0) {
                emit('add', uploadedImages)

                try {
                    await refreshNuxtData('/api/admin/images')
                } catch (refreshError) {
                    console.warn(
                        'Mediebiblioteket kunne ikke opdateres:',
                        refreshError
                    )
                }
            }

            uploadProgress.value =
                `${uploadedImages.length} af ${selectedFiles.length} billeder uploadet.`

            if (errors.length > 0) {
                errorMessage.value = errors.join('\n')
            }

        } finally {
            isUploading.value = false
        }
    }

    async function handleFileChange(event) {
        try {
            await uploadFiles(event.target.files)
        } finally {
            event.target.value = ''
        }
    }

    function handleDragOver(event) {
        event.preventDefault()

        if (!isUploading.value && props.maxFiles > 0) {
            isDragging.value = true
        }
    }

    function handleDragLeave(event) {
        if (
            !event.currentTarget.contains(
                event.relatedTarget
            )
        ) {
            isDragging.value = false
        }
    }

    async function handleDrop(event) {
        event.preventDefault()
        isDragging.value = false

        await uploadFiles(event.dataTransfer?.files)
    }

    // Vælger billeder, der allerede er uploadet.
    function selectExistingImages(images) {
        const selectedImages = images
            .slice(0, props.maxFiles)
            .map(image => ({
                id: crypto.randomUUID(),
                url: image.url,
                alt: image.alt ?? ''
            }))

        if (selectedImages.length > 0) {
            emit('add', selectedImages)
            errorMessage.value = ''
        }
    }
</script>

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
                    <circle cx="8.5"
                            cy="8.5"
                            r="1.5" />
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
                {{
                    isUploading
                        ? 'Uploader...'
                        : 'Vælg billeder'
                }}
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
            <span class="error-details">
                {{ errorMessage }}
            </span>
        </MoleculesAlertMessage>

        <div class="library-selection">
            <span>
                Eller brug tidligere uploadede billeder
            </span>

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
        color: var(--ui-success, #16703c);
    }

    .error-details {
        white-space: pre-line;
    }

    .library-selection {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

        .library-selection > span {
            font-size: 12px;
            color: var(--ui-muted, #666);
        }
</style>
