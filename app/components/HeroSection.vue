
<script setup>
    // Props modtager data fra den overordnede komponent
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
        }
    })
</script>

<template>
    <section class="hero"
             :style="image ? { backgroundImage: `url('${image}')` } : {}">
        <div class="hero-content">
            <h1>{{ title }}</h1>
            <p>{{ description }}</p>
        </div>
    </section>
</template>

<style scoped>
    .hero {
        min-height: 500px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: var(--spacing-large);
        background-color: var(--color-primary);
        color: white;
        text-align: center;
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
        position: relative;
        isolation: isolate;
    }

        /* Mørkt lag mellem baggrundsbillede og tekst */
        .hero::before {
            content: '';
            position: absolute;
            inset: 0;
            background: rgba(0, 0, 0, 0.35);
            z-index: -1;
        }

    /* Holder teksten over det mørke lag */
    .hero-content {
        position: relative;
    }

    .hero h1 {
        font-size: clamp(2rem, 5vw, 4rem);
    }

    .hero p {
        font-size: 1.2rem;
    }
</style>
