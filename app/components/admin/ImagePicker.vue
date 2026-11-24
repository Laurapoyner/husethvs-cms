
<script setup>import { ref } from 'vue'

// Billedets nuværende URL fra indholdsmodulet
defineProps({
    modelValue: {
        type: String,
        default: ''
    }
})

// Sender den nye billed-URL tilbage til editoren
const emit = defineEmits(['update:modelValue'])

const isUploading = ref(false)
const errorMessage = ref('')

const maxFileSize = 5 * 1024 * 1024

// Uploader et billede til MongoDB gennem vores API
async function selectImage(event) {
    const input = event.target
    const file = input.files?.[0]

    if (!file) return

    errorMessage.value = ''

    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ]

    // Kontrollerer filtype og størrelse
    if (!allowedTypes.includes(file.type)) {
        errorMessage.value = 'Vælg et JPG-, PNG- eller WebP-billede.'
        input.value = ''
        return
    }

    if (file.size > maxFileSize) {
        errorMessage.value = 'Billedet må højst fylde 5 MB.'
        input.value = ''
        return
    }

    // Multipart-formular med billedfilen
    const formData = new FormData()
    formData.append('file', file)

    isUploading.value = true

    try {
        // Gemmer billedfilen i MongoDB
        const response = await $fetch('/api/admin/images', {
            method: 'POST',
            body: formData
        })

        // Billedet kan nu hentes gennem vores GET API
        const imageUrl = `/api/images/${response.imageId}`

        // Opdaterer indholdsmodulet i sideeditoren
        emit('update:modelValue', imageUrl)

    } catch (error) {
        const statusCode =
            error.statusCode ?? error.response?.status

        errorMessage.value = statusCode === 413
            ? 'Billedet er for stort.'
            : 'Billedet kunne ikke uploades.'

    } finally {
        isUploading.value = false
        input.value = ''
    }
}

// Fjerner billedet fra modulet
function removeImage() {
    emit('update:modelValue', '')
    errorMessage.value = ''
}</script>

<template>
    <div class="image-picker">

        <label class="upload-label">
            Upload billede

            <input type="file"
                   accept="image/jpeg,image/png,image/webp"
                   :disabled="isUploading"
                   @change="selectImage" />
        </label>

        <p v-if="isUploading" role="status">
            Uploader billede...
        </p>

        <MoleculesAlertMessage v-if="errorMessage"
                               variant="error">
            {{ errorMessage }}
        </MoleculesAlertMessage>

        <!-- Viser det gemte billede -->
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
