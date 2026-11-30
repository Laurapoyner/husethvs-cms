
import { computed, unref } from 'vue'

export function usePageSeo(pageRef) {
    const config = useRuntimeConfig()
    const requestUrl = useRequestURL()

    // På produktion bør siteUrl være dit faste domæne.
    const siteUrl = (
        config.public.siteUrl || requestUrl.origin
    ).replace(/\/+$/, '')

    const page = computed(() => unref(pageRef))

    const seo = computed(() =>
        page.value?.seo ?? {}
    )

    const canonical = computed(() => {
        const slug = page.value?.slug

        const path =
            !slug || slug === 'forside'
                ? '/'
                : `/${slug}`

        return `${siteUrl}${path}`
    })

    const title = computed(() =>
        seo.value.title?.trim() ||
        page.value?.title ||
        'Hjemmeside'
    )

    const description = computed(() =>
        seo.value.description?.trim() || ''
    )

    const ogTitle = computed(() =>
        seo.value.ogTitle?.trim() ||
        title.value
    )

    const ogDescription = computed(() =>
        seo.value.ogDescription?.trim() ||
        description.value
    )

    const ogImage = computed(() => {
        const image = seo.value.ogImage

        if (!image) return undefined

        // MongoDB gemmer relative billed-URL'er.
        return new URL(image, siteUrl).href
    })

    const noIndex = computed(() =>
        !page.value || seo.value.noIndex === true
    )

    // Nuxt opretter SEO-tags i sidens <head>.
    useSeoMeta({
        title: () => title.value,
        description: () => description.value,

        robots: () =>
            noIndex.value
                ? 'noindex, nofollow'
                : 'index, follow',

        ogType: 'website',
        ogTitle: () => ogTitle.value,
        ogDescription: () => ogDescription.value,
        ogUrl: () => canonical.value,
        ogImage: () => ogImage.value,

        twitterCard: () =>
            ogImage.value
                ? 'summary_large_image'
                : 'summary',

        twitterTitle: () => ogTitle.value,
        twitterDescription: () => ogDescription.value,
        twitterImage: () => ogImage.value
    })

    useHead(() => ({
        link: [
            {
                rel: 'canonical',
                href: canonical.value
            }
        ]
    }))

    return {
        title,
        description,
        canonical,
        noIndex
    }
}
