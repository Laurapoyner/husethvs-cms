
<script setup>
    defineProps({
        section: {
            type: Object,
            required: true
        }
    })
</script>

<template>
    <div class="contact-editor">
        <label class="source-choice">
            <input v-model="section.useBusinessDefaults"
                   type="checkbox" />

            Brug standardoplysninger fra Virksomhedsdata og SEO
        </label>

        <p v-if="section.useBusinessDefaults" class="help">
            Kontaktoplysningerne hentes automatisk fra
            Virksomhedsdata og SEO. Fjern markeringen for at
            bruge egne oplysninger, f.eks. til Outlet.
        </p>

        <template v-else>
            <p class="help">
                Udfyld kun de oplysninger, som skal vises på siden.
            </p>

            <label class="field">
                Butikkens navn
                <AtomsBaseInput v-model="section.contact.storeName"
                                placeholder="HUSET Men & Women" />
            </label>

            <label class="field">
                Adresse
                <AtomsBaseInput v-model="section.contact.address"
                                placeholder="Gade og husnummer" />
            </label>

            <div class="field-row">
                <label class="field">
                    Postnummer
                    <AtomsBaseInput v-model="section.contact.postalCode"
                                    placeholder="6960" />
                </label>

                <label class="field">
                    By
                    <AtomsBaseInput v-model="section.contact.city"
                                    placeholder="Hvide Sande" />
                </label>
            </div>

            <label class="field">
                Telefonnummer
                <AtomsBaseInput v-model="section.contact.phone"
                                placeholder="+45 ..." />
            </label>

            <label class="field">
                E-mail
                <AtomsBaseInput v-model="section.contact.email"
                                placeholder="kontakt@eksempel.dk" />
            </label>
        </template>
    </div>
</template>

<style scoped>
    .contact-editor {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
    }

    .source-choice {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 13px;
        cursor: pointer;
    }

        .source-choice input {
            margin-top: 2px;
        }

    .help {
        margin: 0;
        font-size: 12px;
        color: var(--ui-muted, #666);
    }

    .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        font-size: 13px;
    }

    .field-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
        gap: 10px;
    }
</style>
