export const CTA_SECTION_TYPES = [
    'hero',
    'imageText',
    'text'
]

// Standardindstillinger for en knap.
export function createCta() {
    return {
        text: '',
        linkType: 'internal',
        target: '',
        variant: 'filled'
    }
}

// Omdanner knappens destination til et gyldigt link.
export function getCtaHref(cta) {
    if (typeof cta?.target !== 'string') return ''

    const target = cta.target.trim()

    if (!target || target.length > 2000) return ''

    // Interne sider.
    if (cta.linkType === 'internal') {
        if (!/^[a-z0-9-]{1,200}$/.test(target)) {
            return ''
        }

        return target === 'forside'
            ? '/'
            : `/${target}`
    }

    // Eksterne hjemmesider.
    if (
        cta.linkType !== 'external' ||
        !/^https?:\/\//i.test(target) ||
        /[\u0000-\u0020\u007f\\]/.test(target)
    ) {
        return ''
    }

    try {
        const url = new URL(target)

        return (
            ['http:', 'https:'].includes(url.protocol) &&
            !url.username &&
            !url.password
        )
            ? url.href
            : ''
    } catch {
        return ''
    }
}

// Validerer knappens indstillinger.
export function isValidCta(cta) {
    if (cta == null) return true

    return (
        typeof cta === 'object' &&
        !Array.isArray(cta) &&
        typeof cta.text === 'string' &&
        cta.text.trim().length > 0 &&
        cta.text.length <= 80 &&
        ['filled', 'outline'].includes(cta.variant) &&
        Boolean(getCtaHref(cta))
    )
}