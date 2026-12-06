
<script setup>import { computed } from 'vue'

const props = defineProps({
    error: {
        type: Object,
        required: true
    }
})

const isNotFound = computed(() =>
    Number(
        props.error?.statusCode ??
        props.error?.status
    ) === 404
)

// Gå tilbage til hjemmesidens forside.
function goHome() {
    return clearError({
        redirect: '/'
    })
}</script>

<template>
    <main class="error-page">
        <section class="error-card">

            <!-- FEJLKODE -->
            <div class="error-code">
                {{ isNotFound ? '404' : 'Ups!' }}
            </div>

            <!-- OVERSKRIFT -->
            <h1>
                {{
                    isNotFound
                        ? 'Siden findes ikke'
                        : 'Der opstod en fejl'
                }}
            </h1>

            <!-- BESKED -->
            <p>
                {{
                    isNotFound
                        ? 'Siden, du leder efter, kunne ikke findes. Kontrollér adressen, eller gå tilbage til forsiden.'
                        : 'Vi kunne ikke vise siden lige nu. Prøv igen senere.'
                }}
            </p>

            <!-- TILBAGE -->
            <button type="button"
                    @click="goHome">
                Til forsiden
                <span aria-hidden="true">→</span>
            </button>

        </section>
    </main>
</template>

<style scoped>
    .error-page {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        min-height: 100dvh;
        padding: 24px;
        background: #f7f5f2;
        color: #242321;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }

    .error-card {
        box-sizing: border-box;
        width: 100%;
        max-width: 520px;
        padding: clamp(28px, 6vw, 48px);
        border: 1px solid #e8dfd8;
        border-radius: 22px;
        background: #fff;
        text-align: center;
    }

    .error-code {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 9px 16px;
        border-radius: 999px;
        background: #f9eaf1;
        color: #983f68;
        font-size: 15px;
        font-weight: 850;
        letter-spacing: .06em;
    }

    h1 {
        margin: 22px 0 12px;
        font-size: clamp(28px, 5vw, 38px);
        font-weight: 850;
        letter-spacing: -.04em;
    }

    p {
        max-width: 390px;
        margin: 0 auto 28px;
        color: #72706a;
        font-size: 15px;
        line-height: 1.7;
    }

    button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        min-height: 46px;
        padding: 12px 20px;
        border: 1px solid #302c29;
        border-radius: 11px;
        background: #302c29;
        color: #fff;
        font: inherit;
        font-size: 14px;
        font-weight: 750;
        cursor: pointer;
    }

        button:hover {
            background: #494039;
        }

        button:focus-visible {
            outline: 2px solid #983f68;
            outline-offset: 3px;
        }

    @media (max-width: 600px) {
        .error-card {
            padding: 32px 22px;
        }

        p {
            font-size: 14px;
        }
    }
</style>
