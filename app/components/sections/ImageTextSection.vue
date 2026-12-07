<script setup>
    import PositionedImage from '~/components/shared/PositionedImage.vue'

    defineProps({
        title: {
            type: String,
            default: ''
        },
        text: {
            type: String,
            default: ''
        },
        headingLevel: {
            type: String,
            default: 'h2',
            validator: value =>
                ['h1', 'h2', 'h3'].includes(value)
        },
        image: {
            type: String,
            default: ''
        },
        imageAlt: {
            type: String,
            default: ''
        },
        imagePosition: {
            type: String,
            default: 'left',
            validator: value =>
                ['left', 'right'].includes(value)
        },
        imageSettings: {
            type: Object,
            default: () => ({})
        },
        editable: {
            type: Boolean,
            default: false
        },
        device: {
            type: String,
            default: 'auto'
        }
    })

    const emit = defineEmits([
        'update:imageSettings',
        'select'
    ])
</script>

<template>
    <section class="image-text"
             :class="{
            'image-right': imagePosition === 'right',
            'image-text--mobile': device === 'mobile',
            'image-text--desktop': device === 'desktop'
        }">

        <div class="image-container">

            <PositionedImage v-if="image"
                             :src="image"
                             :alt="imageAlt"
                             :model-value="imageSettings"
                             :device="device"
                             :editable="editable"
                             @update:model-value="
                    emit('update:imageSettings', $event)
                "
                             @select="emit('select')" />

        </div>

        <div class="text-container">

            <component :is="headingLevel"
                       v-if="title"
                       class="section-heading">

                {{ title }}

            </component>

            <p>{{ text }}</p>

            <!-- CTA-KNAP -->
            <slot name="cta" />

        </div>

    </section>
</template>

<style scoped>
    .image-text {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        align-items: center;
        gap: var(--spacing-large, 32px);
        padding: var(--spacing-large, 32px);
    }

    .image-container {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        overflow: hidden;
        background: #eee;
    }

    .text-container {
        min-width: 0;
    }

    .section-heading {
        margin-top: 0;
        font-size: 1.5em;
        font-weight: 700;
    }

    .text-container p {
        white-space: pre-line;
    }

    .image-right .image-container {
        order: 2;
    }

    .image-text--mobile {
        grid-template-columns: 1fr;
        gap: 20px;
        padding: 24px 16px;
    }

        .image-text--mobile .image-container {
            order: 0;
            aspect-ratio: 4 / 5;
        }

    .image-text--desktop {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }

    @media (max-width: 768px) {
        .image-text:not(.image-text--desktop) {
            grid-template-columns: 1fr;
            gap: 20px;
            padding: 24px 16px;
        }

            .image-text:not(.image-text--desktop) .image-container {
                order: 0;
                aspect-ratio: 4 / 5;
            }
    }
</style>