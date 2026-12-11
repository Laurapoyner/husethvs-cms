<script setup>
    import { computed, ref, watch } from 'vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })

    const {
        data: pages,
        pending,
        error,
        refresh
    } = await useFetch('/api/admin/pages', {
        default: () => []
    })

    const items = ref([])
    const savedOrder = ref('')
    const saving = ref(false)
    const saved = ref(false)
    const saveError = ref('')

    // Sider, der indgår i navigationen
    const navigationPages = computed(() =>
        pages.value
            .filter(page =>
                page.status === 'published' &&
                page.showInNavigation === true &&
                page.slug &&
                page.slug !== 'forside'
            )
            .sort((a, b) => {
                const first = Number.isInteger(a.navigationOrder)
                    ? a.navigationOrder
                    : Number.MAX_SAFE_INTEGER

                const second = Number.isInteger(b.navigationOrder)
                    ? b.navigationOrder
                    : Number.MAX_SAFE_INTEGER

                return first - second
            })
    )

    function getOrder() {
        return items.value.map(page => String(page._id))
    }

    function loadOrder() {
        items.value = [...navigationPages.value]
        savedOrder.value = JSON.stringify(getOrder())
    }

    watch(navigationPages, loadOrder, {
        immediate: true
    })

    const isDirty = computed(() =>
        JSON.stringify(getOrder()) !== savedOrder.value
    )

    // Ændrer rækkefølgen af menupunkterne
    function moveItem(from, to) {
        if (
            saving.value ||
            from === to ||
            from < 0 ||
            to < 0 ||
            from >= items.value.length ||
            to >= items.value.length
        ) {
            return
        }

        const reordered = [...items.value]
        const [item] = reordered.splice(from, 1)

        reordered.splice(to, 0, item)

        items.value = reordered
        saved.value = false
        saveError.value = ''
    }

    function resetOrder() {
        loadOrder()
        saved.value = false
        saveError.value = ''
    }

    // Gemmer navigationens rækkefølge
    async function saveNavigation() {
        if (!isDirty.value || saving.value) return

        saving.value = true
        saved.value = false
        saveError.value = ''

        try {
            await $fetch('/api/admin/navigation', {
                method: 'PATCH',
                body: {
                    ids: getOrder()
                }
            })

            savedOrder.value = JSON.stringify(getOrder())
            saved.value = true

            await refresh()
            await refreshNuxtData('/api/navigation')

        } catch (requestError) {
            saveError.value =
                requestError?.data?.statusMessage ||
                'Rækkefølgen kunne ikke gemmes.'
        } finally {
            saving.value = false
        }
    }

    // Kontrol af ugemte ændringer
    onBeforeRouteLeave(() => {
        if (!isDirty.value) return true

        return window.confirm(
            'Du har ugemte ændringer. Vil du fortsætte uden at gemme?'
        )
    })
</script>

<template>
    <section class="navigation-page">

        <MoleculesAdminPageHeader title="Menubar"
                                  description="Administrer rækkefølgen af hjemmesidens menupunkter."
                                  back-to="/admin/pages"
                                  back-label="Gå tilbage" />

        <p v-if="pending">
            Henter menupunkter...
        </p>

        <MoleculesAlertMessage v-else-if="error"
                               variant="error">
            Menupunkterne kunne ikke hentes.
        </MoleculesAlertMessage>

        <template v-else>

            <MoleculesAdminCard title="Rækkefølge i navigationen"
                                description="Brug pilene til at ændre rækkefølgen af menupunkterne.">

                <div class="navigation-list">

                    <!-- Forside -->
                    <div class="navigation-item navigation-item--fixed">

                        <div class="item-info">
                            <strong>Forside</strong>
                            <span>/</span>
                        </div>

                        <span class="fixed-label">
                            Fast placering
                        </span>

                    </div>

                    <!-- Menupunkter -->
                    <div v-for="(page, index) in items"
                         :key="String(page._id)"
                         class="navigation-item">

                        <div class="item-info">

                            <NuxtLink :to="`/admin/pages/${page._id}`"
                                      class="page-link">
                                {{ page.title }}
                            </NuxtLink>

                            <span>
                                /{{ page.slug }}
                            </span>

                        </div>

                        <div class="item-actions">

                            <AtomsBaseIconButton icon="up"
                                                 :label="`Flyt ${page.title} op`"
                                                 :disabled="index === 0 || saving"
                                                 @click="moveItem(index, index - 1)" />

                            <AtomsBaseIconButton icon="down"
                                                 :label="`Flyt ${page.title} ned`"
                                                 :disabled="
                                    index === items.length - 1 ||
                                    saving
                                "
                                                 @click="moveItem(index, index + 1)" />

                            <NuxtLink :to="`/admin/pages/${page._id}`"
                                      class="dashboard-link dashboard-link--secondary small-button">
                                Rediger
                            </NuxtLink>

                        </div>

                    </div>

                    <p v-if="!items.length"
                       class="empty-message">
                        Ingen øvrige sider er tilføjet til navigationen.
                    </p>

                </div>

            </MoleculesAdminCard>

            <!-- Forhåndsvisning -->
            <MoleculesAdminCard title="Forhåndsvisning"
                                description="Menupunkternes rækkefølge på hjemmesiden.">

                <nav class="navigation-preview"
                     aria-label="Forhåndsvisning af navigation">

                    <span>Forside</span>

                    <span v-for="page in items"
                          :key="String(page._id)">
                        {{ page.title }}
                    </span>

                </nav>

            </MoleculesAdminCard>

            <MoleculesAdminFormActions :saving="saving"
                                       :disabled="!isDirty"
                                       :dirty="isDirty"
                                       :saved="saved"
                                       :submit="false"
                                       :show-cancel="isDirty"
                                       cancel-label="Nulstil"
                                       sticky
                                       @save="saveNavigation"
                                       @cancel="resetOrder">
                <template v-if="saveError"
                          #feedback>

                    <MoleculesAlertMessage variant="error">
                        {{ saveError }}
                    </MoleculesAlertMessage>

                </template>

            </MoleculesAdminFormActions>

        </template>

    </section>
</template>

<style scoped>
    .navigation-page {
        display: flex;
        flex-direction: column;
        gap: 24px;
        max-width: 1100px;
        margin: 0 auto;
        padding-bottom: 48px;
    }

    .navigation-list {
        display: grid;
        gap: 10px;
    }

    .navigation-item {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
        padding: 14px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 12px;
        background: var(--huset-bg, #f6f4ef);
    }

    .navigation-item--fixed {
        background: var(--huset-surface, #fff);
    }

    .item-info {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
    }

        .item-info strong,
        .page-link {
            color: var(--huset-text, #191919);
            font-size: 15px;
            font-weight: 650;
        }

        .item-info span {
            color: var(--huset-muted, #72706a);
            font-size: 12px;
            overflow-wrap: anywhere;
        }

    .page-link {
        text-decoration: none;
    }

        .page-link:hover {
            text-decoration: underline;
            text-underline-offset: 3px;
        }

    .item-actions {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-shrink: 0;
    }

    .small-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 38px;
        padding: 8px 12px;
        border: 1px solid #d7cac1;
        border-radius: 10px;
        background: #fff;
        color: #302c29;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.3;
        text-decoration: none;
        white-space: nowrap;
        box-sizing: border-box;
    }

        .small-button:hover {
            background: #faf5f1;
            color: #302c29;
        }

        .small-button:focus-visible {
            outline: 2px solid var(--ui-focus, #2563eb);
            outline-offset: 2px;
        }

    .fixed-label,
    .empty-message {
        color: var(--huset-muted, #72706a);
        font-size: 13px;
    }

    .navigation-preview {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-wrap: wrap;
        gap: 28px;
        padding: 22px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 12px;
        background: var(--huset-bg, #f6f4ef);
    }

        .navigation-preview span {
            font-size: 14px;
            font-weight: 600;
        }

    @media (max-width: 600px) {
        .navigation-page {
            gap: 16px;
        }

        .navigation-item {
            gap: 9px;
            padding: 10px;
        }

        .item-actions {
            gap: 5px;
        }

        .navigation-preview {
            gap: 16px;
        }

        .fixed-label {
            font-size: 11px;
        }
    }
</style>