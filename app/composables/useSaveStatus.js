import { ref } from 'vue'

// Samler loading-, succes- og fejlstatus på redigeringssider.
// API-kaldet bliver hos siden, som kalder runSave(...).
export function useSaveStatus() {
    const isSaving = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    function clearMessages() {
        errorMessage.value = ''
        successMessage.value = ''
    }

    async function runSave(task, options = {}) {
        if (isSaving.value) return { ok: false, skipped: true }
        if (typeof task !== 'function') {
            throw new TypeError('runSave forventer en funktion.')
        }

        clearMessages()
        isSaving.value = true

        try {
            const value = await task()
            successMessage.value = options.successMessage ?? 'Ændringerne er gemt.'
            return { ok: true, value }
        } catch (error) {
            errorMessage.value = typeof options.getErrorMessage === 'function'
                ? options.getErrorMessage(error)
                : options.errorMessage ?? 'Ændringerne kunne ikke gemmes.'
            return { ok: false, error }
        } finally {
            isSaving.value = false
        }
    }

    return {
        isSaving,
        errorMessage,
        successMessage,
        clearMessages,
        runSave
    }
}
