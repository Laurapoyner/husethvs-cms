
<script setup>
    import { computed } from 'vue'

    const props = defineProps({
        design: {
            type: Object,
            default: () => ({})
        }
    })

    // Fælles designindstillinger for alle moduler
    const background = computed(
        () => props.design?.backgroundColor ?? null
    )

    const foreground = computed(
        () => props.design?.textColor ?? null
    )

    // Tilføjer kun farver, som brugeren selv har valgt
    const frameStyle = computed(() => ({
        ...(background.value
            ? { '--section-background': background.value }
            : {}),

        ...(foreground.value
            ? { '--section-foreground': foreground.value }
            : {})
    }))
</script>

<template>
    <div class="section-design-frame"
         :class="{
            'has-background': background !== null,
            'has-foreground': foreground !== null
        }"
         :style="frameStyle">
        <slot />
    </div>
</template>

<style scoped>
    .section-design-frame {
        width: 100%;
        min-width: 0;
    }

        /* Baggrund på HELE modulets bredde */
        .section-design-frame.has-background {
            background-color: var(--section-background);
        }

            /* Fjerner indre baggrunde, når en farve er valgt */
            .section-design-frame.has-background :deep(> section) {
                background-color: transparent !important;
            }

        /* Sætter standardtekstfarven i modulet */
        .section-design-frame.has-foreground {
            color: var(--section-foreground);
        }

            .section-design-frame.has-foreground :deep(> section) {
                color: var(--section-foreground) !important;
            }

            /* Overskrifter skal også skifte farve */
            .section-design-frame.has-foreground :deep(h1),
            .section-design-frame.has-foreground :deep(h2),
            .section-design-frame.has-foreground :deep(h3),
            .section-design-frame.has-foreground :deep(h4),
            .section-design-frame.has-foreground :deep(h5),
            .section-design-frame.has-foreground :deep(h6) {
                color: var(--section-foreground) !important;
            }

            /* Brødtekst og øvrigt almindeligt tekstindhold */
            .section-design-frame.has-foreground :deep(p),
            .section-design-frame.has-foreground :deep(li),
            .section-design-frame.has-foreground :deep(a) {
                color: var(--section-foreground) !important;
            }
</style>
