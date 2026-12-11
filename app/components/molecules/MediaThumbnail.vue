<script setup>
    import { computed } from 'vue'

    const props = defineProps({
        image: {
            type: Object,
            required: true
        },
        selected: {
            type: Boolean,
            default: false
        },
        selectable: {
            type: Boolean,
            default: true
        },
        disabled: {
            type: Boolean,
            default: false
        },
        variant: {
            type: String,
            default: 'default',
            validator: value => [
                'default',
                'library'
            ].includes(value)
        }
    })

    const emit = defineEmits(['select'])

    const imageAlt = computed(() =>
        props.image?.seo?.alt ||
        props.image?.alt ||
        props.image?.filename ||
        'Billede'
    )

    const imageName = computed(() =>
        props.variant === 'library'
            ? (
                props.image?.seo?.title ||
                props.image?.filename ||
                'Billede uden filnavn'
            )
            : (
                props.image?.filename ||
                'Billede uden filnavn'
            )
    )

    const missingPageAlt = computed(() =>
        props.image?.usage?.some(
            item => item.missingAlt
        )
    )

    const missingPublishedAlt = computed(() =>
        props.image?.usage?.some(
            item =>
                item.status === 'published' &&
                item.missingAlt
        )
    )

    const publishedUsage = computed(() =>
        props.image?.usage?.some(
            item => item.status === 'published'
        )
    )

    const missingMetadata = computed(() => {
        const title = props.image.missingTitle
        const description = props.image.missingDescription

        if (title && description) {
            return 'Titel og beskrivelse mangler'
        }

        if (title) return 'Billedtitel mangler'
        if (description) return 'Beskrivelse mangler'

        return ''
    })
</script>

<template>
    <button type="button"
            class="media-thumbnail"
            :class="[
            `media-thumbnail--${variant}`,
            {
                'media-thumbnail--selected': selected
            }
        ]"
            :disabled="disabled || !selectable"
            :aria-pressed="selectable ? selected : undefined"
            :aria-label="`${selected ? 'Valgt: ' : 'Vælg: '}${imageName}`"
            @click="emit('select', image)">
        <span class="media-thumbnail__image">

            <img v-if="image?.url"
                 :src="image.url"
                 :alt="imageAlt"
                 loading="lazy"
                 decoding="async" />

            <span v-else
                  class="media-thumbnail__missing"
                  aria-hidden="true">
                Intet billede
            </span>

            <span v-if="selected && variant !== 'library'"
                  class="media-thumbnail__check"
                  aria-hidden="true">
                ✓
            </span>

        </span>

        <span class="media-thumbnail__name"
              :title="imageName">
            {{ imageName }}
        </span>

        <!-- Oplysninger om billedets anvendelse -->
        <template v-if="variant === 'library'">

            <span v-if="image.usage?.length"
                  class="media-thumbnail__usage"
                  :class="{
                    'media-thumbnail__usage--public': publishedUsage
                }">
                {{
                    publishedUsage
                        ? 'Offentligt i brug'
                        : 'I brug i kladde'
                }}

                · {{ image.usage.length }}
                {{ image.usage.length === 1 ? 'sted' : 'steder' }}
            </span>

            <span v-else-if="Array.isArray(image.usage)"
                  class="media-thumbnail__usage">
                Ikke i brug
            </span>

            <span v-if="missingPublishedAlt"
                  class="media-thumbnail__warning media-thumbnail__warning--priority">
                ALT mangler på publiceret side
            </span>

            <span v-else-if="missingPageAlt"
                  class="media-thumbnail__warning">
                ALT mangler i kladde
            </span>

            <span v-if="image.missingDefaultAlt"
                  class="media-thumbnail__warning">
                Standard-ALT mangler
            </span>

            <span v-if="missingMetadata"
                  class="media-thumbnail__metadata">
                {{ missingMetadata }}
            </span>

        </template>

    </button>
</template>

<style scoped>
    .media-thumbnail {
        display: flex;
        flex-direction: column;
        min-width: 0;
        padding: 7px;
        background: #fff;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 14px;
        color: var(--huset-text, #191919);
        font: inherit;
        cursor: pointer;
        text-align: left;
    }

        .media-thumbnail:not(:disabled):hover {
            border-color: var(--huset-dark, #242321);
        }

    .media-thumbnail--selected {
        border: 2px solid var(--huset-dark, #242321);
        padding: 6px;
    }

    .media-thumbnail:disabled {
        cursor: default;
    }

    .media-thumbnail__image {
        position: relative;
        display: grid;
        place-items: center;
        width: 100%;
        aspect-ratio: 1.15;
        min-width: 0;
        overflow: hidden;
        background: var(--huset-bg, #f6f4ef);
        border-radius: 10px;
    }

        .media-thumbnail__image img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

    .media-thumbnail__missing {
        color: var(--huset-muted, #72706a);
        font-size: 12px;
    }

    .media-thumbnail__check {
        position: absolute;
        top: 7px;
        right: 7px;
        display: grid;
        place-items: center;
        width: 25px;
        height: 25px;
        border-radius: 50%;
        background: var(--huset-dark, #242321);
        color: #fff;
        font-weight: 850;
    }

    .media-thumbnail__name {
        display: block;
        width: 100%;
        overflow: hidden;
        padding: 9px 3px 4px;
        white-space: nowrap;
        text-overflow: ellipsis;
        font-size: 12px;
        font-weight: 650;
    }

    .media-thumbnail:focus-visible {
        outline: 2px solid var(--ui-focus, #242321);
        outline-offset: 2px;
    }

    /* Billedkort i mediebiblioteket */

    .media-thumbnail--library {
        align-items: flex-start;
        gap: 7px;
        padding: 9px;
        border: 2px solid var(--ui-border, #dedbd3);
        border-radius: 12px;
    }

        .media-thumbnail--library .media-thumbnail__image {
            height: 130px;
            aspect-ratio: auto;
            background: transparent;
            border-radius: 0;
        }

            .media-thumbnail--library .media-thumbnail__image img {
                width: 100%;
                height: 130px;
                object-fit: contain;
            }

        .media-thumbnail--library .media-thumbnail__name {
            padding: 0;
            font-weight: 400;
        }

        .media-thumbnail--library.media-thumbnail--selected,
        .media-thumbnail--library.media-thumbnail--selected:hover {
            border-color: #2563eb;
        }

        .media-thumbnail--library:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 3px;
        }

    .media-thumbnail__warning {
        color: #955600;
        font-size: 12px;
    }

    .media-thumbnail__usage,
    .media-thumbnail__metadata {
        color: var(--ui-muted, #666);
        font-size: 12px;
    }

    .media-thumbnail__usage--public {
        color: #236d3c;
        font-weight: 600;
    }

    .media-thumbnail__warning--priority {
        color: #a72c2c;
        font-weight: 600;
    }
</style>