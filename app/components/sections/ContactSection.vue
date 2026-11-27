
<script setup>import { computed } from 'vue'

const props = defineProps({
    title: {
        type: String,
        default: 'Kontakt os'
    },
    text: {
        type: String,
        default: ''
    },
    contact: {
        type: Object,
        default: () => ({})
    }
})

// Fjerner mellemrum og andre tegn fra telefonlinket
const phoneHref = computed(() =>
    `tel:${String(props.contact.phone ?? '').replace(/[^+\d]/g, '')}`
)</script>

<template>
    <section class="contact-section">
        <div class="contact-container">
            <h2 v-if="title">{{ title }}</h2>

            <p v-if="text" class="description">
                {{ text }}
            </p>

            <div class="contact-details">
                <h3 v-if="contact.storeName">
                    {{ contact.storeName }}
                </h3>

                <address>
                    <p v-if="contact.address">
                        {{ contact.address }}
                    </p>

                    <p v-if="contact.postalCode || contact.city">
                        {{ contact.postalCode }} {{ contact.city }}
                    </p>
                </address>

                <a v-if="contact.phone" :href="phoneHref">
                    {{ contact.phone }}
                </a>

                <a v-if="contact.email"
                   :href="`mailto:${contact.email}`">
                    {{ contact.email }}
                </a>
            </div>
        </div>
    </section>
</template>

<style scoped>
    .contact-section {
        padding: 48px 24px;
        background: #f7f7f7;
    }

    .contact-container {
        max-width: 1100px;
        margin: 0 auto;
    }

        .contact-container h2 {
            margin: 0 0 16px;
        }

    .description {
        margin-bottom: 24px;
    }

    .contact-details {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

        .contact-details h3,
        .contact-details p {
            margin: 0;
        }

        .contact-details address {
            font-style: normal;
        }

        .contact-details a {
            color: inherit;
            text-decoration: underline;
            text-underline-offset: 3px;
        }

    @media (max-width: 600px) {
        .contact-section {
            padding: 32px 16px;
        }
    }
</style>
