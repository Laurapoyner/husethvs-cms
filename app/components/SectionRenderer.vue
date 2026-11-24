
<script setup>
    defineProps({
        sections: {
            type: Array,
            default: () => []
        }
    })
</script>

<template>
    <template v-for="section in sections"
              :key="section.id">
        <HeroSection v-if="section.type === 'hero'"
                     :title="section.title"
                     :description="section.text"
                     :image="section.image" />

        <ImageTextSection v-else-if="section.type === 'imageText'"
                          :title="section.title"
                          :text="section.text"
                          :image="section.image"
                          :image-position="section.imagePosition" />

        <TextSection v-else-if="section.type === 'text'"
                     :title="section.title"
                     :text="section.text" />

        <OpeningHoursSection v-else-if="section.type === 'openingHours'"
                             :title="section.title"
                             :text="section.text"
                             :hours="section.hours" />

        <ContactSection v-else-if="section.type === 'contact'"
                        :title="section.title"
                        :text="section.text"
                        :contact="section.contact" />
    </template>
</template>
