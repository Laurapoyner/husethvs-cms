
<script setup>import { ref, computed, watch } from 'vue'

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
}</script>

<template>
    <section class="publication">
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

            <NuxtLink v-if="isPublished"
                      :to="publicUrl"
                      target="_blank"
                      class="public-link">
                Se offentlig side
            </NuxtLink>
        </div>

        <AtomsBaseButton :variant="isPublished ? 'secondary' : 'primary'"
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

        <MoleculesAlertMessage v-if="errorMessage"
                               variant="error">
            {{ errorMessage }}
        </MoleculesAlertMessage>

        <MoleculesAlertMessage v-if="successMessage"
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
        align-items: flex-start;
        gap: 16px;
        padding: 20px 24px;
        margin-bottom: 24px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

    .publication-info {
        display: flex;
        flex-direction: column;
        gap: 8px;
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

    .public-link {
        color: inherit;
        text-decoration: underline;
    }
</style>
