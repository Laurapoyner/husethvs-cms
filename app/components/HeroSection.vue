
<template>
    <section class="hero">
        <div class="hero-content">
            <h1>HUSET Men & Women</h1>
            <p>Mode og inspiration i Hvide Sande</p>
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
    }

        .hero h1 {
            font-size: clamp(2rem, 5vw, 4rem);
        }

        .hero p {
            font-size: 1.2rem;
        }
</style>
