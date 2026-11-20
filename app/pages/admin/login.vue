
<script setup>
    import { ref } from 'vue'


    // Brug admin-layoutet i stedet for hjemmesidens layout
    definePageMeta({
        layout: 'admin'
    })


// Midlertidige felter til loginformularen
const email = ref('')
const password = ref('')

function handleLogin() {
  // Autentifikation implementeres senere
  console.log('Loginformular indsendt')
}</script>

<template>
    <section class="login-page">
        <h1>Administrator-login</h1>

        <form @submit.prevent="handleLogin">
            <label for="email">E-mail</label>
            <input id="email"
                   v-model="email"
                   type="email"
                   autocomplete="username"
                   required />

            <label for="password">Adgangskode</label>
            <input id="password"
                   v-model="password"
                   type="password"
                   autocomplete="current-password"
                   required />

            <button type="submit">Log ind</button>
        </form>
    </section>
</template>

<style scoped>
    .login-page {
        max-width: 400px;
        margin: 60px auto;
        padding: var(--spacing-large);
    }

    form {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-medium);
    }

    input, button {
        padding: 12px;
        font: inherit;
    }

    button {
        background: var(--color-primary);
        color: white;
        border: none;
        cursor: pointer;
    }
</style>
