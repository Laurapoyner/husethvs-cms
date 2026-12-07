
<script setup>
    import AdminMediaLibrary from '~/components/admin/media/MediaLibrary.vue'
    import { useAdminMediaUpload } from '~/composables/useAdminMedia.js'

    defineProps({
        modelValue: {
            type: String,
            default: ''
        },
        alignedPreview: {
            type: Boolean,
            default: false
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

    // Fjerner billedets tilknytning.
    function removeImage() {
        if (isUploading.value) return

        emit('update:modelValue', '')
        clearMessages()
    }
</script>

<template>
    <div class="image-picker"
         :class="{ 'image-picker--aligned': alignedPreview }">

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
                               class="upload-error"
                               variant="error">

            {{ errorMessage }}

        </MoleculesAlertMessage>

        <div v-if="modelValue || alignedPreview"
             class="image-preview">

            <div class="image-preview__area">

                <img v-if="modelValue"
                     :src="modelValue"
                     alt="Forhåndsvisning af valgt billede" />

                <span v-else class="image-placeholder">
                    Intet billede valgt
                </span>

            </div>

            <AtomsBaseButton variant="secondary"
                             type="button"
                             :disabled="isUploading || !modelValue"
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
        min-width: 0;
    }

    .upload-section,
    .library-section {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
    }

    .upload-label {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-weight: 500;
    }

        .upload-label input {
            width: 100%;
            min-width: 0;
            font: inherit;
            font-size: 13px;
            color: var(--huset-muted, #72706a);
        }

            .upload-label input::file-selector-button {
                min-height: 44px;
                margin-right: 12px;
                padding: 10px 16px;
                border: 1px solid var(--huset-border, #dedbd3);
                border-radius: var(--huset-radius-control, 14px);
                background: var(--huset-surface, #fff);
                color: var(--huset-text, #191919);
                font: inherit;
                font-weight: 650;
                cursor: pointer;
                transition: background .15s ease;
            }

            .upload-label input:not(:disabled)::file-selector-button:hover {
                background: var(--huset-soft, #eeece6);
            }

            .upload-label input:disabled::file-selector-button {
                opacity: .5;
                cursor: not-allowed;
            }

            .upload-label input:focus-visible {
                outline: 2px solid var(--ui-focus, #242321);
                outline-offset: 3px;
                border-radius: 6px;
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
        line-height: 1.5;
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
        min-width: 0;
    }

    .image-preview__area {
        width: 100%;
        max-width: 300px;
    }

    .image-preview img {
        display: block;
        width: 100%;
        max-width: 300px;
        max-height: 200px;
        object-fit: contain;
        border-radius: var(--ui-radius-md, 8px);
    }

    /* Ensartede billedområder til logo og favicon. */

    .image-picker--aligned .image-preview {
        order: 1;
    }

    .image-picker--aligned .image-preview__area {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 200px;
        max-width: none;
        padding: 16px;
        background: var(--huset-bg, #f6f4ef);
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: var(--huset-radius-control, 14px);
    }

    .image-picker--aligned .image-preview img {
        width: 100%;
        height: 100%;
        max-width: 300px;
        max-height: 100%;
        object-fit: contain;
    }

    .image-placeholder {
        color: var(--huset-muted, #72706a);
        font-size: 13px;
    }

    .image-picker--aligned .upload-status,
    .image-picker--aligned .upload-error {
        order: 2;
    }
</style>
