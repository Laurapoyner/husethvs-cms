
<script setup>
import AdminMediaLibrary from '~/components/admin/media/MediaLibrary.vue'

    import { useAdminMediaUpload } from '~/composables/useAdminMedia.js'

    defineProps({
        modelValue: {
            type: String,
            default: ''
        }
    })

    const emit = defineEmits(['update:modelValue'])

    const {
        isUploading,
        uploadMessage,
        errorMessage,
        clearMessages,
        uploadSingleImage
    } = useAdminMediaUpload()

    async function selectImage(event) {
        const input = event.target
        const file = input.files?.[0]

        if (!file || isUploading.value) return

        try {
            const imageUrl = await uploadSingleImage(file)

            if (imageUrl) {
                emit('update:modelValue', imageUrl)
            }
        } finally {
            // Samme fil skal kunne vælges igen efter fejl.
            input.value = ''
        }
    }

    // Genbruger et billede fra mediebiblioteket.
    function selectLibraryImage(imageUrl) {
        if (isUploading.value) return

        emit('update:modelValue', imageUrl)
        clearMessages()
    }

    // Fjerner kun billedet fra modulet.
    function removeImage() {
        if (isUploading.value) return

        emit('update:modelValue', '')
        clearMessages()
    }
</script>

<template>
    <div class="image-picker">
        <div class="upload-section">
            <label class="upload-label">
                Upload nyt billede

                <input type="file"
                       accept="image/jpeg,image/png,image/webp"
                       :disabled="isUploading"
                       :aria-invalid="Boolean(errorMessage)"
                       @change="selectImage" />
            </label>

            <p class="upload-hint">
                JPG, PNG eller WebP. Maks. 20 MB.
                Billedet optimeres automatisk.
            </p>
        </div>

        <div class="library-section">
            <AdminMediaLibrary @select="selectLibraryImage" />
        </div>

        <p v-if="uploadMessage"
           class="upload-status"
           role="status">
            {{ uploadMessage }}
        </p>

        <MoleculesAlertMessage v-if="errorMessage"
                               variant="error">
            {{ errorMessage }}
        </MoleculesAlertMessage>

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

            .upload-label input[aria-invalid="true"] {
                outline: 2px solid var(--ui-danger, #b42318);
                outline-offset: 3px;
                border-radius: 4px;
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
