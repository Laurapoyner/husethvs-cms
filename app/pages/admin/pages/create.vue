
<script setup>import { ref } from 'vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin'
})

// Formularens værdier
const title = ref('')
const slug = ref('')
const errorMessage = ref('')
const isSaving = ref(false)

async function createPage() {
  errorMessage.value = ''
  isSaving.value = true

  try {
    // Sender sidens oplysninger til vores API
    await $fetch('/api/admin/pages', {
      method: 'POST',
      body: {
        title: title.value,
        slug: slug.value
      }
    })

    // Går tilbage til sideoversigten
    await navigateTo('/admin/pages')
  } catch (error) {
    errorMessage.value =
      error.statusCode === 409
        ? 'Denne URL findes allerede.'
        : 'Siden kunne ikke oprettes.'
  } finally {
    isSaving.value = false
  }
}</script>

<template>
    <section class="create-page">
        <h1>Opret ny side</h1>

        <form @submit.prevent="createPage">
            <label for="title">Sidens titel</label>
            <input id="title" v-model="title" required />

            <label for="slug">URL (slug)</label>
            <input id="slug"
                   v-model="slug"
                   placeholder="f.eks. om-os"
                   required />

            <p v-if="errorMessage" role="alert">
                {{ errorMessage }}
            </p>

            <button type="submit" :disabled="isSaving">
                {{ isSaving ? 'Gemmer...' : 'Opret side' }}
            </button>
        </form>
    </section>
</template>

<style scoped>
    .create-page {
        max-width: 600px;
        margin: 0 auto;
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
</style>
