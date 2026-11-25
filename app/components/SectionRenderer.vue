
<script setup>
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
    <template v-for="section in sections"
              :key="section.id">
        <HeroSection v-if="section.type === 'hero'"
                     :title="section.title"
                     :description="section.text"
                     :image="section.image"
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
                          :image="section.image"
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
                     :text="section.text" />

        <OpeningHoursSection v-else-if="section.type === 'openingHours'"
                             :title="section.title"
                             :text="section.text"
                             :hours="section.hours" />

        <ContactSection v-else-if="section.type === 'contact'"
                        :title="section.title"
                        :text="section.text"
                        :contact="section.contact" />

        <GallerySection v-else-if="section.type === 'gallery'"
                        :title="section.title"
                        :text="section.text"
                        :images="section.images"
                        :layout="section.galleryLayout"
                        :columns="section.galleryColumns" />
    </template>
</template>
