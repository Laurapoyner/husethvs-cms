
<script setup>import { ref } from 'vue'

// Sender det valgte billedes URL til editoren
const emit = defineEmits(['select'])

// Holder styr på, om biblioteket er åbent
const isOpen = ref(false)

// Henter billedernes metadata fra MongoDB
const {
    data: images,
    status,
    error,
    refresh
} = await useFetch('/api/admin/images', {
    server: false,
    immediate: false,
    default: () => []
})

// Åbner eller lukker mediebiblioteket
async function toggleLibrary() {
    isOpen.value = !isOpen.value

    // Henter nye billeder, når biblioteket åbnes
    if (isOpen.value) {
        await refresh()
    }
}

// Vælger et billede
function selectImage(image) {
    emit('select', image.url)

    // Lukker biblioteket efter valget
    isOpen.value = false
}</script>

<template>
    <div class="media-library">

        <AtomsBaseButton variant="secondary"
                         @click="toggleLibrary">
            {{ isOpen ? 'Luk mediebibliotek' : 'Vælg fra mediebibliotek' }}
        </AtomsBaseButton>

        <div v-if="isOpen" class="library-content">
            <div class="library-header">
                <h3>Mediebibliotek</h3>

                <AtomsBaseButton variant="secondary"
                                 :disabled="status === 'pending'"
                                 @click="refresh()">
                    Opdater
                </AtomsBaseButton>
            </div>

            <p v-if="status === 'pending'">
                Henter billeder...
            </p>

            <MoleculesAlertMessage v-else-if="error"
                                   variant="error">
                Billederne kunne ikke hentes.
            </MoleculesAlertMessage>

            <p v-else-if="images.length === 0">
                Der er endnu ikke uploadet billeder.
            </p>

            <!-- Viser billederne i et grid -->
            <div v-else class="image-grid">

                <button v-for="image in images"
                        :key="image.id"
                        type="button"
                        class="image-card"
                        :title="image.filename"
                        @click="selectImage(image)">
                    <img :src="image.url"
                         :alt="image.filename"
                         loading="lazy" />

                    <span class="image-name">
                        {{ image.filename }}
                    </span>
                </button>

            </div>
        </div>

    </div>
</template>

<style scoped>
    .media-library {
        display: flex;
        flex-direction: column;
        gap: var(--ui-space-md, 16px);
    }

    .library-content {
        padding: 16px;
        background: var(--ui-surface, white);
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
    }

    .library-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 20px;
    }

        .library-header h3 {
            margin: 0;
        }

    .image-grid {
        display: grid;
        grid-template-columns: repeat( auto-fill, minmax(110px, 1fr) );
        gap: 12px;
    }

    .image-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding: 8px;
        background: white;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: var(--ui-radius-md, 8px);
        cursor: pointer;
        text-align: left;
    }

        .image-card:hover,
        .image-card:focus-visible {
            border-color: var(--color-primary, #222);
            outline: 2px solid var(--color-primary, #222);
            outline-offset: 1px;
        }

        .image-card img {
            width: 100%;
            height: 100px;
            object-fit: contain;
        }

    .image-name {
        display: block;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        color: var(--ui-muted, #666);
    }
</style>
