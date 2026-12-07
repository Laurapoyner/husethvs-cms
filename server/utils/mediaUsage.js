
function sameImage(value, url) {
    if (typeof value !== 'string') return false

    const normalized = value.trim()

    return normalized === url ||
        (
            normalized.endsWith(url) &&
            /^https?:\/\/[^/]+\/api\/images\//i.test(normalized)
        )
}

// Fælles funktion til både visning og sletning.
// Den finder også SEO-delingsbilleder, logo og favicon.
export async function getMediaUsage(db, imageUrls) {
    const usage = new Map(
        imageUrls.map(url => [url, []])
    )

    if (imageUrls.length === 0) return usage

    const [pages, settings] = await Promise.all([
        db.collection('pages')
            .find({})
            .project({
                title: 1,
                slug: 1,
                status: 1,
                sections: 1,
                sectionSeo: 1,
                seo: 1
            })
            .toArray(),

        db.collection('siteSettings')
            .findOne(
                { _id: 'main' },
                {
                    projection: {
                        logoUrl: 1,
                        faviconUrl: 1
                    }
                }
            )
    ])

    function record(value, entry) {
        for (const url of imageUrls) {
            if (sameImage(value, url)) {
                usage.get(url).push(entry)
            }
        }
    }

    for (const page of pages) {
        const pageId = String(page._id)

        const status = page.status === 'published'
            ? 'published'
            : 'draft'

        const common = {
            pageId,
            pageTitle:
                page.title ||
                page.slug ||
                'Unavngiven side',
            status,
            editUrl: `/admin/pages/${pageId}`,
            seoUrl: `/admin/pages/${pageId}/seo`
        }

        for (const section of page.sections ?? []) {
            const sectionSeo =
                page.sectionSeo?.[section.id] ?? {}

            const before = new Map(
                imageUrls.map(url => [
                    url,
                    usage.get(url).length
                ])
            )

            // Hero og billede/tekst
            if (
                section.type === 'hero' ||
                section.type === 'imageText'
            ) {
                record(section.image, {
                    ...common,
                    type: section.type === 'hero'
                        ? 'Hero'
                        : 'Billede og tekst',
                    missingAlt:
                        sectionSeo.decorative !== true &&
                        !String(
                            sectionSeo.imageAlt ??
                            section.imageAlt ??
                            ''
                        ).trim()
                })
            }

            // Galleri
            if (section.type === 'gallery') {
                for (const image of section.images ?? []) {
                    const seo =
                        sectionSeo.images?.[image.id] ?? {}

                    record(image.url, {
                        ...common,
                        type: 'Galleri',
                        missingAlt:
                            seo.decorative !== true &&
                            !String(
                                seo.alt ??
                                image.alt ??
                                ''
                            ).trim()
                    })
                }
            }

            // Sikkerhedsnet for andre billedfelter
            // i eksisterende eller fremtidige moduler.
            function scan(value, depth = 0) {
                if (depth > 12 || value == null) return

                if (typeof value === 'string') {
                    for (const url of imageUrls) {
                        if (
                            sameImage(value, url) &&
                            usage.get(url).length ===
                            before.get(url)
                        ) {
                            usage.get(url).push({
                                ...common,
                                type: 'Indholdsmodul',
                                missingAlt: false
                            })
                        }
                    }
                } else if (Array.isArray(value)) {
                    value.forEach(item =>
                        scan(item, depth + 1)
                    )
                } else if (typeof value === 'object') {
                    Object.values(value).forEach(item =>
                        scan(item, depth + 1)
                    )
                }
            }

            scan(section)
        }

        // Et billede kan også bruges til deling
        // på sociale medier, selv uden et modul.
        record(page.seo?.ogImage, {
            ...common,
            type: 'Delingsbillede (SEO)',
            missingAlt: false
        })
    }

    // Logo og favicon vises også offentligt.
    if (settings) {
        for (const [field, type] of [
            ['logoUrl', 'Logo'],
            ['faviconUrl', 'Favicon']
        ]) {
            record(settings[field], {
                pageId: null,
                pageTitle: 'Hjemmesideindstillinger',
                type,
                status: 'published',
                missingAlt: false,
                editUrl: '/admin/settings',
                seoUrl: null
            })
        }
    }

    return usage
}
