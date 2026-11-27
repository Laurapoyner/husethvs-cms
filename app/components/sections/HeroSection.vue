
<script setup>
import PositionedImage from '~/components/shared/PositionedImage.vue'

    defineProps({
        title: {
            type: String,
            default: 'HUSET Men & Women'
        },
        description: {
            type: String,
            default: ''
        },
        image: {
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
        <PositionedImage v-if="image"
                         :src="image"
                         :alt="title"
                         :model-value="imageSettings"
                         :device="device"
                         :editable="editable"
                         @update:model-value="
                emit('update:imageSettings', $event)
            "
                         @select="emit('select')" />

        <div class="hero-overlay"></div>

        <div class="hero-content">
            <h1>{{ title }}</h1>
            <p v-if="description">{{ description }}</p>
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
        background: var(--color-primary, #303030);
        color: white;
        text-align: center;
        overflow: hidden;
    }

    .hero-overlay {
        position: absolute;
        z-index: 1;
        inset: 0;
        background: rgba(0, 0, 0, .35);
        pointer-events: none;
    }

    .hero-content {
        position: relative;
        z-index: 2;
        max-width: 850px;
        pointer-events: none;
    }

    .hero h1 {
        font-size: clamp(2rem, 5vw, 4rem);
    }

    .hero p {
        font-size: 1.2rem;
    }

    .hero--mobile {
        min-height: 480px;
        padding: 32px 20px;
    }

        .hero--mobile h1 {
            font-size: 2rem;
        }

    @media (max-width: 768px) {
        .hero:not(.hero--desktop) {
            padding: 32px 20px;
        }
    }
</style>
