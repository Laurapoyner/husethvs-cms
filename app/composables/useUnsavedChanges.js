import { onMounted, onBeforeUnmount, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

// Bruges fra <script setup> i en side, der kan redigeres.
// Kaldes én gang under setup – ikke inde i en event-handler.
export function useUnsavedChanges(options = {}) {
    const hasChanges = ref(Boolean(options.initialDirty))
    const message = options.message ?? 'Du har ugemte ændringer. Vil du forlade siden?'

    function setDirty(value = true) {
        hasChanges.value = Boolean(value)
    }
    function markSaved() {
        hasChanges.value = false
    }

    // Nuxt-navigation mellem sider.
    onBeforeRouteLeave(() => {
        if (!hasChanges.value || import.meta.server) return true
        return window.confirm(message)
    })

    // Genindlæsning eller lukning af browserfanen.
    function onBeforeUnload(event) {
        if (!hasChanges.value) return
        event.preventDefault()
        event.returnValue = ''
    }

    onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
    onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

    return { hasChanges, setDirty, markSaved }
}
