
export const defaultSiteSettings = {
    siteName: 'HUSET',
    logoUrl: '',
    faviconUrl: '',
    colors: {
        primary: '#242321',
        background: '#FFFFFF',
        text: '#222222',
        surface: '#F6F4EF'
    },
    typography: {
        fontFamily: 'system'
    }
}

export const fontOptions = {
    system: 'Arial, Helvetica, sans-serif',
    modern: 'Inter, Arial, sans-serif',
    classic: 'Georgia, Times New Roman, serif'
}

// Returnerer sikre og komplette indstillinger.
export function normalizeSiteSettings(value = {}) {
    return {
        siteName:
            value.siteName ??
            defaultSiteSettings.siteName,

        logoUrl:
            value.logoUrl ??
            defaultSiteSettings.logoUrl,

        faviconUrl:
            value.faviconUrl ??
            defaultSiteSettings.faviconUrl,

        colors: {
            ...defaultSiteSettings.colors,
            ...(value.colors ?? {})
        },

        typography: {
            ...defaultSiteSettings.typography,
            ...(value.typography ?? {})
        }
    }
}

// Billeder skal komme fra CMS'ets eget mediebibliotek.
export function isValidMediaUrl(url) {
    return (
        typeof url === 'string' &&
        (
            url === '' ||
            /^\/api\/images\/[a-f0-9]{24}$/i.test(url)
        )
    )
}

export function validateSiteSettings(settings) {
    if (
        typeof settings?.siteName !== 'string' ||
        !settings.siteName.trim() ||
        settings.siteName.length > 100
    ) {
        return 'Hjemmesidens navn skal være mellem 1 og 100 tegn.'
    }

    if (
        !isValidMediaUrl(settings.logoUrl) ||
        !isValidMediaUrl(settings.faviconUrl)
    ) {
        return 'Logo og favicon skal vælges fra mediebiblioteket.'
    }

    for (const [name, value] of Object.entries(
        settings.colors ?? {}
    )) {
        if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
            return `Farven "${name}" skal være en gyldig HEX-farve.`
        }
    }

    if (
        !Object.hasOwn(
            fontOptions,
            settings.typography?.fontFamily
        )
    ) {
        return 'Vælg en af de tilgængelige skrifttyper.'
    }

    return ''
}
