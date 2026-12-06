
<script setup>
    import AltTextGuide from '~/components/admin/media/AltTextGuide.vue'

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

    // Opdaterer kun SEO, ikke modulets indhold.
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
        <p class="intro">
            Vælg overskriftsniveauer og beskriv billederne.
            Ændringerne påvirker HTML og tilgængelighed,
            men ikke modulernes visuelle design.
        </p>

        <!-- FÆLLES ALT-GUIDE -->
        <AltTextGuide />

        <div v-for="(section, index) in sections"
             :key="section.id"
             class="seo-section">
            <div class="section-header">
                <strong>
                    {{ index + 1 }}.
                    {{ section.title || section.type }}
                </strong>

                <small>
                    {{ section.type }}
                </small>
            </div>

            <!-- OVERSKRIFTSNIVEAU -->
            <div v-if="
                    hasHeadingChoice(section) &&
                    section.title
                "
                 class="field">
                <label :for="`heading-${section.id}`">
                    Overskriftsniveau
                </label>

                <select :id="`heading-${section.id}`"
                        :value="getHeading(section)"
                        @change="
                        updateSection(section, {
                            headingLevel: $event.target.value
                        })
                    ">
                    <option value="h1">
                        H1 – Hovedoverskrift
                    </option>

                    <option value="h2">
                        H2 – Sektionsoverskrift
                    </option>

                    <option value="h3">
                        H3 – Underoverskrift
                    </option>
                </select>
            </div>

            <p v-else-if="section.title"
               class="help">
                Dette modul bruger H2 som standard.
            </p>

            <!-- HERO / BILLEDE OG TEKST -->
            <div v-if="hasMainImage(section)"
                 class="image-settings">
                <img :src="section.image"
                     alt=""
                     class="thumbnail" />

                <div class="image-fields">
                    <label :for="`alt-${section.id}`">
                        Billedets ALT-tekst
                    </label>

                    <input :id="`alt-${section.id}`"
                           :value="getImageAlt(section)"
                           :disabled="isDecorative(section)"
                           maxlength="200"
                           placeholder="Beskriv billedets indhold"
                           @input="
                            updateSection(section, {
                                imageAlt: $event.target.value
                            })
                        " />

                    <label class="checkbox-line">
                        <input type="checkbox"
                               :checked="isDecorative(section)"
                               @change="
                                updateSection(section, {
                                    decorative: $event.target.checked
                                })
                            " />

                        Billedet er kun dekorativt
                    </label>
                </div>
            </div>

            <!-- GALLERI -->
            <div v-if="
                    section.type === 'gallery' &&
                    section.images?.length
                "
                 class="gallery-seo">
                <strong>
                    Galleriets billeder
                </strong>

                <div v-for="(image, imageIndex) in section.images"
                     :key="image.id"
                     class="gallery-image">
                    <img :src="image.url"
                         alt=""
                         class="thumbnail" />

                    <div class="image-fields">
                        <label :for="`gallery-alt-${image.id}`">
                            Billede {{ imageIndex + 1 }}
                            – ALT-tekst
                        </label>

                        <input :id="`gallery-alt-${image.id}`"
                               :value="
                                getGalleryAlt(section, image)
                            "
                               :disabled="
                                isGalleryDecorative(
                                    section,
                                    image
                                )
                            "
                               maxlength="200"
                               placeholder="Beskriv billedet"
                               @input="
                                updateGalleryImage(
                                    section,
                                    image,
                                    {
                                        alt: $event.target.value
                                    }
                                )
                            " />

                        <label class="checkbox-line">
                            <input type="checkbox"
                                   :checked="
                                    isGalleryDecorative(
                                        section,
                                        image
                                    )
                                "
                                   @change="
                                    updateGalleryImage(
                                        section,
                                        image,
                                        {
                                            decorative:
                                                $event.target.checked
                                        }
                                    )
                                " />

                            Dekorativt billede
                        </label>
                    </div>
                </div>
            </div>
        </div>

        <p v-if="sections.length === 0"
           class="help">
            Tilføj først indholdsmoduler i sideeditoren.
        </p>
    </div>
</template>

<style scoped>
    .seo-sections {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .intro,
    .help {
        margin: 0;
        color: #72706a;
        font-size: 13px;
        line-height: 1.5;
    }

    .seo-section {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 18px;
        border: 1px solid #dedbd3;
        border-radius: 14px;
        background: #fff;
    }

    .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
    }

        .section-header small {
            color: #72706a;
        }

    .field,
    .image-fields {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

        .field label,
        .image-fields > label:first-child {
            font-size: 13px;
            font-weight: 600;
        }

        .field select,
        .image-fields input[type="text"],
        .image-fields input:not([type]) {
            width: 100%;
            min-height: 42px;
            padding: 10px 12px;
            border: 1px solid #dedbd3;
            border-radius: 10px;
            background: white;
            color: #191919;
            font: inherit;
            box-sizing: border-box;
        }

    .image-settings,
    .gallery-image {
        display: flex;
        align-items: flex-start;
        gap: 14px;
    }

    .thumbnail {
        width: 100px;
        height: 85px;
        flex: none;
        object-fit: cover;
        border-radius: 10px;
        background: #eeece6;
    }

    .image-fields {
        flex: 1;
    }

    .checkbox-line {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 12px;
        color: #72706a;
    }

    .gallery-seo {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .gallery-image {
        padding-top: 12px;
        border-top: 1px solid #eeece6;
    }

    @media (max-width: 600px) {
        .image-settings,
        .gallery-image {
            flex-direction: column;
        }
    }
</style>
