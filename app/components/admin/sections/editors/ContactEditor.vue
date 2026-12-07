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

        <!-- STANDARDOPLYSNINGER -->
        <label class="source-choice">

            <AtomsBaseCheckbox v-model="section.useBusinessDefaults" />

            Brug standardoplysninger fra Virksomhedsdata og SEO

        </label>

        <p v-if="section.useBusinessDefaults"
           class="help">

            Kontaktoplysningerne hentes automatisk fra
            Virksomhedsdata og SEO. Fjern markeringen for at
            bruge egne oplysninger, f.eks. til Outlet.

        </p>

        <!-- INDIVIDUELLE KONTAKTOPLYSNINGER -->
        <template v-else>

            <p class="help">

                Udfyld kun de oplysninger,
                som skal vises på siden.

            </p>

            <!-- BUTIKKENS NAVN -->
            <MoleculesFormField :id="`contact-name-${section.id}`"
                                label="Butikkens navn"
                                v-slot="{ id }">

                <AtomsBaseInput :id="id"
                                v-model="section.contact.storeName"
                                placeholder="Butikkens navn" />

            </MoleculesFormField>

            <!-- ADRESSE -->
            <MoleculesFormField :id="`contact-address-${section.id}`"
                                label="Adresse"
                                v-slot="{ id }">

                <AtomsBaseInput :id="id"
                                v-model="section.contact.address"
                                placeholder="Gade og husnummer" />

            </MoleculesFormField>

            <!-- POSTNUMMER OG BY -->
            <div class="field-row">

                <MoleculesFormField :id="`contact-postal-${section.id}`"
                                    label="Postnummer"
                                    v-slot="{ id }">

                    <AtomsBaseInput :id="id"
                                    v-model="section.contact.postalCode"
                                    placeholder="6960" />

                </MoleculesFormField>

                <MoleculesFormField :id="`contact-city-${section.id}`"
                                    label="By"
                                    v-slot="{ id }">

                    <AtomsBaseInput :id="id"
                                    v-model="section.contact.city"
                                    placeholder="Hvide Sande" />

                </MoleculesFormField>

            </div>

            <!-- TELEFON -->
            <MoleculesFormField :id="`contact-phone-${section.id}`"
                                label="Telefonnummer"
                                v-slot="{ id }">

                <AtomsBaseInput :id="id"
                                v-model="section.contact.phone"
                                placeholder="+45 ..." />

            </MoleculesFormField>

            <!-- E-MAIL -->
            <MoleculesFormField :id="`contact-email-${section.id}`"
                                label="E-mail"
                                v-slot="{ id }">

                <AtomsBaseInput :id="id"
                                v-model="section.contact.email"
                                placeholder="kontakt@eksempel.dk" />

            </MoleculesFormField>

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

    /* Valg af kontaktoplysninger */

    .source-choice {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 13px;
        line-height: 1.5;
        cursor: pointer;
    }

        .source-choice :deep(input) {
            flex-shrink: 0;
            margin-top: 2px;
        }

    /* Hjælpetekst */

    .help {
        margin: 0;
        color: var(--ui-muted, #666);
        font-size: 12px;
        line-height: 1.5;
    }

    /* Postnummer og by */

    .field-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
        gap: 10px;
    }

    @media (max-width: 400px) {
        .field-row {
            grid-template-columns: minmax(0, 1fr);
        }
    }
</style>