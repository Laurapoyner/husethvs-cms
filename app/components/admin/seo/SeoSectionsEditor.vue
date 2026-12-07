
<script setup>
    import { computed } from 'vue'
    import { sectionLabels } from '~/utils/sectionHelpers'

    import AltTextGuide from '~/components/admin/media/AltTextGuide.vue'
    import AdminCard from '~/components/molecules/AdminCard.vue'
    import FormField from '~/components/molecules/FormField.vue'
    import BaseInput from '~/components/atoms/BaseInput.vue'
    import BaseSelect from '~/components/atoms/BaseSelect.vue'
    import BaseCheckbox from '~/components/atoms/BaseCheckbox.vue'

    const props = defineProps({
        sections: {
            type: Array,
            default: () => []
        },
        modelValue: {
            type: Object,
            default: () => ({})
        }
    })

    const emit = defineEmits(['update:modelValue'])

    const headingTypes = [
        'hero',
        'imageText',
        'text'
    ]

    const headingOptions = [
        {
            value: 'h1',
            label: 'H1 – Hovedoverskrift'
        },
        {
            value: 'h2',
            label: 'H2 – Sektionsoverskrift'
        },
        {
            value: 'h3',
            label: 'H3 – Underoverskrift'
        }
    ]

    // Modulets navn i brugergrænsefladen.
    function getSectionLabel(section) {
        return sectionLabels[section.type] || 'Indholdsmodul'
    }

    function hasHeadingChoice(section) {
        return headingTypes.includes(section.type)
    }

    function hasMainImage(section) {
        return [
            'hero',
            'imageText'
        ].includes(section.type) &&
            Boolean(section.image)
    }

    function hasGalleryImages(section) {
        return section.type === 'gallery' &&
            Boolean(section.images?.length)
    }

    // Vis moduler med redigerbare SEO-indstillinger.
    const editableSections = computed(() =>
        props.sections
            .map((section, index) => ({
                section,
                index
            }))
            .filter(({ section }) =>
                (hasHeadingChoice(section) && section.title) ||
                hasMainImage(section) ||
                hasGalleryImages(section)
            )
    )

    const hasImages = computed(() =>
        props.sections.some(section =>
            hasMainImage(section) ||
            hasGalleryImages(section)
        )
    )

    function defaultHeading(section) {
        return section.headingLevel ||
            (section.type === 'hero' ? 'h1' : 'h2')
    }

    function getSettings(section) {
        return props.modelValue[section.id] || {}
    }

    function getHeading(section) {
        return getSettings(section).headingLevel ||
            defaultHeading(section)
    }

    function getImageAlt(section) {
        return getSettings(section).imageAlt ??
            section.imageAlt ??
            ''
    }

    function isDecorative(section) {
        return getSettings(section).decorative === true
    }

    // Opdaterer SEO uden at ændre modulets indhold.
    function updateSection(section, changes) {
        emit('update:modelValue', {
            ...props.modelValue,
            [section.id]: {
                ...getSettings(section),
                ...changes
            }
        })
    }

    function getGallerySettings(section, image) {
        return getSettings(section).images?.[image.id] || {}
    }

    function getGalleryAlt(section, image) {
        return getGallerySettings(section, image).alt ??
            image.alt ??
            ''
    }

    function isGalleryDecorative(section, image) {
        return getGallerySettings(
            section,
            image
        ).decorative === true
    }

    // Opdaterer SEO for det enkelte galleribillede.
    function updateGalleryImage(section, image, changes) {
        const current = getSettings(section)

        emit('update:modelValue', {
            ...props.modelValue,
            [section.id]: {
                ...current,
                images: {
                    ...(current.images || {}),
                    [image.id]: {
                        ...getGallerySettings(section, image),
                        ...changes
                    }
                }
            }
        })
    }
</script>

<template>
    <div class="seo-sections">

        <!-- HJÆLP TIL OVERSKRIFTER -->
        <div class="heading-guide">

            <h3>Sådan bruges overskrifter</h3>

            <dl class="heading-list">

                <dt>H1</dt>
                <dd>
                    Sidens vigtigste overskrift.
                    Brug som udgangspunkt kun én.
                </dd>

                <dt>H2</dt>
                <dd>
                    Overskrift til et afsnit på siden.
                </dd>

                <dt>H3</dt>
                <dd>
                    Underoverskrift til et H2-afsnit.
                </dd>

            </dl>

            <p class="help">
                Overskriftsniveauet ændrer ikke
                tekstens visuelle design.
            </p>

        </div>

        <!-- HJÆLP TIL ALT-TEKSTER -->
        <AltTextGuide v-if="hasImages" />

        <!-- MODULER -->
        <div v-if="editableSections.length"
             class="section-intro">

            <h3>Moduler med SEO-indstillinger</h3>

        </div>

        <AdminCard v-for="{ section, index } in editableSections"
                   :key="section.id"
                   class="seo-section"
                   compact>

            <!-- MODULNAVN -->
            <template #header>

                <div class="section-heading">

                    <h3>
                        {{ index + 1 }}.
                        {{ getSectionLabel(section) }}
                    </h3>

                    <p v-if="
                        section.title &&
                        section.title !== getSectionLabel(section)
                    ">
                        {{ section.title }}
                    </p>

                </div>

            </template>

            <div class="section-content">

                <!-- OVERSKRIFTSNIVEAU -->
                <FormField v-if="
                        hasHeadingChoice(section) &&
                        section.title
                    "
                           :id="`heading-${section.id}`"
                           label="Overskriftsniveau">

                    <BaseSelect :id="`heading-${section.id}`"
                                :model-value="getHeading(section)"
                                :options="headingOptions"
                                @update:model-value="
                            updateSection(section, {
                                headingLevel: $event
                            })
                        " />

                </FormField>

                <!-- HERO / BILLEDE OG TEKST -->
                <div v-if="hasMainImage(section)"
                     class="image-settings">

                    <img :src="section.image"
                         alt=""
                         class="thumbnail" />

                    <div class="image-fields">

                        <FormField :id="`alt-${section.id}`"
                                   label="Billedets ALT-tekst">

                            <BaseInput :id="`alt-${section.id}`"
                                       :model-value="getImageAlt(section)"
                                       :disabled="isDecorative(section)"
                                       maxlength="200"
                                       placeholder="Beskriv billedet"
                                       @update:model-value="
                                    updateSection(section, {
                                        imageAlt: $event
                                    })
                                " />

                        </FormField>

                        <label class="checkbox-line">

                            <BaseCheckbox :model-value="isDecorative(section)"
                                          @update:model-value="
                                    updateSection(section, {
                                        decorative: $event
                                    })
                                " />

                            Billedet er kun dekorativt

                        </label>

                    </div>

                </div>

                <!-- GALLERI -->
                <div v-if="hasGalleryImages(section)"
                     class="gallery-seo">

                    <div v-for="(image, imageIndex) in section.images"
                         :key="image.id"
                         class="gallery-image">

                        <img :src="image.url"
                             alt=""
                             class="thumbnail" />

                        <div class="image-fields">

                            <FormField :id="`gallery-alt-${section.id}-${image.id}`"
                                       :label="`Billede ${imageIndex + 1} – ALT-tekst`">

                                <BaseInput :id="`gallery-alt-${section.id}-${image.id}`"
                                           :model-value="
                                        getGalleryAlt(section, image)
                                    "
                                           :disabled="
                                        isGalleryDecorative(section, image)
                                    "
                                           maxlength="200"
                                           placeholder="Beskriv billedet"
                                           @update:model-value="
                                        updateGalleryImage(
                                            section,
                                            image,
                                            {
                                                alt: $event
                                            }
                                        )
                                    " />

                            </FormField>

                            <label class="checkbox-line">

                                <BaseCheckbox :model-value="
                                        isGalleryDecorative(section, image)
                                    "
                                              @update:model-value="
                                        updateGalleryImage(
                                            section,
                                            image,
                                            {
                                                decorative: $event
                                            }
                                        )
                                    " />

                                Billedet er kun dekorativt

                            </label>

                        </div>

                    </div>

                </div>

            </div>

        </AdminCard>

        <!-- AUTOMATISKE OVERSKRIFTER -->
        <p v-if="sections.length"
           class="automatic-heading-note">

            Kontaktoplysninger, åbningstider og
            billedgallerier anvender automatisk H2,
            når de har en overskrift.

        </p>

        <!-- TOM TILSTAND -->
        <p v-if="!sections.length"
           class="help">

            Tilføj først indholdsmoduler i sideeditoren.

        </p>

        <p v-else-if="!editableSections.length"
           class="help">

            Siden har ingen moduler med
            SEO-indstillinger, der kan redigeres her.

        </p>

    </div>
</template>

<style scoped>
    .seo-sections {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    /* Vejledning */

    .heading-guide {
        padding: 16px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 12px;
        background: #f7f6f2;
    }

        .heading-guide h3,
        .section-intro h3 {
            margin: 0 0 10px;
            font-size: 15px;
            font-weight: 750;
        }

    .heading-list {
        display: grid;
        grid-template-columns: 30px minmax(0, 1fr);
        gap: 9px 10px;
        margin: 0 0 12px;
        font-size: 13px;
        line-height: 1.5;
    }

        .heading-list dt {
            font-weight: 750;
        }

        .heading-list dd {
            margin: 0;
            color: var(--huset-muted, #72706a);
        }

    .heading-guide .help {
        padding-top: 10px;
        border-top: 1px solid var(--huset-border, #dedbd3);
    }

    .help {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 13px;
        line-height: 1.5;
    }

    /* Moduler */

    .section-intro {
        margin-top: 4px;
    }

        .section-intro h3 {
            margin-bottom: 5px;
        }

    .seo-section {
        border-radius: 13px;
        box-shadow: none;
    }

    .section-heading {
        min-width: 0;
    }

        .section-heading h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 750;
        }

        .section-heading p {
            margin: 5px 0 0;
            color: var(--huset-muted, #72706a);
            font-size: 13px;
            overflow-wrap: anywhere;
        }

    .section-content {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    /* Billedoplysninger */

    .image-settings,
    .gallery-image {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding-top: 14px;
        border-top: 1px solid var(--huset-border, #dedbd3);
    }

    .thumbnail {
        display: block;
        width: 90px;
        height: 85px;
        flex: none;
        object-fit: cover;
        border-radius: 9px;
        background: #eeece6;
    }

    .image-fields {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
    }

    .checkbox-line {
        display: flex;
        align-items: center;
        gap: 9px;
        color: var(--huset-muted, #72706a);
        font-size: 13px;
        line-height: 1.4;
        cursor: pointer;
    }

    /* Galleri */

    .gallery-seo {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .gallery-image:first-child {
        padding-top: 0;
        border-top: 0;
    }

    /* Automatiske overskrifter */

    .automatic-heading-note {
        margin: 0;
        padding: 12px 14px;
        border-left: 3px solid #d5ccc2;
        border-radius: 0 8px 8px 0;
        background: #f7f6f2;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
        line-height: 1.5;
    }

    /* Mobil */

    @media (max-width: 600px) {
        .seo-sections {
            gap: 12px;
        }

        .heading-guide {
            padding: 13px;
        }

        .thumbnail {
            width: 65px;
            height: 65px;
        }

        .image-settings,
        .gallery-image {
            gap: 10px;
        }

        .section-content {
            gap: 14px;
        }
    }

    @media (max-width: 380px) {
        .image-settings,
        .gallery-image {
            flex-direction: column;
        }

        .image-fields {
            width: 100%;
        }
    }
</style>
