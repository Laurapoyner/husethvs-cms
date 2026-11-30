
<script setup>
    import AdminContactEditor from '~/components/admin/sections/editors/ContactEditor.vue'
    import AdminOpeningHoursEditor from '~/components/admin/sections/editors/OpeningHoursEditor.vue'
    import AdminGalleryEditor from '~/components/admin/sections/editors/GalleryEditor.vue'
    import AdminImagePicker from '~/components/admin/media/ImagePicker.vue'
    import AdminSectionDesignEditor from '~/components/admin/sections/editors/SectionDesignEditor.vue'
    import AdminImagePositionEditor from '~/components/admin/sections/editors/ImagePositionEditor.vue'

    defineProps({
        section: {
            type: Object,
            required: true
        }
    })

    const imagePositions = [
        { value: 'left', label: 'Venstre' },
        { value: 'right', label: 'Højre' }
    ]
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
                placering her eller direkte i live preview.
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
</style>
