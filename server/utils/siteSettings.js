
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
    },
    footer: {
        showAddress: true,
        showPhone: false,
        showEmail: false,
        showSocialLinks: false
    },
    // Tom farve betyder: brug hjemmesidens standardfarve.
    headerStyle: {
        backgroundColor: '',
        alignment: 'center',
        spacing: 'normal',
        logoSize: 'normal'
    },
    footerStyle: {
        backgroundColor: '',
        alignment: 'center',
        spacing: 'normal',
        iconSize: 'normal'
    }
}

export const fontOptions = {
    system: 'Arial, Helvetica, sans-serif',
    modern: 'Inter, Arial, sans-serif',
    classic: 'Georgia, Times New Roman, serif'
}

export function normalizeSiteSettings(value = {}) {
    return {
        siteName:
            value.siteName ?? defaultSiteSettings.siteName,

        logoUrl:
            value.logoUrl ?? defaultSiteSettings.logoUrl,

        faviconUrl:
            value.faviconUrl ?? defaultSiteSettings.faviconUrl,

        colors: {
            ...defaultSiteSettings.colors,
            ...(value.colors ?? {})
        },

        typography: {
            ...defaultSiteSettings.typography,
            ...(value.typography ?? {})
        },

        footer: Object.fromEntries(
            Object.entries(defaultSiteSettings.footer).map(
                ([key, defaultValue]) => [
                    key,
                    typeof value.footer?.[key] === 'boolean'
                        ? value.footer[key]
                        : defaultValue
                ]
            )
        ),

        // Kun kendte designfelter medtages.
        headerStyle: {
            backgroundColor:
                value.headerStyle?.backgroundColor ?? '',
            alignment:
                value.headerStyle?.alignment ?? 'center',
            spacing:
                value.headerStyle?.spacing ?? 'normal',
            logoSize:
                value.headerStyle?.logoSize ?? 'normal'
        },

        footerStyle: {
            backgroundColor:
                value.footerStyle?.backgroundColor ?? '',
            alignment:
                value.footerStyle?.alignment ?? 'center',
            spacing:
                value.footerStyle?.spacing ?? 'normal',
            iconSize:
                value.footerStyle?.iconSize ?? 'normal'
        }
    }
}

export function isValidMediaUrl(url) {
    return (
        typeof url === 'string' &&
        (
            url === '' ||
            /^\/api\/images\/[a-f0-9]{24}$/i.test(url)
        )
    )
}

const validHex = value =>
    typeof value === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(value)

const validBackground = value =>
    value === '' || validHex(value)

function validateDesign(settings) {
    const header = settings.headerStyle
    const footer = settings.footerStyle

    if (
        !header ||
        !validBackground(header.backgroundColor) ||
        !['left', 'center', 'right'].includes(header.alignment) ||
        !['compact', 'normal', 'spacious'].includes(header.spacing) ||
        !['small', 'normal', 'large'].includes(header.logoSize)
    ) {
        return 'Headerens designindstillinger er ugyldige.'
    }

    if (
        !footer ||
        !validBackground(footer.backgroundColor) ||
        !['left', 'center', 'right'].includes(footer.alignment) ||
        !['compact', 'normal', 'spacious'].includes(footer.spacing) ||
        !['small', 'normal', 'large'].includes(footer.iconSize)
    ) {
        return 'Footerens designindstillinger er ugyldige.'
    }

    return ''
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
        if (!validHex(value)) {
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

    if (
        !settings.footer ||
        Object.keys(defaultSiteSettings.footer).some(
            key => typeof settings.footer[key] !== 'boolean'
        )
    ) {
        return 'Footerindstillingerne er ugyldige.'
    }

    return validateDesign(settings)
}
