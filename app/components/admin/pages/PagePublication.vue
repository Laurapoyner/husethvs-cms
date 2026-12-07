
<script setup>
    import { ref, computed, watch } from 'vue'

    const props = defineProps({
        pageId: {
            type: String,
            required: true
        },
        status: {
            type: String,
            default: 'draft'
        },
        slug: {
            type: String,
            default: ''
        },
        hasUnsavedChanges: {
            type: Boolean,
            default: false
        }
    })

    const emit = defineEmits(['update:status'])

    const currentStatus = ref(props.status)
    const isUpdating = ref(false)

    const errorMessage = ref('')
    const successMessage = ref('')

    // Hold status synkroniseret med den indlæste side.
    watch(
        () => props.status,
        value => {
            currentStatus.value = value || 'draft'
        }
    )

    const isPublished = computed(() =>
        currentStatus.value === 'published'
    )

    const publicUrl = computed(() =>
        props.slug === 'forside'
            ? '/'
            : `/${props.slug}`
    )

    async function changeStatus() {
        if (
            isUpdating.value ||
            props.hasUnsavedChanges
        ) {
            return
        }

        const nextStatus = isPublished.value
            ? 'draft'
            : 'published'

        // Bekræft, inden en offentlig side skjules.
        if (
            nextStatus === 'draft' &&
            !window.confirm(
                'Vil du afpublicere siden? Besøgende vil ikke længere kunne se den.'
            )
        ) {
            return
        }

        errorMessage.value = ''
        successMessage.value = ''
        isUpdating.value = true

        try {
            const response = await $fetch(
                `/api/admin/pages/${props.pageId}/status`,
                {
                    method: 'PATCH',
                    body: {
                        status: nextStatus
                    }
                }
            )

            currentStatus.value = response.status

            // Giv sideeditoren besked om ny status.
            emit('update:status', response.status)

            successMessage.value =
                response.status === 'published'
                    ? 'Siden er nu publiceret.'
                    : 'Siden er afpubliceret og gemt som kladde.'

            // Genindlæs eventuel cachet navigation.
            await refreshNuxtData('/api/navigation')

        } catch (error) {
            const status =
                error?.statusCode ??
                error?.response?.status

            if (status === 400) {
                errorMessage.value =
                    error?.data?.statusMessage ||
                    'Kontrollér sidens titel, URL og moduler.'
            } else if (status === 409) {
                errorMessage.value =
                    'URL’en bruges allerede af en anden side.'
            } else if (status === 401 || status === 403) {
                errorMessage.value =
                    'Du mangler administratoradgang. Log ind igen.'
            } else {
                errorMessage.value =
                    'Publiceringen mislykkedes. Prøv igen.'
            }
        } finally {
            isUpdating.value = false
        }
    }
</script>

<template>
    <section class="publication">

        <!-- PUBLICERINGSSTATUS -->
        <div class="publication-info">

            <h2>Publicering</h2>

            <p>
                Status:
                <strong>
                    {{ isPublished ? 'Publiceret' : 'Kladde' }}
                </strong>
            </p>

            <p v-if="hasUnsavedChanges"
               class="publication-hint">

                Gem dine ændringer, før du ændrer
                publiceringsstatus.

            </p>

        </div>

        <!-- HANDLINGER -->
        <div class="publication-actions">

            <NuxtLink v-if="isPublished"
                      :to="publicUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="public-link">

                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     aria-hidden="true">

                    <path d="M13 5h6v6M19 5l-9 9" />

                    <path d="M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />

                </svg>

                Se offentlig side

            </NuxtLink>

            <AtomsBaseButton class="publication-button"
                             :variant="isPublished ? 'secondary' : 'primary'"
                             :disabled="isUpdating || hasUnsavedChanges"
                             @click="changeStatus">

                {{
                    isUpdating
                        ? 'Opdaterer...'
                        : isPublished
                            ? 'Afpublicér'
                            : 'Publicér side'
                }}

            </AtomsBaseButton>

        </div>

        <!-- FEEDBACK -->
        <MoleculesAlertMessage v-if="errorMessage"
                               class="publication-feedback"
                               variant="error">

            {{ errorMessage }}

        </MoleculesAlertMessage>

        <MoleculesAlertMessage v-if="successMessage"
                               class="publication-feedback"
                               variant="success">

            {{ successMessage }}

        </MoleculesAlertMessage>

    </section>
</template>

<style scoped>
    .publication {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        padding: 20px 24px;
        margin-bottom: 24px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

    /* Publiceringsstatus */

    .publication-info {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

        .publication-info h2 {
            margin: 0;
        }

        .publication-info p {
            margin: 0;
            color: var(--ui-muted, #666);
        }

    .publication-hint {
        color: #745600 !important;
    }

    /* Handlinger */

    .publication-actions {
        display: flex;
        align-items: stretch;
        gap: 10px;
    }

    .public-link,
    .publication-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 44px;
        padding: 12px 18px;
        box-sizing: border-box;
        border-radius: var(--ui-radius-sm, 6px);
        font: inherit;
        font-weight: 600;
        line-height: 1.3;
        text-align: center;
    }

    .public-link {
        border: 1px solid var(--ui-border, #ccc);
        background: var(--ui-surface, #fff);
        color: var(--ui-text, #222);
        text-decoration: none;
        transition: opacity .2s, background-color .2s;
    }

        .public-link:hover {
            opacity: .85;
        }

        .public-link:focus-visible {
            outline: 3px solid var(--ui-focus, #2563eb);
            outline-offset: 2px;
        }

        .public-link svg {
            width: 18px;
            height: 18px;
            flex-shrink: 0;
        }

    /* Feedback */

    .publication-feedback {
        flex-basis: 100%;
    }

    /* Mobil */

    @media (max-width: 600px) {
        .publication {
            flex-direction: column;
            align-items: stretch;
            padding: 16px;
            gap: 16px;
        }

        .publication-actions {
            display: flex;
            gap: 8px;
            width: 100%;
        }

        .public-link,
        .publication-button {
            flex: 1;
            min-width: 0;
            padding: 10px 8px;
            font-size: 13px;
        }

            .public-link svg {
                width: 16px;
                height: 16px;
            }
    }
</style>
