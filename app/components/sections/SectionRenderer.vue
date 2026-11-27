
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

    const emit = defineEmits([
        'update:imageSettings',
        'select'
    ])
</script>

<template>
    <SectionDesignFrame v-for="section in sections"
                        :key="section.id"
                        :design="section.design">
        <!-- HERO -->
        <HeroSection v-if="section.type === 'hero'"
                     :title="section.title"
                     :description="section.text"
                     :image="section.image"
                     :image-settings="section.imageSettings"
                     :editable="editable"
                     :device="device"
                     @update:image-settings="
                emit(
                    'update:imageSettings',
                    section.id,
                    $event
                )
            "
                     @select="emit('select', section.id)" />

        <!-- BILLEDE OG TEKST -->
        <ImageTextSection v-else-if="section.type === 'imageText'"
                          :title="section.title"
                          :text="section.text"
                          :image="section.image"
                          :image-position="section.imagePosition"
                          :image-settings="section.imageSettings"
                          :editable="editable"
                          :device="device"
                          @update:image-settings="
                emit(
                    'update:imageSettings',
                    section.id,
                    $event
                )
            "
                          @select="emit('select', section.id)" />

        <!-- TEKST -->
        <TextSection v-else-if="section.type === 'text'"
                     :title="section.title"
                     :text="section.text" />

        <!-- ÅBNINGSTIDER -->
        <OpeningHoursSection v-else-if="section.type === 'openingHours'"
                             :title="section.title"
                             :text="section.text"
                             :hours="section.hours" />

        <!-- KONTAKT -->
        <ContactSection v-else-if="section.type === 'contact'"
                        :title="section.title"
                        :text="section.text"
                        :contact="section.contact" />

        <!-- BILLEDGALLERI -->
        <GallerySection v-else-if="section.type === 'gallery'"
                        :title="section.title"
                        :text="section.text"
                        :images="section.images"
                        :layout="section.galleryLayout"
                        :columns="section.galleryColumns" />
    </SectionDesignFrame>
</template>
