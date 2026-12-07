<script setup>
    import PositionedImage from '~/components/shared/PositionedImage.vue'

    defineProps({
        title: {
            type: String,
            default: ''
        },
        description: {
            type: String,
            default: ''
        },
        headingLevel: {
            type: String,
            default: 'h1',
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
    <section class="hero"
             :class="{ 'hero--mobile': device === 'mobile' }">

        <!-- BAGGRUNDSBILLEDE -->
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

        <div class="hero-overlay"></div>

        <!-- INDHOLD -->
        <div class="hero-content">

            <component :is="headingLevel"
                       v-if="title"
                       class="hero-heading">

                {{ title }}

            </component>

            <p v-if="description">

                {{ description }}

            </p>

            <!-- CTA-KNAP -->
            <slot name="cta" />

        </div>

    </section>
</template>

<style scoped>
    .hero {
        position: relative;
        isolation: isolate;
        min-height: 500px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: var(--spacing-large, 48px);
        box-sizing: border-box;
        background: var(--site-primary, #303030);
        color: white;
        text-align: center;
        overflow: hidden;
    }

    /* Overlay */

    .hero-overlay {
        position: absolute;
        z-index: 1;
        inset: 0;
        background: rgba(0, 0, 0, .35);
        pointer-events: none;
    }

    /* Indhold */

    .hero-content {
        position: relative;
        z-index: 2;
        max-width: 850px;
        pointer-events: none;
    }

    .hero-heading {
        font-size: clamp(2rem, 5vw, 4rem);
        font-weight: 700;
        color: inherit;
    }

    .hero p {
        color: inherit;
        font-size: 1.2rem;
    }

    /* Mobilvisning */

    .hero--mobile {
        min-height: 480px;
        padding: 32px 20px;
    }

        .hero--mobile .hero-heading {
            font-size: 2rem;
        }

    @media (max-width: 768px) {
        .hero:not(.hero--desktop) {
            padding: 32px 20px;
        }
    }
</style>