
<script setup>import { computed } from 'vue'

const props = defineProps({
    page: {
        type: Object,
        required: true
    },
    seo: {
        type: Object,
        required: true
    },
    sectionSeo: {
        type: Object,
        default: () => ({})
    }
})

const checks = computed(() => {
    const result = []
    const sections = props.page.sections || []

    function add(ok, success, failure) {
        result.push({
            ok,
            text: ok ? success : failure
        })
    }

    add(
        Boolean(props.seo.title?.trim()),
        'SEO-titel er udfyldt',
        'SEO-titel mangler'
    )

    add(
        Boolean(props.seo.description?.trim()),
        'Meta description er udfyldt',
        'Meta description mangler'
    )

    const headings = sections
        .filter(section => section.title?.trim())
        .map(section => {
            if (
                !['hero', 'imageText', 'text']
                    .includes(section.type)
            ) {
                return 'h2'
            }

            return props.sectionSeo[section.id]?.headingLevel ||
                section.headingLevel ||
                (section.type === 'hero' ? 'h1' : 'h2')
        })

    const h1Count = headings.filter(
        level => level === 'h1'
    ).length

    add(
        h1Count === 1,
        'Siden har én hovedoverskrift (H1)',
        h1Count === 0
            ? 'Siden mangler en H1'
            : `Siden har ${h1Count} H1-overskrifter`
    )

    let imagesToDescribe = 0
    let missingAlt = 0

    for (const section of sections) {
        const settings =
            props.sectionSeo[section.id] || {}

        if (
            ['hero', 'imageText'].includes(section.type) &&
            section.image
        ) {
            imagesToDescribe++

            const alt = settings.imageAlt ??
                section.imageAlt ?? ''

            if (!settings.decorative && !alt.trim()) {
                missingAlt++
            }
        }

        if (section.type === 'gallery') {
            for (const image of section.images || []) {
                if (!image.url) continue

                imagesToDescribe++

                const imageSettings =
                    settings.images?.[image.id] || {}

                const alt = imageSettings.alt ??
                    image.alt ?? ''

                if (
                    !imageSettings.decorative &&
                    !alt.trim()
                ) {
                    missingAlt++
                }
            }
        }
    }

    add(
        missingAlt === 0,
        `${imagesToDescribe} billeder er gennemgået`,
        `${missingAlt} billeder mangler alt-tekst eller markering som dekorative`
    )

    add(
        props.seo.noIndex !== true,
        'Siden er tilladt til indeksering',
        'Noindex er aktiveret for siden'
    )

    return result
})</script>

<template>
    <section class="analysis">
        <div class="analysis-header">
            <h2>SEO-kontrol</h2>

            <span>
                {{ checks.filter(check => check.ok).length }}
                / {{ checks.length }} kontroller
            </span>
        </div>

        <p class="description">
            Kontrollen er vejledende. Den garanterer
            ikke en bestemt placering på Google.
        </p>

        <div v-for="(check, index) in checks"
             :key="index"
             class="check">
            <span class="indicator"
                  :class="{ 'indicator--ok': check.ok }"
                  aria-hidden="true">
                {{ check.ok ? '✓' : '!' }}
            </span>

            <span>{{ check.text }}</span>
        </div>
    </section>
</template>

<style scoped>
    .analysis {
        padding: 24px;
        background: white;
        border: 1px solid #dedbd3;
        border-radius: 18px;
    }

    .analysis-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
    }

        .analysis-header h2 {
            margin: 0;
        }

        .analysis-header span,
        .description {
            color: #72706a;
            font-size: 13px;
        }

    .description {
        line-height: 1.5;
        margin: 12px 0 18px;
    }

    .check {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 11px 0;
        border-top: 1px solid #eeece6;
        font-size: 13px;
    }

    .indicator {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        flex: none;
        border-radius: 50%;
        color: #8a6418;
        background: #f4ecd8;
        font-weight: 700;
    }

    .indicator--ok {
        color: #1d6b45;
        background: #e5f2eb;
    }
</style>
