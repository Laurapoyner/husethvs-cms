
<script setup>
    import { ref } from 'vue'

    // Billedets nuværende URL fra indholdsmodulet
    defineProps({
        modelValue: {
            type: String,
            default: ''
        }
    })

    // Sender billedets URL tilbage til sideeditoren
    const emit = defineEmits(['update:modelValue'])

    const isUploading = ref(false)
    const errorMessage = ref('')
    const uploadMessage = ref('')

    // Begrænsninger for billeder
    const maxOriginalSize = 20 * 1024 * 1024
    const maxUploadSize = 5 * 1024 * 1024
    const maxDimension = 1920

    // Optimerer billedet til WebP i browseren
    async function optimizeImage(file) {
        const bitmap = await createImageBitmap(file)

        try {
            const scale = Math.min(
                1,
                maxDimension / Math.max(bitmap.width, bitmap.height)
            )

            let width = Math.max(1, Math.round(bitmap.width * scale))
            let height = Math.max(1, Math.round(bitmap.height * scale))

            const canvas = document.createElement('canvas')
            const context = canvas.getContext('2d')

            if (!context) {
                throw new Error('Canvas understøttes ikke')
            }

            // Forsøger forskellige kvaliteter og størrelser
            for (let attempt = 0; attempt < 5; attempt++) {
                canvas.width = width
                canvas.height = height

                context.clearRect(0, 0, width, height)
                context.drawImage(bitmap, 0, 0, width, height)

                const quality = Math.max(0.5, 0.85 - attempt * 0.1)

                const blob = await new Promise(resolve => {
                    canvas.toBlob(resolve, 'image/webp', quality)
                })

                if (!blob || blob.type !== 'image/webp') {
                    throw new Error('Kunne ikke konvertere til WebP')
                }

                if (blob.size <= maxUploadSize) {
                    return new File(
                        [blob],
                        `image-${Date.now()}.webp`,
                        { type: 'image/webp' }
                    )
                }

                width = Math.max(1, Math.round(width * 0.8))
                height = Math.max(1, Math.round(height * 0.8))
            }

            throw new Error('Billedet kunne ikke komprimeres nok')
        } finally {
            bitmap.close()
        }
    }

    // Uploader et nyt billede til MongoDB
    async function selectImage(event) {
        const input = event.target
        const file = input.files?.[0]

        if (!file || isUploading.value) return

        errorMessage.value = ''
        uploadMessage.value = ''

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ]

        if (!allowedTypes.includes(file.type)) {
            errorMessage.value = 'Vælg et JPG-, PNG- eller WebP-billede.'
            input.value = ''
            return
        }

        if (file.size > maxOriginalSize) {
            errorMessage.value = 'Originalbilledet må højst fylde 20 MB.'
            input.value = ''
            return
        }

        isUploading.value = true

        try {
            uploadMessage.value = 'Optimerer billede...'

            // Komprimerer billedet før upload
            const optimizedFile = await optimizeImage(file)

            const formData = new FormData()
            formData.append('file', optimizedFile)

            uploadMessage.value = 'Uploader billede...'

            // Gemmer billedfilen i MongoDB
            const response = await $fetch('/api/admin/images', {
                method: 'POST',
                body: formData
            })

            // Opdaterer indholdsmodulets billed-URL
            emit(
                'update:modelValue',
                `/api/images/${response.imageId}`
            )

            uploadMessage.value = 'Billedet er uploadet!'

        } catch (error) {
            const statusCode =
                error.statusCode ?? error.response?.status

            errorMessage.value = statusCode === 413
                ? 'Billedet er for stort til serveren.'
                : 'Billedet kunne ikke optimeres eller uploades.'

            uploadMessage.value = ''
        } finally {
            isUploading.value = false
            input.value = ''
        }
    }

    // NYT: Vælger et eksisterende billede fra mediebiblioteket
    function selectLibraryImage(imageUrl) {
        if (isUploading.value) return

        // Genbruger billedets URL uden at uploade igen
        emit('update:modelValue', imageUrl)

        errorMessage.value = ''
        uploadMessage.value = ''
    }

    // Fjerner billedet fra indholdsmodulet
    function removeImage() {
        if (isUploading.value) return

        emit('update:modelValue', '')

        errorMessage.value = ''
        uploadMessage.value = ''
    }
</script>

<template>
    <div class="image-picker">

        <!-- Upload nyt billede -->
        <div class="upload-section">
            <label class="upload-label">
                Upload nyt billede

                <input type="file"
                       accept="image/jpeg,image/png,image/webp"
                       :disabled="isUploading"
                       @change="selectImage" />
            </label>

            <p class="upload-hint">
                JPG, PNG eller WebP. Maks. 20 MB.
                Billedet optimeres automatisk.
            </p>
        </div>

        <!-- Vælg et tidligere uploadet billede -->
        <div class="library-section">
            <AdminMediaLibrary @select="selectLibraryImage" />
        </div>

        <!-- Uploadstatus -->
        <p v-if="uploadMessage"
           class="upload-status"
           role="status">
            {{ uploadMessage }}
        </p>

        <!-- Fejlbesked -->
        <MoleculesAlertMessage v-if="errorMessage"
                               variant="error">
            {{ errorMessage }}
        </MoleculesAlertMessage>

        <!-- Viser det valgte billede -->
        <div v-if="modelValue" class="image-preview">
            <img :src="modelValue"
                 alt="Forhåndsvisning af valgt billede" />

            <AtomsBaseButton variant="secondary"
                             :disabled="isUploading"
                             @click="removeImage">
                Fjern billede
            </AtomsBaseButton>
        </div>

    </div>
</template>

<style scoped>
    .image-picker {
        display: flex;
        flex-direction: column;
        gap: var(--ui-space-md, 16px);
    }

    .upload-section,
    .library-section {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .upload-label {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-weight: 500;
    }

        .upload-label input {
            width: 100%;
            font: inherit;
        }

    .upload-hint {
        margin: 0;
        font-size: 13px;
        color: var(--ui-muted, #666);
    }

    .upload-status {
        margin: 0;
        color: var(--ui-success, #16703c);
    }

    .image-preview {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
    }

        .image-preview img {
            width: 100%;
            max-width: 300px;
            max-height: 200px;
            object-fit: contain;
            border-radius: var(--ui-radius-md, 8px);
        }
</style>
