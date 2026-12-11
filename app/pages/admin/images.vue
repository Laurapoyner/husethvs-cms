<script setup>
    import {
        computed,
        nextTick,
        reactive,
        ref,
        watch
    } from 'vue'

    import {
        useAdminMediaUpload,
        getImageRequestError
    } from '~/composables/useAdminMedia.js'

    import AltTextGuide from '~/components/admin/media/AltTextGuide.vue'
    import MediaGrid from '~/components/organisms/admin/media/MediaGrid.vue'
    import AdminStatCard from '~/components/molecules/AdminStatCard.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Søgning, sideinddeling og valg af billede.
    const searchInput = ref('')
    const search = ref('')
    const page = ref(1)
    const usageFilter = ref('all')
    const missingFilter = ref('all')
    const sortOrder = ref('newest')

    const usageOptions = [
        { value: 'all', label: 'Alle billeder' },
        { value: 'used', label: 'Billeder i brug' },
        { value: 'published', label: 'I offentlig brug' },
        { value: 'draft-only', label: 'Kun i kladder' },
        { value: 'unused', label: 'Ikke i brug' }
    ]

    const missingOptions = [
        { value: 'all', label: 'Alle oplysninger' },
        { value: 'any', label: 'Mangler oplysninger' },
        { value: 'published-alt', label: 'Mangler ALT på publiceret side' },
        { value: 'page-alt', label: 'Mangler ALT på en side' },
        { value: 'default-alt', label: 'Mangler standard-ALT' },
        { value: 'title', label: 'Mangler billedtitel' },
        { value: 'description', label: 'Mangler beskrivelse' }
    ]

    const sortOptions = [
        { value: 'newest', label: 'Nyeste først' },
        { value: 'oldest', label: 'Ældste først' },
        { value: 'filename', label: 'Filnavn A–Å' },
        { value: 'used-first', label: 'Billeder i brug først' },
        { value: 'missing-first', label: 'Mangler først' }
    ]

    const selectedId = ref('')
    const editorDialog = ref(null)

    // Oplysninger om det valgte billede.
    const form = reactive({
        alt: '',
        title: '',
        description: ''
    })

    const savedForm = ref('')
    const saving = ref(false)
    const saveMessage = ref('')
    const saveError = ref('')

    // Henter billeder fra API'et.
    const {
        data,
        status,
        error,
        refresh
    } = await useFetch('/api/admin/images', {
        query: computed(() => ({
            view: 'library',
            q: search.value,
            page: page.value,
            limit: 24,
            usage: '1',
            usageFilter: usageFilter.value,
            missingFilter: missingFilter.value,
            sort: sortOrder.value
        })),

        default: () => ({
            images: [],
            total: 0,
            totalPages: 0,
            stats: null
        })
    })

    const images = computed(() =>
        data.value?.images ?? []
    )

    const totalPages = computed(() =>
        data.value?.totalPages ?? 0
    )

    const selected = computed(() =>
        images.value.find(
            image => image.id === selectedId.value
        )
    )

    const isDirty = computed(() =>
        Boolean(selected.value) &&
        JSON.stringify(form) !== savedForm.value
    )

    // Overblik over hele mediebiblioteket.
    const stats = computed(() =>
        data.value?.stats ?? null
    )

    const overviewCards = computed(() => {
        if (!stats.value) return []

        const value = stats.value

        return [
            {
                filter: 'published-alt',
                label: 'ALT mangler på publicerede sider',
                value: value.missingPublishedAlt,
                note: `${value.missingDraftAlt} billeder mangler ALT i kladder`,
                variant: value.missingPublishedAlt
                    ? 'danger'
                    : 'success',
                icon: 'warning'
            },
            {
                filter: 'default-alt',
                label: 'Standard-ALT mangler',
                value: value.missingDefaultAlt.total,
                note: `${value.missingDefaultAlt.used} af dem er i brug`,
                variant: value.missingDefaultAlt.total
                    ? 'warning'
                    : 'success',
                icon: 'image'
            },
            {
                filter: 'title',
                label: 'Billedtitel mangler',
                value: value.missingTitle.total,
                note: `${value.missingTitle.used} af dem er i brug`,
                variant: 'info',
                icon: 'title'
            },
            {
                filter: 'description',
                label: 'Beskrivelse mangler',
                value: value.missingDescription.total,
                note: `${value.missingDescription.used} af dem er i brug`,
                variant: 'purple',
                icon: 'description'
            }
        ]
    })

    const hasFilters = computed(() =>
        usageFilter.value !== 'all' ||
        missingFilter.value !== 'all' ||
        sortOrder.value !== 'newest' ||
        Boolean(search.value || searchInput.value)
    )

    // Upload.
    const { uploadImage } = useAdminMediaUpload()

    const isUploading = ref(false)
    const uploadMessage = ref('')
    const uploadError = ref('')

    // Sletning.
    const deleting = ref(false)
    const deleteMessage = ref('')
    const deleteError = ref('')

    // Offentlig brug forhindrer sletning.
    const publishedUsage = computed(() =>
        (selected.value?.usage ?? []).filter(
            item => item.status === 'published'
        )
    )

    const draftUsage = computed(() =>
        (selected.value?.usage ?? []).filter(
            item => item.status !== 'published'
        )
    )

    // Åbner og lukker redigeringsvinduet.
    watch(selectedId, id => {
        const dialog = editorDialog.value

        if (!dialog) return

        if (id && !dialog.open) {
            dialog.showModal()
        } else if (!id && dialog.open) {
            dialog.close()
        }
    }, { flush: 'post' })

    // Kontrol af ugemte ændringer.
    function canLeaveSelection() {
        return (
            !isDirty.value ||
            window.confirm(
                'Du har ugemte ændringer. Vil du fortsætte uden at gemme?'
            )
        )
    }

    function closeEditor() {
        if (
            saving.value ||
            deleting.value ||
            isUploading.value
        ) {
            return
        }

        if (!canLeaveSelection()) return

        selectedId.value = ''
    }

    function chooseImage(image) {
        if (!canLeaveSelection()) return

        selectedId.value = image.id

        Object.assign(form, {
            alt: image.seo?.alt ?? '',
            title: image.seo?.title ?? '',
            description: image.seo?.description ?? ''
        })

        savedForm.value = JSON.stringify(form)

        saveMessage.value = ''
        saveError.value = ''
        deleteMessage.value = ''
        deleteError.value = ''
    }

    // Søgning.
    function runSearch() {
        if (!canLeaveSelection()) return

        selectedId.value = ''
        page.value = 1
        search.value = searchInput.value.trim()
    }

    // Filtrering og sortering.
    function setFilters(
        usage,
        missing,
        order,
        clearSearch = false
    ) {
        if (!canLeaveSelection()) return

        selectedId.value = ''
        usageFilter.value = usage
        missingFilter.value = missing
        sortOrder.value = order
        page.value = 1

        if (clearSearch) {
            searchInput.value = ''
            search.value = ''
        }
    }

    function showMissing(filter) {
        setFilters(
            'all',
            filter,
            'missing-first',
            true
        )
    }

    function showUsedMissing() {
        setFilters(
            'used',
            'any',
            'missing-first',
            true
        )
    }

    function resetFilters() {
        setFilters(
            'all',
            'all',
            'newest',
            true
        )
    }

    // Sideinddeling.
    function changePage(direction) {
        const nextPage = page.value + direction

        if (
            nextPage < 1 ||
            nextPage > totalPages.value
        ) {
            return
        }

        if (!canLeaveSelection()) return

        selectedId.value = ''
        page.value = nextPage
    }

    // Upload flere billeder.
    async function handleUpload(event) {
        const input = event.target

        const allFiles = Array.from(
            input.files ?? []
        )

        input.value = ''

        if (
            !allFiles.length ||
            isUploading.value ||
            !canLeaveSelection()
        ) {
            return
        }

        const files = allFiles.slice(0, 30)
        const errors = []

        let lastUrl = ''
        let uploaded = 0

        if (allFiles.length > 30) {
            errors.push(
                'Du kan højst vælge 30 billeder ad gangen.'
            )
        }

        isUploading.value = true
        uploadError.value = ''
        uploadMessage.value = ''

        try {
            for (
                let i = 0;
                i < files.length;
                i++
            ) {
                uploadMessage.value =
                    `Uploader ${i + 1} af ${files.length}: ${files[i].name}`

                try {
                    lastUrl = await uploadImage(files[i])
                    uploaded++
                } catch (requestError) {
                    errors.push(
                        `${files[i].name}: ` +
                        (
                            requestError.userMessage ||
                            getImageRequestError(requestError)
                        )
                    )
                }
            }

            if (uploaded > 0) {
                selectedId.value = ''
                searchInput.value = ''
                search.value = ''
                usageFilter.value = 'all'
                missingFilter.value = 'all'
                sortOrder.value = 'newest'
                page.value = 1

                await nextTick()
                await refresh()

                await refreshNuxtData(
                    '/api/admin/images'
                )

                const newest = images.value.find(
                    image => image.url === lastUrl
                )

                if (newest) {
                    chooseImage(newest)
                }
            }

            uploadMessage.value =
                `${uploaded} af ${files.length} billeder uploadet.`

            if (errors.length) {
                uploadError.value =
                    errors.join('\n')
            }
        } finally {
            isUploading.value = false
        }
    }

    // Gem billedets SEO-oplysninger.
    async function saveImage() {
        if (
            !selected.value ||
            !isDirty.value ||
            saving.value
        ) {
            return
        }

        saving.value = true
        saveMessage.value = ''
        saveError.value = ''

        try {
            await $fetch(
                `/api/admin/images/${selected.value.id}`,
                {
                    method: 'PATCH',
                    body: {
                        alt: form.alt,
                        title: form.title,
                        description: form.description
                    }
                }
            )

            savedForm.value =
                JSON.stringify(form)

            await refresh()

            // Tilpas sideinddelingen efter ændringer.
            if (page.value > Math.max(1, totalPages.value)) {
                page.value = Math.max(1, totalPages.value)

                await nextTick()
                await refresh()
            }

            saveMessage.value =
                'Billedoplysningerne er gemt.'

            if (!selected.value) {
                selectedId.value = ''
            }
        } catch (requestError) {
            saveError.value =
                requestError?.data?.statusMessage ||
                'Billedoplysningerne kunne ikke gemmes.'
        } finally {
            saving.value = false
        }
    }

    // Slet billede permanent.
    async function deleteImage() {
        const image = selected.value

        if (
            !image ||
            deleting.value ||
            saving.value ||
            isUploading.value
        ) {
            return
        }

        if (
            publishedUsage.value.length ||
            !canLeaveSelection()
        ) {
            return
        }

        const draftWarning =
            draftUsage.value.length
                ? (
                    `\n\nBilledet bruges i ${draftUsage.value.length} kladde(r), ` +
                    'som vil mangle billedet efter sletning.'
                )
                : ''

        const confirmed = window.confirm(
            `Vil du slette "${image.filename}" permanent?` +
            draftWarning +
            '\n\nDette kan ikke fortrydes.'
        )

        if (!confirmed) return

        deleting.value = true
        deleteMessage.value = ''
        deleteError.value = ''

        try {
            await $fetch(
                `/api/admin/images/${image.id}`,
                {
                    method: 'DELETE'
                }
            )

            selectedId.value = ''

            await refresh()

            if (
                !images.value.length &&
                page.value > 1
            ) {
                page.value--

                await nextTick()
                await refresh()
            }

            await refreshNuxtData(
                '/api/admin/images'
            )

            deleteMessage.value =
                `Billedet "${image.filename}" er slettet.`
        } catch (requestError) {
            deleteError.value =
                requestError?.data?.statusMessage ||
                'Billedet kunne ikke slettes.'

            await refresh()
        } finally {
            deleting.value = false
        }
    }
</script>

<template>
    <section class="media-page">

        <MoleculesAdminPageHeader title="Mediebibliotek"
                                  description="Alle uploadede billeder samlet ét sted. Upload, søg og rediger billedoplysninger."
                                  back-to="/admin"
                                  back-label="Gå tilbage" />

        <!-- Billedoverblik -->
        <MoleculesAdminCard v-if="stats"
                            class="media-overview"
                            title="Overblik over billeder"
                            :description="`${stats.total} billeder · ${stats.used} i brug · ${stats.published} i offentlig brug`">
            <template #actions>
                <AtomsBaseButton variant="secondary"
                                 :disabled="status === 'pending'"
                                 @click="showUsedMissing">
                    I brug og mangler oplysninger
                    ({{ stats.missingUsed }})
                </AtomsBaseButton>
            </template>

            <div class="overview-stats">

                <AdminStatCard v-for="card in overviewCards"
                               :key="card.filter"
                               :label="card.label"
                               :value="card.value"
                               :note="card.note"
                               :variant="card.variant">
                    <template #icon>

                        <svg viewBox="0 0 24 24"
                             fill="none"
                             stroke="currentColor"
                             stroke-width="1.7"
                             stroke-linecap="round"
                             stroke-linejoin="round">
                            <template v-if="card.icon === 'warning'">

                                <path d="M10.3 4.5a2 2 0 0 1 3.4 0l8 13.5A2 2 0 0 1 20 21H4a2 2 0 0 1-1.7-3Z" />

                                <path d="M12 9v4m0 4h.01" />

                            </template>

                            <template v-else-if="card.icon === 'image'">

                                <rect x="3"
                                      y="3"
                                      width="18"
                                      height="18"
                                      rx="2" />

                                <circle cx="8.5"
                                        cy="8.5"
                                        r="1.5" />

                                <path d="m21 15-5-5L5 21" />

                            </template>

                            <template v-else-if="card.icon === 'title'">

                                <path d="M4 5h16M12 5v14M8 19h8" />

                            </template>

                            <template v-else>

                                <path d="M5 5h14M5 10h14M5 15h14M5 20h8" />

                            </template>

                        </svg>

                    </template>

                    <AtomsBaseButton variant="secondary"
                                     class="overview-link"
                                     :aria-label="`Vis billeder: ${card.label}`"
                                     :disabled="status === 'pending'"
                                     @click="showMissing(card.filter)">
                        Vis billeder →
                    </AtomsBaseButton>

                </AdminStatCard>

            </div>


        </MoleculesAdminCard>

        <!-- Upload og søgning -->
        <div class="toolbar">

            <label class="upload-button"
                   :class="{ disabled: isUploading }">
                {{
                    isUploading
                        ? 'Uploader...'
                        : '+ Upload billeder'
                }}

                <input type="file"
                       accept="image/jpeg,image/png,image/webp"
                       multiple
                       :disabled="isUploading"
                       @change="handleUpload" />

            </label>

            <form class="search-form"
                  @submit.prevent="runSearch">
                <MoleculesSearchField v-model="searchInput"
                                      class="media-search"
                                      label="Søg efter billeder"
                                      placeholder="Søg efter filnavn eller titel..." />

                <AtomsBaseButton type="submit"
                                 variant="primary">
                    Søg
                </AtomsBaseButton>

            </form>

        </div>

        <!-- Filtrering og sortering -->
        <div class="media-filters">

            <MoleculesFormField id="media-usage-filter"
                                label="Anvendelse">
                <AtomsBaseSelect id="media-usage-filter"
                                 :model-value="usageFilter"
                                 :options="usageOptions"
                                 @update:model-value="setFilters(
                        $event,
                        missingFilter,
                        sortOrder
                    )" />

            </MoleculesFormField>

            <MoleculesFormField id="media-missing-filter"
                                label="Billedoplysninger">
                <AtomsBaseSelect id="media-missing-filter"
                                 :model-value="missingFilter"
                                 :options="missingOptions"
                                 @update:model-value="setFilters(
                        usageFilter,
                        $event,
                        sortOrder
                    )" />

            </MoleculesFormField>

            <MoleculesFormField id="media-sort"
                                label="Sortér efter">
                <AtomsBaseSelect id="media-sort"
                                 :model-value="sortOrder"
                                 :options="sortOptions"
                                 @update:model-value="setFilters(
                        usageFilter,
                        missingFilter,
                        $event
                    )" />

            </MoleculesFormField>

            <AtomsBaseButton variant="secondary"
                             :disabled="!hasFilters"
                             @click="resetFilters">
                Vis alle
            </AtomsBaseButton>

        </div>

        <!-- Feedback -->
        <div class="feedback">

            <MoleculesAlertMessage v-if="uploadMessage"
                                   :variant="isUploading ? 'info' : 'success'">
                {{ uploadMessage }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="uploadError"
                                   class="message"
                                   variant="error">
                {{ uploadError }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="saveMessage && !selectedId"
                                   variant="success">
                {{ saveMessage }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="deleteMessage"
                                   variant="success">
                {{ deleteMessage }}
            </MoleculesAlertMessage>

            <MoleculesAlertMessage v-if="deleteError && !selectedId"
                                   variant="error">
                {{ deleteError }}
            </MoleculesAlertMessage>

        </div>

        <!-- Søgeresultat -->
        <p v-if="status !== 'pending' && !error"
           class="summary"
           aria-live="polite">
            {{ data?.total ?? 0 }} billeder fundet
            <template v-if="stats">
                af {{ stats.total }} i alt
            </template>.
        </p>

        <p v-if="status === 'pending'">
            Henter billeder...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Billederne kunne ikke hentes.
        </MoleculesAlertMessage>

        <!-- Billedoversigt -->
        <MediaGrid v-else
                   class="image-grid"
                   :images="images"
                   :selected-ids="selectedId ? [selectedId] : []"
                   variant="library"
                   @select="chooseImage" />

        <!-- Sideinddeling -->
        <MoleculesMediaPagination class="pagination"
                                  :page="page"
                                  :total-pages="totalPages"
                                  :disabled="status === 'pending'"
                                  @update:page="changePage($event - page)" />

        <!-- Redigeringsvindue -->
        <dialog ref="editorDialog"
                class="editor-dialog"
                aria-labelledby="image-editor-title"
                @cancel.prevent="closeEditor">
            <div class="editor-shell">

                <header class="editor-header">

                    <div class="editor-heading">

                        <h2 id="image-editor-title">
                            Rediger billede
                        </h2>

                        <p v-if="selected">
                            {{ selected.filename }}
                        </p>

                    </div>

                    <button type="button"
                            class="close-button"
                            aria-label="Luk billedredigering"
                            :disabled="saving || deleting || isUploading"
                            autofocus
                            @click="closeEditor">
                        <svg viewBox="0 0 24 24"
                             fill="none"
                             stroke="currentColor"
                             stroke-width="1.8"
                             stroke-linecap="round"
                             aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>

                    </button>

                </header>

                <form v-if="selected"
                      class="image-editor"
                      @submit.prevent="saveImage">
                    <div class="editor-body">

                        <!-- Billede og oplysninger -->
                        <div class="details-layout">

                            <div class="preview-area">

                                <img :src="selected.url"
                                     alt="Forhåndsvisning af valgt billede"
                                     class="preview" />

                            </div>

                            <fieldset class="details-form"
                                      :disabled="saving || deleting">
                                <MoleculesFormField id="image-alt"
                                                    label="Standard-ALT-tekst">
                                    <AtomsBaseInput id="image-alt"
                                                    v-model="form.alt"
                                                    maxlength="200"
                                                    placeholder="Beskriv kort, hvad billedet viser" />

                                </MoleculesFormField>

                                <AltTextGuide />

                                <MoleculesFormField id="image-title"
                                                    label="Billedtitel">
                                    <AtomsBaseInput id="image-title"
                                                    v-model="form.title"
                                                    maxlength="120"
                                                    placeholder="F.eks. butikkens facade" />

                                </MoleculesFormField>

                                <MoleculesFormField id="image-description"
                                                    label="Beskrivelse">
                                    <AtomsBaseTextarea id="image-description"
                                                       v-model="form.description"
                                                       rows="3"
                                                       maxlength="300"
                                                       placeholder="Valgfri beskrivelse" />

                                </MoleculesFormField>

                                <p class="hint">
                                    Standard-ALT bruges som fælles
                                    billedbeskrivelse. En sides egen
                                    ALT-tekst redigeres under sidens SEO.
                                </p>

                            </fieldset>

                        </div>

                        <!-- Billedreferencer -->
                        <details class="usage">

                            <summary>

                                <span>
                                    Hvor bruges billedet?
                                </span>

                                <span class="usage-count">

                                    {{ selected.usage?.length ?? 0 }}

                                    {{
                                        selected.usage?.length === 1
                                            ? 'sted'
                                            : 'steder'
                                    }}

                                </span>

                                <svg viewBox="0 0 24 24"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.8"
                                     stroke-linecap="round"
                                     stroke-linejoin="round"
                                     aria-hidden="true">
                                    <path d="m6 9 6 6 6-6" />
                                </svg>

                            </summary>

                            <div class="usage-content">

                                <p v-if="!selected.usage?.length"
                                   class="hint">
                                    Billedet bruges ikke på nogen
                                    registreret side eller i
                                    hjemmesideindstillingerne.
                                </p>

                                <ul v-else>

                                    <li v-for="(item, index) in selected.usage"
                                        :key="`${item.pageId || 'settings'}-${item.type}-${index}`">
                                        <div class="usage-description">

                                            <strong>
                                                {{ item.pageTitle }}
                                            </strong>

                                            <span class="hint">

                                                {{ item.type }}

                                                ·

                                                {{
                                                    item.status === 'published'
                                                        ? 'Publiceret'
                                                        : 'Kladde'
                                                }}

                                            </span>

                                            <span v-if="item.missingAlt"
                                                  class="warning">
                                                ALT mangler
                                            </span>

                                        </div>

                                        <div class="usage-links">

                                            <NuxtLink :to="item.editUrl">
                                                Åbn side/indstillinger
                                            </NuxtLink>

                                            <NuxtLink v-if="item.missingAlt && item.seoUrl"
                                                      :to="item.seoUrl">
                                                Ret ALT-tekst
                                            </NuxtLink>

                                        </div>

                                    </li>

                                </ul>

                            </div>

                        </details>

                        <!-- Sletning -->
                        <div class="delete-area">

                            <button type="button"
                                    class="delete-link"
                                    :disabled="
                                    publishedUsage.length>
                                0 ||
                                deleting ||
                                saving ||
                                isUploading
                                "
                                @click="deleteImage"
                                >
                                <svg viewBox="0 0 24 24"
                                     fill="none"
                                     stroke="currentColor"
                                     stroke-width="1.7"
                                     stroke-linecap="round"
                                     stroke-linejoin="round"
                                     aria-hidden="true">
                                    <path d="M3 6h18" />

                                    <path d="M8 6V3h8v3" />

                                    <path d="m5 6 1 15h12l1-15" />

                                    <path d="M10 10v7M14 10v7" />

                                </svg>

                                {{
                                    deleting
                                        ? 'Sletter...'
                                        : 'Slet billede'
                                }}

                            </button>

                            <p v-if="publishedUsage.length"
                               class="hint">
                                Billedet kan ikke slettes,
                                fordi det bruges offentligt.
                                Udskift billedet på siden først.
                            </p>

                            <p v-else-if="draftUsage.length"
                               class="hint">
                                Billedet bruges i en kladde.
                                Ved sletning vil kladden
                                mangle billedet.
                            </p>

                            <MoleculesAlertMessage v-if="deleteError"
                                                   variant="error">
                                {{ deleteError }}
                            </MoleculesAlertMessage>

                        </div>

                    </div>

                    <!-- Gemmehandlinger -->
                    <MoleculesAdminFormActions class="editor-actions"
                                               :saving="saving"
                                               :disabled="!isDirty || deleting"
                                               :dirty="isDirty"
                                               :saved="!!saveMessage && !saveError"
                                               sticky>
                        <template v-if="saveError"
                                  #feedback>
                            <MoleculesAlertMessage variant="error">

                                {{ saveError }}

                            </MoleculesAlertMessage>

                        </template>

                    </MoleculesAdminFormActions>

                </form>

            </div>

        </dialog>

    </section>
</template>

<style scoped>
    .media-page {
        max-width: 1100px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    /* Billedoverblik */

    .media-overview {
        margin-bottom: 24px;
    }

    .overview-stats {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
    }

        .overview-stats :deep(.admin-stat) {
            justify-content: flex-start;
        }

        .overview-stats :deep(.admin-stat__icon) {
            width: 40px;
            height: 40px;
            border-radius: 12px;
        }

        .overview-stats :deep(.admin-stat__icon svg) {
            width: 22px;
            height: 22px;
        }

        .overview-stats :deep(.admin-stat__main) {
            gap: 10px;
            align-items: flex-start;
        }

        .overview-stats :deep(.admin-stat__extra) {
            margin-top: auto;
        }

    .overview-link {
        width: 100%;
        padding: 8px;
        font-size: 12px;
    }


    /* Filtrering */

    .media-filters {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
        align-items: end;
        gap: 12px;
        margin-bottom: 16px;
    }

    @media (max-width: 950px) {
        .overview-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .media-filters {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }

    @media (max-width: 500px) {
        .overview-stats,
        .media-filters {
            grid-template-columns: 1fr;
        }
    }

    /* Upload og søgning */

    .toolbar {
        display: flex;
        align-items: end;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 16px;
    }

    .upload-button {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        min-height: 44px;
        padding: 10px 18px;
        border: 0;
        border-radius: var(--huset-radius-control, 14px);
        background: var(--color-primary, #242321);
        color: #fff;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
        box-sizing: border-box;
    }

        .upload-button input {
            position: absolute;
            width: 1px;
            height: 1px;
            opacity: 0;
        }

        .upload-button:focus-within {
            outline: 2px solid var(--ui-focus, #2563eb);
            outline-offset: 3px;
        }

        .upload-button.disabled {
            opacity: .5;
            cursor: not-allowed;
        }

    .search-form {
        display: flex;
        flex: 1;
        gap: 8px;
        min-width: min(240px, 100%);
    }

    .media-search {
        flex: 1;
        min-width: 0;
    }

    /* Feedback */

    .feedback {
        display: grid;
        gap: 8px;
    }

        .feedback:empty {
            display: none;
        }

    .message {
        white-space: pre-line;
    }

    /* Billedoversigt */

    .summary {
        color: var(--ui-muted, #666);
        font-size: 13px;
    }

    .image-grid {
        margin: 16px 0;
    }

    .pagination {
        margin: 20px 0;
    }

    /* Redigeringsvindue */

    .editor-dialog {
        width: min(820px, calc(100% - 32px));
        max-width: none;
        max-height: calc(100dvh - 32px);
        margin: auto;
        padding: 0;
        overflow: hidden;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 22px;
        background: var(--huset-surface, #fff);
        color: var(--huset-text, #191919);
        box-shadow: 0 20px 80px rgba(25, 25, 25, .16);
        box-sizing: border-box;
    }

        .editor-dialog::backdrop {
            background: rgba(25, 25, 25, .32);
            backdrop-filter: blur(4px);
        }

    .editor-shell {
        display: flex;
        flex-direction: column;
        max-height: calc(100dvh - 34px);
        min-height: 0;
    }

    .editor-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-shrink: 0;
        padding: 22px 24px;
        border-bottom: 1px solid var(--huset-border, #dedbd3);
    }

    .editor-heading {
        min-width: 0;
    }

        .editor-heading h2 {
            margin: 0 0 5px;
            font-size: 23px;
            font-weight: 800;
        }

        .editor-heading p {
            margin: 0;
            color: var(--huset-muted, #72706a);
            font-size: 13px;
            overflow-wrap: anywhere;
        }

    .close-button {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 11px;
        background: white;
        color: var(--huset-text, #191919);
        cursor: pointer;
    }

        .close-button svg {
            width: 19px;
            height: 19px;
        }

        .close-button:not(:disabled):hover {
            background: var(--huset-bg, #f6f4ef);
        }

        .close-button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }

        .close-button:focus-visible,
        .delete-link:focus-visible {
            outline: 2px solid var(--ui-focus, #242321);
            outline-offset: 3px;
        }

    /* Formular */

    .image-editor {
        display: flex;
        flex-direction: column;
        min-height: 0;
    }

    .editor-body {
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 22px 24px;
    }

    .details-layout {
        display: grid;
        grid-template-columns: minmax(0, 230px) minmax(0, 1fr);
        align-items: start;
        gap: 24px;
    }

    .preview-area {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 180px;
        padding: 14px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 14px;
        background: var(--huset-bg, #f6f4ef);
    }

    .preview {
        display: block;
        width: 100%;
        max-height: 230px;
        object-fit: contain;
        border-radius: 8px;
    }

    .details-form {
        display: grid;
        gap: 12px;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
    }

    .hint {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
        line-height: 1.5;
    }

    .warning {
        color: #955600;
        font-size: 12px;
    }

    /* Billedreferencer */

    .usage {
        margin-top: 20px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 13px;
        background: var(--huset-bg, #f6f4ef);
    }

        .usage summary {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 13px 15px;
            list-style: none;
            cursor: pointer;
            font-size: 13px;
            font-weight: 650;
        }

            .usage summary::-webkit-details-marker {
                display: none;
            }

            .usage summary svg {
                width: 16px;
                height: 16px;
                flex-shrink: 0;
                transition: transform .15s ease;
            }

        .usage[open] summary svg {
            transform: rotate(180deg);
        }

    .usage-count {
        margin-left: auto;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
        font-weight: 400;
    }

    .usage-content {
        padding: 0 15px 15px;
    }

    .usage ul {
        display: grid;
        gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .usage li {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 12px 0;
        border-top: 1px solid var(--huset-border, #dedbd3);
    }

    .usage-description {
        display: grid;
        gap: 4px;
        font-size: 13px;
    }

    .usage-links {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
    }

        .usage-links a {
            color: var(--huset-text, #191919);
            font-size: 12px;
            text-decoration: underline;
            text-underline-offset: 3px;
        }

    /* Sletning */

    .delete-area {
        display: grid;
        justify-items: start;
        gap: 7px;
        margin-top: 18px;
    }

    .delete-link {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 36px;
        padding: 6px 0;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: #a72c2c;
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
    }

        .delete-link svg {
            width: 17px;
            height: 17px;
        }

        .delete-link:not(:disabled):hover {
            color: #822222;
            text-decoration: underline;
            text-underline-offset: 4px;
        }

        .delete-link:disabled {
            color: var(--huset-muted, #72706a);
            opacity: .5;
            cursor: not-allowed;
        }

    /* Gemmebjælke */

    .editor-actions {
        flex-shrink: 0;
        margin: 0 24px 20px;
    }

    /* Responsivt layout */

    @media (max-width: 650px) {
        .search-form {
            flex-basis: 100%;
        }

        .editor-dialog {
            width: calc(100% - 20px);
            max-height: calc(100dvh - 20px);
            border-radius: 17px;
        }

        .editor-shell {
            max-height: calc(100dvh - 22px);
        }

        .editor-header {
            padding: 16px;
        }

        .editor-heading h2 {
            font-size: 20px;
        }

        .editor-body {
            padding: 16px;
        }

        .details-layout {
            grid-template-columns: 1fr;
            gap: 16px;
        }

        .preview-area {
            min-height: 100px;
        }

        .preview {
            max-height: 140px;
        }

        .editor-actions {
            margin: 0 12px 12px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .usage summary svg {
            transition: none;
        }
    }
</style>