
<script setup>
    // Butiksoplysninger modtages via props
    defineProps({
        name: {
            type: String,
            default: ''
        },
        address: {
            type: String,
            default: ''
        },
        phone: {
            type: String,
            default: ''
        },
        email: {
            type: String,
            default: ''
        }
    })
</script>

<template>
    <section class="store-info">
        <!-- Viser butikkens navn -->
        <h2 v-if="name">{{ name }}</h2>

        <address>
            <p v-if="address">{{ address }}</p>

            <p v-if="phone">
                <a :href="`tel:${phone}`">{{ phone }}</a>
            </p>

            <p v-if="email">
                <a :href="`mailto:${email}`">{{ email }}</a>
            </p>
        </address>
    </section>
</template>

<style scoped>
    .store-info {
        margin-top: var(--spacing-large);
    }

    address {
        font-style: normal;
    }

    .store-info a {
        color: inherit;
    }
</style>
