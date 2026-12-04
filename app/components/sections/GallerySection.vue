
<script setup>import { computed } from 'vue'

const props = defineProps({
    title: {
        type: String,
        default: ''
    },
    text: {
        type: String,
        default: ''
    },
    images: {
        type: Array,
        default: () => []
    },
    layout: {
        type: String,
        default: 'grid'
    },
    columns: {
        type: Number,
        default: 3
    }
})

const columnCount = computed(() =>
    Math.min(4, Math.max(2, Number(props.columns) || 3))
)

const galleryStyle = computed(() => ({
    '--gallery-columns': columnCount.value
}))

const validImages = computed(() =>
    props.images.filter(image => image?.url)
)</script>

<template>
    <section class="gallery-section">
        <div class="gallery-container">

            <h2 v-if="title">{{ title }}</h2>

            <p v-if="text" class="gallery-description">
                {{ text }}
            </p>

            <div v-if="validImages.length"
                 class="gallery"
                 :class="{
                    'gallery--masonry': layout === 'masonry'
                }"
                 :style="galleryStyle">
                <figure v-for="image in validImages"
                        :key="image.id"
                        class="gallery-image">
                    <img :src="image.url"
                         :alt="image.alt || ''"
                         loading="lazy" />
                </figure>
            </div>

            <p v-else class="empty-gallery">
                Ingen billeder er tilføjet endnu.
            </p>

        </div>
    </section>
</template>

<style scoped>
    .gallery-section {
        padding: 48px 24px;
        background: #fff;
    }

    .gallery-container {
        max-width: 1200px;
        margin: 0 auto;
    }

        .gallery-container h2 {
            margin: 0 0 16px;
        }

    .gallery-description {
        margin: 0 0 24px;
        white-space: pre-line;
    }

    .gallery {
        display: grid;
        grid-template-columns: repeat(var(--gallery-columns, 3), minmax(0, 1fr));
        gap: 12px;
    }

    .gallery-image {
        margin: 0;
        overflow: hidden;
        border-radius: 6px;
    }

        .gallery-image img {
            display: block;
            width: 100%;
            aspect-ratio: 4 / 3;
            object-fit: cover;
        }

    /* Bevarer billedernes egne proportioner */
    .gallery--masonry {
        display: block;
        columns: var(--gallery-columns, 3);
        column-gap: 12px;
    }

        .gallery--masonry .gallery-image {
            break-inside: avoid;
            margin-bottom: 12px;
        }

            .gallery--masonry .gallery-image img {
                aspect-ratio: auto;
                height: auto;
            }

    .empty-gallery {
        color: #777;
        font-size: 14px;
    }

    @media (max-width: 900px) {
        .gallery {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .gallery--masonry {
            columns: 2;
        }
    }

    @media (max-width: 600px) {
        .gallery-section {
            padding: 32px 16px;
        }

        .gallery {
            grid-template-columns: 1fr;
        }

        .gallery--masonry {
            columns: 1;
        }
    }
</style>
