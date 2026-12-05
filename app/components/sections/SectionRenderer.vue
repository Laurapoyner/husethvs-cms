
<script setup>
    import SectionDesignFrame from '~/components/sections/SectionDesignFrame.vue'
    import HeroSection from '~/components/sections/HeroSection.vue'
    import ImageTextSection from '~/components/sections/ImageTextSection.vue'
    import TextSection from '~/components/sections/TextSection.vue'
    import OpeningHoursSection from '~/components/sections/OpeningHoursSection.vue'
    import ContactSection from '~/components/sections/ContactSection.vue'
    import GallerySection from '~/components/sections/GallerySection.vue'

    defineProps({
        sections: {
            type: Array,
            default: () => []
        },
        editable: {
            type: Boolean,
            default: false
        },
        device: {
            type: String,
            default: 'auto'
        }
    })

    // Genbrug det eksisterende API med virksomhedsoplysninger.
    const { data: siteSettings } = await useFetch('/api/site-settings')

    // Vælg kontaktoplysninger ud fra modulets indstilling.
    function contactFor(section) {
        return section.useBusinessDefaults === true
            ? (siteSettings.value?.standardContact ?? {})
            : (section.contact ?? {})
    }

    // Vælg åbningstider ud fra modulets indstilling.
    function hoursFor(section) {
        return section.useBusinessDefaults === true
            ? (siteSettings.value?.standardHours ?? [])
            : (section.hours ?? [])
    }

    const emit = defineEmits([
        'update:imageSettings',
        'select'
    ])
</script>

<template>
    <SectionDesignFrame v-for="section in sections"
                        :key="section.id"
                        :design="section.design">

        <HeroSection v-if="section.type === 'hero'"
                     :title="section.title"
                     :description="section.text"
                     :heading-level="section.headingLevel || 'h1'"
                     :image="section.image"
                     :image-alt="section.imageAlt ?? ''"
                     :image-settings="section.imageSettings"
                     :editable="editable"
                     :device="device"
                     @update:image-settings="
                         emit('update:imageSettings', section.id, $event)
                     "
                     @select="emit('select', section.id)" />

        <ImageTextSection v-else-if="section.type === 'imageText'"
                          :title="section.title"
                          :text="section.text"
                          :heading-level="section.headingLevel || 'h2'"
                          :image="section.image"
                          :image-alt="section.imageAlt ?? ''"
                          :image-position="section.imagePosition"
                          :image-settings="section.imageSettings"
                          :editable="editable"
                          :device="device"
                          @update:image-settings="
                              emit('update:imageSettings', section.id, $event)
                          "
                          @select="emit('select', section.id)" />

        <TextSection v-else-if="section.type === 'text'"
                     :title="section.title"
                     :text="section.text"
                     :heading-level="section.headingLevel || 'h2'" />

        <!-- Brug standardåbningstider eller egne tider -->
        <OpeningHoursSection v-else-if="section.type === 'openingHours'"
                             :title="section.title"
                             :text="section.text"
                             :hours="hoursFor(section)" />

        <!-- Brug standardkontakt eller egne oplysninger -->
        <ContactSection v-else-if="section.type === 'contact'"
                        :title="section.title"
                        :text="section.text"
                        :contact="contactFor(section)" />

        <GallerySection v-else-if="section.type === 'gallery'"
                        :title="section.title"
                        :text="section.text"
                        :images="section.images"
                        :layout="section.galleryLayout"
                        :columns="section.galleryColumns" />
    </SectionDesignFrame>
</template>
