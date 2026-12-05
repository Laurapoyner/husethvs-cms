
<script setup>
    import {
        computed,
        nextTick,
        reactive,
        ref
    } from 'vue'

    import {
        useAdminMediaUpload
    } from '~/composables/useAdminMedia.js'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Søgning og sideinddeling
    const searchInput = ref('')
    const search = ref('')
    const page = ref(1)
    const selectedId = ref('')

    // Redigerbare oplysninger om det valgte billede
    const form = reactive({
        alt: '',
        title: '',
        description: ''
    })

    const savedForm = ref('')
    const saving = ref(false)
    const saveMessage = ref('')
    const saveError = ref('')

    // Henter billeder fra det eksisterende API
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
            usage: '1'
        })),
        default: () => ({
            images: [],
            total: 0,
            totalPages: 0
        })
    })

    // Alle billeder på den aktuelle side
    const images = computed(() => {
        return data.value?.images ?? []
    })

    // Det valgte billede
    const selected = computed(() => {
        return images.value.find(
            image => image.id === selectedId.value
        )
    })

    // Er der ændringer, som ikke er gemt?
    const isDirty = computed(() => {
        return Boolean(selected.value) &&
            JSON.stringify(form) !== savedForm.value
    })

    // Antal billeder med advarsler på den aktuelle side
    const warnings = computed(() => {
        return images.value.filter(image => {
            return (
                image.missingDefaultAlt ||
                image.usage?.some(item => item.missingAlt)
            )
        }).length
    })

    // Genbruger den eksisterende upload og billedoptimering
    const {
        isUploading,
        uploadMessage,
        errorMessage: uploadError,
        uploadSingleImage
    } = useAdminMediaUpload()

    // Beskytter mod at miste ugemte ændringer
    function canLeaveSelection() {
        if (!isDirty.value) {
            return true
        }

        return window.confirm(
            'Du har ugemte ændringer. Vil du fortsætte uden at gemme?'
        )
    }

    // Åbner et billede til redigering
    function chooseImage(image) {
        if (!canLeaveSelection()) {
            return
        }

        selectedId.value = image.id

        Object.assign(form, {
            alt: image.seo?.alt ?? '',
            title: image.seo?.title ?? '',
            description: image.seo?.description ?? ''
        })

        savedForm.value = JSON.stringify(form)
        saveMessage.value = ''
        saveError.value = ''
    }

    // Søg i hele mediebiblioteket
    function runSearch() {
        if (!canLeaveSelection()) {
            return
        }

        selectedId.value = ''
        page.value = 1
        search.value = searchInput.value.trim()
    }

    // Skift mellem sider med billeder
    function changePage(direction) {
        const nextPage = page.value + direction

        if (
            nextPage < 1 ||
            nextPage > (data.value?.totalPages ?? 0)
        ) {
            return
        }

        if (!canLeaveSelection()) {
            return
        }

        selectedId.value = ''
        page.value = nextPage
    }

    // Upload et nyt billede direkte fra dashboardet
    async function handleUpload(event) {
        const input = event.target
        const file = input.files?.[0]

        if (!file) {
            return
        }

        if (!canLeaveSelection()) {
            input.value = ''
            return
        }

        try {
            // Bruger projektets eksisterende uploadfunktion
            const url = await uploadSingleImage(file)

            if (!url) {
                return
            }

            // Vis de nyeste billeder efter upload
            searchInput.value = ''
            search.value = ''
            page.value = 1
            selectedId.value = ''

            await nextTick()
            await refresh()

            // Åbn det uploadede billede til SEO-redigering
            const uploaded = images.value.find(
                image => image.url === url
            )

            if (uploaded) {
                chooseImage(uploaded)
            }
        } finally {
            input.value = ''
        }
    }

    // Gem ALT-tekst, titel og beskrivelse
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

            // Opdater den gemte version
            savedForm.value = JSON.stringify(form)

            // Hent de opdaterede billedoplysninger
            await refresh()

            saveMessage.value =
                'Billedoplysningerne er gemt.'
        } catch (requestError) {
            saveError.value =
                requestError?.data?.statusMessage ||
                'Billedoplysningerne kunne ikke gemmes.'
        } finally {
            saving.value = false
        }
    }
</script>

<template>
    <section class="media-page">

        <!-- OVERSKRIFT -->
        <header class="page-header">
            <div>
                <h1>Mediebibliotek</h1>

                <p>
                    Alle uploadede billeder samlet ét sted.
                    Upload, søg og rediger billedoplysninger.
                </p>
            </div>

            <NuxtLink to="/admin"
                      class="back-link">
                Tilbage til dashboard
            </NuxtLink>
        </header>

        <!-- UPLOAD OG SØGNING -->
        <div class="toolbar">

            <label class="upload-button"
                   :class="{ disabled: isUploading }">
                <span v-if="isUploading">
                    Uploader...
                </span>

                <span v-else>
                    + Upload billede
                </span>

                <input type="file"
                       accept="image/jpeg,image/png,image/webp"
                       :disabled="isUploading"
                       @change="handleUpload" />
            </label>

            <form class="search-form"
                  @submit.prevent="runSearch">
                <input v-model="searchInput"
                       type="search"
                       placeholder="Søg efter filnavn eller titel..."
                       aria-label="Søg efter billeder" />

                <button type="submit">
                    Søg
                </button>
            </form>
        </div>

        <!-- BESKEDER FRA UPLOAD -->
        <p v-if="uploadMessage"
           class="success"
           role="status">
            {{ uploadMessage }}
        </p>

        <p v-if="uploadError"
           class="error"
           role="alert">
            {{ uploadError }}
        </p>

        <!-- BIBLIOTEKSSTATUS -->
        <p class="summary">
            {{ data?.total ?? 0 }} billeder fundet.

            <span v-if="images.length > 0">
                {{ warnings }} billeder på denne side
                kræver gennemgang.
            </span>
        </p>

        <!-- INDLÆSNING OG FEJL -->
        <p v-if="status === 'pending'">
            Henter billeder...
        </p>

        <p v-else-if="error"
           class="error">
            Billederne kunne ikke hentes.
        </p>

        <p v-else-if="images.length === 0">
            Ingen billeder fundet.
        </p>

        <!-- BILLEDOVERSIGT -->
        <div v-else
             class="image-grid">
            <button v-for="image in images"
                    :key="image.id"
                    type="button"
                    class="image-card"
                    :class="{
                    selected: image.id === selectedId
                }"
                    :aria-pressed="image.id === selectedId"
                    @click="chooseImage(image)">
                <img :src="image.url"
                     :alt="image.filename"
                     loading="lazy" />

                <span class="filename">
                    {{ image.seo?.title || image.filename }}
                </span>

                <!-- ALT mangler på en konkret side -->
                <span v-if="image.usage?.some(item => item.missingAlt)"
                      class="warning">
                    ALT mangler på en side
                </span>

                <!-- Standard-ALT mangler i biblioteket -->
                <span v-else-if="image.missingDefaultAlt"
                      class="warning">
                    Standard-ALT mangler
                </span>

                <!-- Hvor mange steder bruges billedet? -->
                <span v-if="image.usage?.length"
                      class="usage-count">
                    Bruges {{ image.usage.length }} steder
                </span>
            </button>
        </div>

        <!-- SIDEINDDELING -->
        <nav v-if="(data?.totalPages ?? 0) > 1"
             class="pagination"
             aria-label="Billedsider">
            <button type="button"
                    :disabled="page <= 1 || status === 'pending'"
                    @click="changePage(-1)">
                Forrige
            </button>

            <span>
                Side {{ page }} af {{ data.totalPages }}
            </span>

            <button type="button"
                    :disabled="page >= data.totalPages || status === 'pending'"
                    @click="changePage(1)">
                Næste
            </button>
        </nav>

        <!-- REDIGER DET VALGTE BILLEDE -->
        <section v-if="selected"
                 class="details">
            <h2>Rediger billede</h2>

            <p class="filename-detail">
                {{ selected.filename }}
            </p>

            <div class="details-layout">

                <!-- FORHÅNDSVISNING -->
                <img :src="selected.url"
                     alt="Forhåndsvisning af valgt billede"
                     class="preview" />

                <!-- SEO-OPLYSNINGER -->
                <form class="details-form"
                      @submit.prevent="saveImage">
                    <label>
                        Standard-ALT-tekst

                        <input v-model="form.alt"
                               type="text"
                               maxlength="200"
                               placeholder="Beskriv kort, hvad billedet viser" />
                    </label>

                    <label>
                        Billedtitel

                        <input v-model="form.title"
                               type="text"
                               maxlength="120"
                               placeholder="F.eks. HUSET butik" />
                    </label>

                    <label>
                        Beskrivelse

                        <textarea v-model="form.description"
                                  rows="3"
                                  maxlength="300"
                                  placeholder="Valgfri beskrivelse"></textarea>
                    </label>

                    <p class="hint">
                        Standard-ALT er en fælles beskrivelse
                        af billedet.

                        Eksisterende sider har deres egne
                        ALT-tekster, som redigeres under
                        sidens SEO.

                        Billedtitel og beskrivelse bruges
                        i mediebiblioteket.
                    </p>

                    <p v-if="isDirty"
                       class="warning">
                        Du har ugemte ændringer.
                    </p>

                    <p v-if="saveError"
                       class="error"
                       role="alert">
                        {{ saveError }}
                    </p>

                    <p v-if="saveMessage"
                       class="success"
                       role="status">
                        {{ saveMessage }}
                    </p>

                    <button type="submit"
                            class="save-button"
                            :disabled="!isDirty || saving">
                        <span v-if="saving">
                            Gemmer...
                        </span>

                        <span v-else>
                            Gem billedoplysninger
                        </span>
                    </button>
                </form>
            </div>

            <!-- HVOR BRUGES BILLEDET? -->
            <div class="usage">
                <h3>Hvor bruges billedet?</h3>

                <p v-if="!selected.usage?.length">
                    Billedet bruges ikke i de registrerede
                    indholdsmoduler.
                </p>

                <ul v-else>
                    <li v-for="(item, index) in selected.usage"
                        :key="`${item.pageId}-${index}`">
                        <span>
                            {{ item.pageTitle }} · {{ item.type }}
                        </span>

                        <span v-if="item.missingAlt"
                              class="warning">
                            ALT mangler
                        </span>

                        <NuxtLink :to="`/admin/pages/${item.pageId}/seo`">
                            Rediger sidens SEO
                        </NuxtLink>
                    </li>
                </ul>
            </div>
        </section>
    </section>
</template>

<style scoped>
    .media-page {
        max-width: 1100px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    /* OVERSKRIFT */
    .page-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 20px;
        flex-wrap: wrap;
        margin-bottom: 24px;
    }

        .page-header h1 {
            margin: 0 0 8px;
        }

        .page-header p,
        .summary,
        .hint,
        .filename-detail {
            color: var(--ui-muted, #666);
        }

    .back-link,
    .usage a {
        color: inherit;
        text-decoration: underline;
    }

    /* UPLOAD OG SØGNING */
    .toolbar {
        display: flex;
        align-items: end;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 16px;
    }

    .upload-button,
    .search-form button,
    .save-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 44px;
        padding: 10px 18px;
        border: 0;
        border-radius: 9px;
        background: var(--color-primary, #242321);
        color: white;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
    }

    .upload-button {
        position: relative;
        overflow: hidden;
    }

        .upload-button input {
            position: absolute;
            width: 1px;
            height: 1px;
            opacity: 0;
        }

        .upload-button.disabled {
            opacity: .5;
        }

    .search-form {
        flex: 1;
        display: flex;
        gap: 8px;
        min-width: 240px;
    }

        .search-form input {
            flex: 1;
            min-width: 0;
            min-height: 44px;
            padding: 10px;
            border: 1px solid var(--ui-border, #ddd);
            border-radius: 9px;
            font: inherit;
        }

    /* OVERSIGT */
    .summary {
        font-size: 13px;
    }

    .image-grid {
        display: grid;
        grid-template-columns: repeat( auto-fill, minmax(160px, 1fr) );
        gap: 12px;
        margin: 16px 0;
    }

    .image-card {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 7px;
        padding: 9px;
        min-width: 0;
        background: var(--ui-surface, white);
        border: 2px solid var(--ui-border, #dedbd3);
        border-radius: 12px;
        text-align: left;
        color: inherit;
        cursor: pointer;
    }

        .image-card.selected {
            border-color: #2563eb;
        }

        .image-card:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 3px;
        }

        .image-card img {
            width: 100%;
            height: 130px;
            object-fit: contain;
        }

    .filename {
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
    }

    .warning {
        color: #955600;
        font-size: 12px;
    }

    .usage-count {
        color: var(--ui-muted, #666);
        font-size: 12px;
    }

    /* SIDEINDDELING */
    .pagination {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
        margin: 20px 0;
    }

        .pagination button {
            padding: 9px 14px;
            border: 1px solid var(--ui-border, #ddd);
            border-radius: 8px;
            background: white;
            color: #222;
            cursor: pointer;
        }

            .pagination button:disabled,
            .save-button:disabled {
                opacity: .5;
                cursor: not-allowed;
            }

    /* BILLEDREDAKTØR */
    .details {
        margin-top: 30px;
        padding: 24px;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 16px;
        background: var(--ui-surface, white);
    }

        .details h2 {
            margin: 0 0 5px;
        }

    .filename-detail {
        font-size: 13px;
        overflow-wrap: anywhere;
    }

    .details-layout {
        display: grid;
        grid-template-columns: minmax(150px, 260px) minmax(0, 1fr);
        gap: 24px;
    }

    .preview {
        width: 100%;
        max-height: 270px;
        object-fit: contain;
    }

    .details-form {
        display: grid;
        gap: 16px;
    }

        .details-form label {
            display: grid;
            gap: 7px;
            font-size: 13px;
            font-weight: 600;
        }

        .details-form input,
        .details-form textarea {
            width: 100%;
            box-sizing: border-box;
            padding: 11px 12px;
            border: 1px solid var(--ui-border, #ddd);
            border-radius: 8px;
            background: white;
            color: #222;
            font: inherit;
        }

    .hint {
        margin: 0;
        font-size: 12px;
        line-height: 1.5;
    }

    .save-button {
        justify-self: start;
    }

    /* BILLEDETS ANVENDELSE */
    .usage {
        margin-top: 24px;
        border-top: 1px solid var(--ui-border, #ddd);
        padding-top: 14px;
    }

        .usage ul {
            padding-left: 20px;
        }

        .usage li {
            display: flex;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 12px;
            padding: 5px 0;
        }

    /* STATUSBESKEDER */
    .error {
        color: #b42318;
    }

    .success {
        color: #16703c;
    }

    /* MOBIL */
    @media (max-width: 650px) {
        .details-layout {
            grid-template-columns: 1fr;
        }

        .details {
            padding: 16px;
        }
    }
</style>
