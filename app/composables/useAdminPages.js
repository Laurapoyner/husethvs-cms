
import { ref, watch, nextTick } from 'vue'

// STANDARDVÆRDIER TIL MODULER

const sectionLabels = {
    hero: 'Hero',
    imageText: 'Billede og tekst',
    text: 'Tekst',
    openingHours: 'Åbningstider',
    contact: 'Kontaktoplysninger',
    gallery: 'Billedgalleri'
}

const defaultTitles = {
    openingHours: 'Åbningstider',
    contact: 'Kontakt os',
    gallery: 'Billedgalleri'
}

function createDefaultHours() {
    const days = [
        'Mandag',
        'Tirsdag',
        'Onsdag',
        'Torsdag',
        'Fredag',
        'Lørdag',
        'Søndag'
    ]

    return days.map(name => ({
        name,
        open: '10:00',
        close: '17:00',
        closed: name === 'Søndag'
    }))
}

function createDefaultContact() {
    return {
        storeName: '',
        address: '',
        postalCode: '',
        city: '',
        phone: '',
        email: ''
    }
}

function createDefaultImageSettings() {
    return {
        desktop: {
            x: 50,
            y: 50,
            zoom: 100
        },
        mobile: null
    }
}

// ========================================
// KLARGØRING AF MODULDATA
// ========================================

function normalizeGalleryImages(images) {
    if (!Array.isArray(images)) return []

    return images.map(image => {
        if (typeof image === 'string') {
            return {
                id: crypto.randomUUID(),
                url: image,
                alt: ''
            }
        }

        return {
            id: image.id || crypto.randomUUID(),
            url: image.url ?? '',
            alt: image.alt ?? ''
        }
    })
}

function normalizeImageSettings(settings) {
    const defaults = createDefaultImageSettings()

    return {
        desktop: {
            ...defaults.desktop,
            ...(settings?.desktop ?? {})
        },
        mobile: settings?.mobile
            ? {
                ...defaults.desktop,
                ...settings.mobile
            }
            : null
    }
}

function normalizeSection(section) {
    const result = {
        ...section,
        title: section.title ?? '',
        text: section.text ?? '',
        image: section.image ?? '',
        imagePosition: section.imagePosition ?? 'left'
    }

    // Hero og billede/tekst
    if (
        section.type === 'hero' ||
        section.type === 'imageText'
    ) {
        result.imageSettings = normalizeImageSettings(
            section.imageSettings
        )
    }

    // Åbningstider
    if (section.type === 'openingHours') {
        result.hours = section.hours ?? createDefaultHours()
    }

    // Kontakt
    if (section.type === 'contact') {
        result.contact = {
            ...createDefaultContact(),
            ...(section.contact ?? {})
        }
    }

    // Billedgalleri
    if (section.type === 'gallery') {
        result.images = normalizeGalleryImages(section.images)
        result.galleryLayout =
            section.galleryLayout ?? 'grid'
        result.galleryColumns =
            section.galleryColumns ?? 3
    }

    // Eksisterende designvalg bevares
    if (section.design) {
        result.design = {
            ...section.design
        }
    }

    return result
}

// ========================================
// FÆLLES SIDEEDITOR
// ========================================

export async function useAdminPageEditor(pageId) {

    // Henter siden fra det eksisterende API
    const {
        data: page,
        status,
        error
    } = await useFetch(`/api/admin/pages/${pageId}`)

    // Sideoplysninger
    const title = ref('')
    const slug = ref('')
    const showInNavigation = ref(false)

    // Indholdsmoduler
    const sections = ref([])
    const expandedSections = ref([])
    const selectedSectionId = ref(null)

    // Gemning og beskeder
    const isSaving = ref(false)
    const hasUnsavedChanges = ref(false)
    const errorMessage = ref('')
    const successMessage = ref('')

    // ====================================
    // INDLÆSNING
    // ====================================

    watch(page, newPage => {
        if (!newPage) return

        title.value = newPage.title ?? ''
        slug.value = newPage.slug ?? ''
        showInNavigation.value =
            newPage.showInNavigation ?? false

        sections.value = (newPage.sections ?? [])
            .map(normalizeSection)

        expandedSections.value = []
        selectedSectionId.value = null
        hasUnsavedChanges.value = false

        errorMessage.value = ''
        successMessage.value = ''
    }, { immediate: true })

    // Registrerer ændringer i editoren
    watch(
        [title, slug, showInNavigation, sections],
        () => {
            hasUnsavedChanges.value = true
            successMessage.value = ''
        },
        { deep: true }
    )

    // ====================================
    // MODULHÅNDTERING
    // ====================================

    function getSectionLabel(type) {
        return sectionLabels[type] ?? type
    }

    function isSectionExpanded(id) {
        return expandedSections.value.includes(id)
    }

    function toggleSection(id) {
        if (isSectionExpanded(id)) {
            expandedSections.value =
                expandedSections.value.filter(
                    value => value !== id
                )
        } else {
            expandedSections.value.push(id)
        }

        selectedSectionId.value = id
    }

    // Åbner modulet fra live preview
    function selectPreviewSection(id) {
        selectedSectionId.value = id

        if (!isSectionExpanded(id)) {
            expandedSections.value.push(id)
        }

        nextTick(() => {
            document.getElementById(
                `editor-section-${id}`
            )?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            })
        })
    }

    // Tilføjer et nyt modul
    function handleSectionSelect(type) {
        if (sections.value.length >= 50) {
            errorMessage.value =
                'En side kan højst indeholde 50 moduler.'
            return
        }

        if (!sectionLabels[type]) {
            errorMessage.value =
                'Ukendt modultype.'
            return
        }

        const newSection = normalizeSection({
            id: crypto.randomUUID(),
            type,
            title: defaultTitles[type] ?? '',
            text: '',
            image: '',
            imagePosition: 'left'
        })

        sections.value.push(newSection)

        expandedSections.value.push(newSection.id)
        selectedSectionId.value = newSection.id

        errorMessage.value = ''
    }

    // Sletter et modul
    function removeSection(id) {
        sections.value = sections.value.filter(
            section => section.id !== id
        )

        expandedSections.value =
            expandedSections.value.filter(
                value => value !== id
            )

        if (selectedSectionId.value === id) {
            selectedSectionId.value = null
        }
    }

    // Flytter et modul op eller ned
    function moveSection(index, direction) {
        const target = index + direction

        if (
            target < 0 ||
            target >= sections.value.length
        ) {
            return
        }

        const moved = sections.value[index]

        sections.value.splice(index, 1)
        sections.value.splice(target, 0, moved)
    }

    // Bruges ved drag-and-drop
    function handleReorder() {
        hasUnsavedChanges.value = true
        successMessage.value = ''
    }

    // ====================================
    // GEMNING
    // ====================================

    async function savePage() {
        if (isSaving.value) return

        isSaving.value = true
        errorMessage.value = ''
        successMessage.value = ''

        try {
            await $fetch(
                `/api/admin/pages/${pageId}`,
                {
                    method: 'PATCH',
                    body: {
                        title: title.value,
                        slug: slug.value,
                        showInNavigation:
                            showInNavigation.value,
                        sections: sections.value
                    }
                }
            )

            hasUnsavedChanges.value = false
            successMessage.value =
                'Siden er gemt!'

        } catch (error) {
            const statusCode =
                error.statusCode ??
                error.response?.status

            errorMessage.value =
                statusCode === 409
                    ? 'Denne URL bruges allerede.'
                    : error.data?.statusMessage ||
                    'Siden kunne ikke gemmes.'

        } finally {
            isSaving.value = false
        }
    }

    // Export
  

    return {
        page,
        status,
        error,

        title,
        slug,
        showInNavigation,

        sections,
        expandedSections,
        selectedSectionId,

        isSaving,
        hasUnsavedChanges,
        errorMessage,
        successMessage,

        getSectionLabel,
        isSectionExpanded,
        toggleSection,
        selectPreviewSection,

        handleSectionSelect,
        removeSection,
        moveSection,
        handleReorder,

        savePage
    }
}
