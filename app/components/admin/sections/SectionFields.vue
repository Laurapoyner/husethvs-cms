<script setup>
    import { computed } from 'vue'

    import AdminContactEditor from '~/components/admin/sections/editors/ContactEditor.vue'
    import AdminOpeningHoursEditor from '~/components/admin/sections/editors/OpeningHoursEditor.vue'
    import AdminGalleryEditor from '~/components/admin/sections/editors/GalleryEditor.vue'
    import AdminImagePicker from '~/components/admin/media/ImagePicker.vue'
    import AdminSectionDesignEditor from '~/components/admin/sections/editors/SectionDesignEditor.vue'
    import AdminImagePositionEditor from '~/components/admin/sections/editors/ImagePositionEditor.vue'

    import {
        CTA_SECTION_TYPES,
        createCta,
        getCtaHref
    } from '#shared/sectionCta.js'

    const props = defineProps({
        section: {
            type: Object,
            required: true
        }
    })

    const imagePositions = [
        { value: 'left', label: 'Venstre' },
        { value: 'right', label: 'Højre' }
    ]

    // Moduler med mulighed for en knap.
    const supportsCta = computed(() =>
        CTA_SECTION_TYPES.includes(props.section.type)
    )

    const hasCta = computed(() =>
        props.section.cta != null
    )

    const linkTypes = [
        {
            value: 'internal',
            label: 'En side på hjemmesiden'
        },
        {
            value: 'external',
            label: 'En ekstern hjemmeside'
        }
    ]

    const buttonVariants = [
        {
            value: 'filled',
            label: 'Udfyldt'
        },
        {
            value: 'outline',
            label: 'Med kant'
        }
    ]

    // Henter publicerede sider til valg af destination.
    const {
        data: pages,
        status: pagesStatus,
        error: pagesError
    } = useFetch('/api/admin/pages', {
        key: 'cta-page-options',
        default: () => [],
        lazy: true,
        server: false,
        dedupe: 'defer'
    })

    const publishedPages = computed(() =>
        (pages.value || [])
            .filter(page =>
                page.status === 'published' &&
                page.slug
            )
            .map(page => ({
                value: page.slug,
                label: page.title
            }))
            .sort((a, b) =>
                a.label.localeCompare(b.label, 'da')
            )
    )

    // Bevar visningen af en tidligere valgt destination.
    const pageOptions = computed(() => {
        const options = [...publishedPages.value]
        const cta = props.section.cta

        if (
            cta?.linkType === 'internal' &&
            cta.target &&
            !options.some(option =>
                option.value === cta.target
            )
        ) {
            options.push({
                value: cta.target,
                label: `${cta.target} (ikke tilgængelig i listen)`
            })
        }

        return options
    })

    const ctaTextError = computed(() => {
        if (!hasCta.value) return ''

        return props.section.cta.text.trim()
            ? ''
            : 'Indtast knappens tekst.'
    })

    const ctaTargetError = computed(() => {
        if (!hasCta.value) return ''

        const cta = props.section.cta

        if (cta.linkType === 'internal') {
            if (!cta.target) {
                return 'Vælg en side.'
            }

            if (
                pagesStatus.value === 'success' &&
                !publishedPages.value.some(
                    page => page.value === cta.target
                )
            ) {
                return 'Den valgte side er ikke længere publiceret.'
            }
        }

        return getCtaHref(cta)
            ? ''
            : 'Indtast et gyldigt link med http:// eller https://.'
    })

    // Tilføjer eller fjerner knappens indstillinger.
    function setCtaEnabled(enabled) {
        props.section.cta = enabled
            ? props.section.cta || createCta()
            : null
    }

    // Nulstiller destinationen ved skift af linktype.
    function setLinkType(type) {
        props.section.cta.linkType = type
        props.section.cta.target = ''
    }
</script>

<template>
    <div class="section-fields">

        <!-- OVERSKRIFT -->
        <MoleculesFormField :id="`title-${section.id}`"
                            label="Overskrift"
                            v-slot="{ id, describedBy }">

            <AtomsBaseInput :id="id"
                            v-model="section.title"
                            :aria-describedby="describedBy"
                            placeholder="Indtast overskrift" />

        </MoleculesFormField>

        <!-- TEKST -->
        <MoleculesFormField :id="`text-${section.id}`"
                            :label="
                section.type === 'hero'
                    ? 'Beskrivelse'
                    : 'Tekst'
            "
                            v-slot="{ id, describedBy }">

            <AtomsBaseTextarea :id="id"
                               v-model="section.text"
                               :aria-describedby="describedBy"
                               :rows="4"
                               placeholder="Indtast tekst" />

        </MoleculesFormField>

        <!-- KONTAKT -->
        <AdminContactEditor v-if="section.type === 'contact'"
                            :section="section" />

        <!-- ÅBNINGSTIDER -->
        <AdminOpeningHoursEditor v-if="section.type === 'openingHours'"
                                 :section="section" />

        <!-- GALLERI -->
        <AdminGalleryEditor v-if="section.type === 'gallery'"
                            :section="section" />

        <!-- HERO OG BILLEDE + TEKST -->
        <template v-if="
            section.type === 'hero' ||
            section.type === 'imageText'
        ">

            <AdminImagePicker v-model="section.image" />

            <MoleculesFormField :id="`image-${section.id}`"
                                label="Eller indsæt billed-URL"
                                v-slot="{ id, describedBy }">

                <AtomsBaseInput :id="id"
                                v-model="section.image"
                                :aria-describedby="describedBy"
                                placeholder="https://eksempel.dk/billede.jpg" />

            </MoleculesFormField>

            <!-- BILLEDPLACERING OG ZOOM -->
            <AdminImagePositionEditor v-if="section.image"
                                      :image="section.image"
                                      v-model="section.imageSettings" />

            <p v-if="section.image"
               class="image-hint">

                Du kan justere billedets størrelse og
                placering her eller direkte i forhåndsvisningen.

            </p>

        </template>

        <!-- BILLEDE VENSTRE / HØJRE -->
        <MoleculesFormField v-if="section.type === 'imageText'"
                            :id="`position-${section.id}`"
                            label="Billedets placering i layoutet"
                            v-slot="{ id, describedBy }">

            <AtomsBaseSelect :id="id"
                             v-model="section.imagePosition"
                             :options="imagePositions"
                             :aria-describedby="describedBy" />

        </MoleculesFormField>

        <!-- CTA-KNAP -->
        <div v-if="supportsCta"
             class="cta-settings">

            <h3>Knap</h3>

            <label class="checkbox-line">

                <AtomsBaseCheckbox :model-value="hasCta"
                                   @update:model-value="setCtaEnabled" />

                Vis knap

            </label>

            <template v-if="hasCta">

                <!-- KNAPTEKST -->
                <MoleculesFormField :id="`cta-text-${section.id}`"
                                    label="Knaptekst"
                                    :error="ctaTextError"
                                    required
                                    v-slot="{ id, invalid, describedBy }">

                    <AtomsBaseInput :id="id"
                                    v-model="section.cta.text"
                                    :invalid="invalid"
                                    :aria-describedby="describedBy"
                                    maxlength="80"
                                    placeholder="F.eks. Gå til Outlet" />

                </MoleculesFormField>

                <!-- LINKTYPE -->
                <MoleculesFormField :id="`cta-type-${section.id}`"
                                    label="Hvor skal knappen føre hen?">

                    <AtomsBaseSelect :id="`cta-type-${section.id}`"
                                     :model-value="section.cta.linkType"
                                     :options="linkTypes"
                                     @update:model-value="setLinkType" />

                </MoleculesFormField>

                <!-- INTERN SIDE -->
                <MoleculesFormField v-if="section.cta.linkType === 'internal'"
                                    :id="`cta-page-${section.id}`"
                                    label="Vælg side"
                                    :error="ctaTargetError"
                                    required
                                    v-slot="{ id, invalid, describedBy }">

                    <AtomsBaseSelect :id="id"
                                     v-model="section.cta.target"
                                     :options="pageOptions"
                                     :invalid="invalid"
                                     :aria-describedby="describedBy"
                                     :disabled="pagesStatus === 'pending'"
                                     placeholder="Vælg en publiceret side" />

                </MoleculesFormField>

                <MoleculesAlertMessage v-if="
                        section.cta.linkType === 'internal' &&
                        pagesError
                    "
                                       variant="error">

                    Siderne kunne ikke hentes.

                </MoleculesAlertMessage>

                <!-- EKSTERNT LINK -->
                <MoleculesFormField v-if="section.cta.linkType === 'external'"
                                    :id="`cta-url-${section.id}`"
                                    label="Hjemmesidens adresse"
                                    :error="ctaTargetError"
                                    required
                                    v-slot="{ id, invalid, describedBy }">

                    <AtomsBaseInput :id="id"
                                    v-model="section.cta.target"
                                    :invalid="invalid"
                                    :aria-describedby="describedBy"
                                    type="url"
                                    maxlength="2000"
                                    placeholder="https://..." />

                </MoleculesFormField>

                <!-- UDFORMNING -->
                <MoleculesFormField :id="`cta-style-${section.id}`"
                                    label="Knappens udseende">

                    <AtomsBaseSelect :id="`cta-style-${section.id}`"
                                     v-model="section.cta.variant"
                                     :options="buttonVariants" />

                </MoleculesFormField>

                <p class="cta-hint">

                    Knappen følger hjemmesidens farver
                    og skrifttype.

                </p>

            </template>

        </div>

        <!-- FÆLLES DESIGNINDSTILLINGER -->
        <AdminSectionDesignEditor v-model="section.design" />

    </div>
</template>

<style scoped>
    .section-fields {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
    }

    .image-hint {
        margin: 0;
        padding: 10px 12px;
        border-radius: 6px;
        background: #f1f5f9;
        color: #475569;
        font-size: 12px;
        line-height: 1.5;
    }

    /* Knapindstillinger */

    .cta-settings {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding-top: 16px;
        border-top: 1px solid var(--huset-border, #dedbd3);
    }

        .cta-settings h3 {
            margin: 0;
            font-size: 15px;
            font-weight: 700;
        }

    .checkbox-line {
        display: flex;
        align-items: center;
        gap: 9px;
        cursor: pointer;
        font-size: 14px;
    }

    .cta-hint {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
        line-height: 1.5;
    }
</style>