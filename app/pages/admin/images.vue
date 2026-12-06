
<script setup>
    import {
        computed,
        nextTick,
        reactive,
        ref
    } from 'vue'

    import {
        useAdminMediaUpload,
        getImageRequestError
    } from '~/composables/useAdminMedia.js'

    import AltTextGuide from '~/components/admin/media/AltTextGuide.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    // Søgning, sideinddeling og valg af billede.
    const searchInput = ref('')
    const search = ref('')
    const page = ref(1)
    const selectedId = ref('')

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

    // Hent billeder fra eksisterende API.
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

    const images = computed(() =>
        data.value?.images ?? []
    )

    const totalPages = computed(() =>
        data.value?.totalPages ?? 0
    )

    // Brug simple værdier til knapperne.
    // Det undgår problemer med sammenligningsoperatorer
    // i Vue-template-attributterne.
    const canGoPrevious = computed(() =>
        page.value > 1
    )

    const canGoNext = computed(() =>
        page.value < totalPages.value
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

    // Billeder med manglende ALT-oplysninger.
    const warnings = computed(() =>
        images.value.filter(image =>
            image.missingDefaultAlt ||
            image.usage?.some(
                item => item.missingAlt
            )
        ).length
    )

    // Genbrug eksisterende uploadfunktion.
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

    // Kladdebrug giver en ekstra advarsel.
    const draftUsage = computed(() =>
        (selected.value?.usage ?? []).filter(
            item => item.status !== 'published'
        )
    )

    // Undgå at miste ugemte ændringer.
    function canLeaveSelection() {
        return (
            !isDirty.value ||
            window.confirm(
                'Du har ugemte ændringer. Vil du fortsætte uden at gemme?'
            )
        )
    }

    // Åbn billede til redigering.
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

    // Søg i mediebiblioteket.
    function runSearch() {
        if (!canLeaveSelection()) return

        selectedId.value = ''
        page.value = 1
        search.value = searchInput.value.trim()
    }

    // Skift side.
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
    // Alle billeder bruger den samme eksisterende
    // optimering og uploadfunktion.
    async function handleUpload(event) {
        const input = event.target

        const allFiles = Array.from(
            input.files ?? []
        )

        // Mulighed for at vælge samme fil igen.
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
                // Vis de nyeste billeder.
                selectedId.value = ''
                searchInput.value = ''
                search.value = ''
                page.value = 1

                await nextTick()
                await refresh()

                await refreshNuxtData(
                    '/api/admin/images'
                )

                // Åbn senest uploadede billede,
                // så ALT-tekst kan udfyldes.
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

            // Hvis den sidste post på en side
            // er slettet, gå én side tilbage.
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

            // Billedet kan være blevet taget
            // i brug på en offentlig side.
            await refresh()
        } finally {
            deleting.value = false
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
                <input v-model="searchInput"
                       type="search"
                       placeholder="Søg efter filnavn eller titel..."
                       aria-label="Søg efter billeder" />

                <button type="submit">
                    Søg
                </button>
            </form>
        </div>

        <!-- BESKEDER -->
        <p v-if="uploadMessage"
           class="success"
           role="status">
            {{ uploadMessage }}
        </p>

        <p v-if="uploadError"
           class="error message"
           role="alert">
            {{ uploadError }}
        </p>

        <p v-if="deleteMessage"
           class="success"
           role="status">
            {{ deleteMessage }}
        </p>

        <p v-if="deleteError"
           class="error"
           role="alert">
            {{ deleteError }}
        </p>

        <!-- OVERBLIK -->
        <p class="summary">
            {{ data?.total ?? 0 }} billeder fundet.

            <span v-if="images.length">
                {{ warnings }} billeder på denne side
                kræver gennemgang.
            </span>
        </p>

        <!-- INDLÆSNING -->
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
                    :aria-pressed="
                    image.id === selectedId
                "
                    @click="chooseImage(image)">
                <img :src="image.url"
                     :alt="image.filename"
                     loading="lazy" />

                <span class="filename">
                    {{
                        image.seo?.title ||
                        image.filename
                    }}
                </span>

                <span v-if="
                      image.usage?.some(
                      item=>
                    item.missingAlt
                    )
                    "
                    class="warning"
                    >
                    ALT mangler på en side
                </span>

                <span v-else-if="image.missingDefaultAlt"
                      class="warning">
                    Standard-ALT mangler
                </span>

                <span v-if="image.usage?.length"
                      class="usage-count">
                    Bruges {{ image.usage.length }} steder
                </span>
            </button>
        </div>

        <!-- SIDEINDDELING -->
        <nav v-if="totalPages > 1"
             class="pagination"
             aria-label="Billedsider">
            <button type="button"
                    :disabled="!canGoPrevious || status === 'pending'"
                    @click="changePage(-1)">
                Forrige
            </button>

            <span>
                Side {{ page }} af {{ totalPages }}
            </span>

            <button type="button"
                    :disabled="!canGoNext || status === 'pending'"
                    @click="changePage(1)">
                Næste
            </button>
        </nav>

        <!-- REDIGER BILLEDE -->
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

                    <!-- FÆLLES ALT-HJÆLP -->
                    <AltTextGuide />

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
                        Standard-ALT er en fælles
                        beskrivelse af billedet.
                        En side kan have sin egen
                        ALT-tekst, som redigeres
                        under sidens SEO.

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
                        {{
                            saving
                                ? 'Gemmer...'
                                : 'Gem billedoplysninger'
                        }}
                    </button>
                </form>
            </div>

            <!-- HVOR BRUGES BILLEDET? -->
            <div class="usage">
                <h3>Hvor bruges billedet?</h3>

                <p v-if="!selected.usage?.length">
                    Billedet bruges ikke på nogen
                    registreret side eller i
                    hjemmesideindstillingerne.
                </p>

                <ul v-else>
                    <li v-for="(item, index) in selected.usage"
                        :key="
                            `${item.pageId || 'settings'}-${item.type}-${index}`
                        ">
                        <span>
                            {{ item.pageTitle }}
                            ·
                            {{ item.type }}

                            ({{
                                item.status === 'published'
                                    ? 'Publiceret'
                                    : 'Kladde'
                            }})
                        </span>

                        <span v-if="item.missingAlt"
                              class="warning">
                            ALT mangler
                        </span>

                        <NuxtLink :to="item.editUrl">
                            Åbn side/indstillinger
                        </NuxtLink>

                        <NuxtLink v-if="
                                item.missingAlt &&
                                item.seoUrl
                            "
                                  :to="item.seoUrl">
                            Ret ALT-tekst
                        </NuxtLink>
                    </li>
                </ul>
            </div>

            <!-- SLET BILLEDE -->
            <div class="delete-area">
                <h3>Slet billede</h3>

                <p v-if="publishedUsage.length"
                   class="warning">
                    Billedet kan ikke slettes,
                    fordi det bruges offentligt.
                    Åbn siden ovenfor og udskift
                    billedet først.
                </p>

                <p v-else-if="draftUsage.length"
                   class="hint">
                    Billedet bruges i en kladde.
                    Ved sletning vil kladden
                    mangle billedet.
                </p>

                <p v-else
                   class="hint">
                    Billedet er ikke i brug
                    og kan slettes permanent.
                </p>

                <button type="button"
                        class="delete-button"
                        :disabled="publishedUsage.length > 0 || deleting || saving || isUploading"
                        @click="deleteImage">
                    {{
                        deleting
                            ? 'Sletter...'
                            : 'Slet billede permanent'
                    }}
                </button>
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
        flex-wrap: wrap;
        gap: 20px;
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
        color: #fff;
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

        .upload-button:focus-within {
            outline: 2px solid #2563eb;
            outline-offset: 3px;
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

    /* BILLEDOVERSIGT */
    .summary {
        font-size: 13px;
    }

    .image-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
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
            background: #fff;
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
            background: #fff;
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

    /* BILLEDREFERENCER */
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

    /* SLETNING */
    .delete-area {
        margin-top: 24px;
        padding-top: 16px;
        border-top: 1px solid var(--ui-border, #ddd);
        display: grid;
        justify-items: start;
        gap: 10px;
    }

        .delete-area h3,
        .delete-area p {
            margin: 0;
        }

    .delete-button {
        border: 1px solid #d5a5a0;
        border-radius: 9px;
        background: #fff7f6;
        color: #a72c2c;
        padding: 10px 15px;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
    }

        .delete-button:disabled {
            opacity: .45;
            cursor: not-allowed;
        }

    /* BESKEDER */
    .error {
        color: #b42318;
    }

    .success {
        color: #16703c;
    }

    .message {
        white-space: pre-line;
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
