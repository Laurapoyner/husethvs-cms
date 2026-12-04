
import { ref } from 'vue'

const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
]

const maxOriginalSize = 20 * 1024 * 1024
const maxUploadSize = 5 * 1024 * 1024
const maxDimension = 1920

// Kontrollerer billedet før upload.
export function getImageFileError(file) {
    if (!file) {
        return 'Vælg et billede.'
    }

    if (!allowedTypes.includes(file.type)) {
        return `"${file.name}" har et ugyldigt format. Brug JPG, PNG eller WebP.`
    }

    if (file.size === 0) {
        return `"${file.name}" er tom. Vælg et andet billede.`
    }

    if (file.size > maxOriginalSize) {
        return `"${file.name}" er for stort. Originalbilleder må højst fylde 20 MB.`
    }

    return ''
}

// Oversætter API-fejl til forståelige beskeder.
export function getImageRequestError(error) {
    const status =
        error?.statusCode ??
        error?.response?.status ??
        error?.status

    if (status === 413) {
        return 'Billedet er for stort til serveren.'
    }

    if (status === 400 || status === 415) {
        return 'Serveren afviste billedformatet. Brug JPG, PNG eller WebP.'
    }

    if (status === 401 || status === 403) {
        return 'Din adgang er udløbet, eller du mangler tilladelse. Log ind igen.'
    }

    if (status === 429) {
        return 'For mange uploads på én gang. Prøv igen senere.'
    }

    if (status >= 500) {
        return 'Serveren kunne ikke gemme billedet. Prøv igen.'
    }

    if (error?.message === 'IMAGE_OPTIMIZATION_FAILED') {
        return 'Billedet kunne ikke behandles. Prøv at gemme det som JPG eller PNG først.'
    }

    if (error?.message === 'IMAGE_COMPRESSION_FAILED') {
        return 'Billedet kunne ikke komprimeres til under 5 MB.'
    }

    if (error?.message === 'INVALID_UPLOAD_RESPONSE') {
        return 'Upload blev ikke bekræftet af serveren. Prøv igen.'
    }

    return 'Billedet kunne ikke uploades. Kontrollér forbindelsen og prøv igen.'
}

// Komprimerer og konverterer billedet til WebP.
async function optimizeImage(file) {
    let bitmap

    try {
        bitmap = await createImageBitmap(file)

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
            throw new Error('IMAGE_OPTIMIZATION_FAILED')
        }

        for (let attempt = 0; attempt < 5; attempt++) {
            canvas.width = width
            canvas.height = height

            context.clearRect(0, 0, width, height)
            context.drawImage(
                bitmap,
                0,
                0,
                width,
                height
            )

            const quality = Math.max(
                0.5,
                0.85 - attempt * 0.1
            )

            const blob = await new Promise(resolve => {
                canvas.toBlob(
                    resolve,
                    'image/webp',
                    quality
                )
            })

            if (!blob || blob.type !== 'image/webp') {
                throw new Error('IMAGE_OPTIMIZATION_FAILED')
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

        throw new Error('IMAGE_COMPRESSION_FAILED')

    } catch (error) {
        if (
            error?.message === 'IMAGE_COMPRESSION_FAILED' ||
            error?.message === 'IMAGE_OPTIMIZATION_FAILED'
        ) {
            throw error
        }

        throw new Error('IMAGE_OPTIMIZATION_FAILED')

    } finally {
        bitmap?.close()
    }
}

// Fælles composable til alle billedvælgere.
export function useAdminMediaUpload() {
    const isUploading = ref(false)
    const uploadMessage = ref('')
    const errorMessage = ref('')

    function clearMessages() {
        errorMessage.value = ''
        uploadMessage.value = ''
    }

    // Upload ét billede og returner URL'en.
    async function uploadImage(file) {
        const validationError = getImageFileError(file)

        if (validationError) {
            const error = new Error(validationError)
            error.userMessage = validationError
            throw error
        }

        uploadMessage.value = 'Optimerer billede...'

        const optimizedFile = await optimizeImage(file)

        const formData = new FormData()
        formData.append('file', optimizedFile)

        uploadMessage.value = 'Uploader billede...'

        const response = await $fetch('/api/admin/images', {
            method: 'POST',
            body: formData
        })

        if (!response?.imageId) {
            throw new Error('INVALID_UPLOAD_RESPONSE')
        }

        return `/api/images/${response.imageId}`
    }

    // Bruges, når man uploader ét billede.
    async function uploadSingleImage(file) {
        if (isUploading.value) return null

        clearMessages()
        isUploading.value = true

        try {
            const url = await uploadImage(file)

            uploadMessage.value = 'Billedet er uploadet!'

            // Genindlæs medier, hvis mediebiblioteket
            // allerede har en aktiv liste.
            try {
                await refreshNuxtData('/api/admin/images')
            } catch (refreshError) {
                console.warn(
                    'Mediebiblioteket kunne ikke opdateres:',
                    refreshError
                )
            }

            return url

        } catch (error) {
            errorMessage.value =
                error.userMessage ||
                getImageRequestError(error)

            uploadMessage.value = ''
            return null

        } finally {
            isUploading.value = false
        }
    }

    return {
        isUploading,
        uploadMessage,
        errorMessage,
        clearMessages,
        uploadImage,
        uploadSingleImage
    }
}
