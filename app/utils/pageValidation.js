
export function getTitleError(value) {
    const title = String(value ?? '').trim()

    if (!title) {
        return 'Skriv en titel til siden.'
    }

    if (title.length > 200) {
        return 'Titlen må højst være 200 tegn.'
    }

    return ''
}

export function getSlugError(value) {
    const slug = String(value ?? '').trim()

    if (!slug) {
        return 'Skriv en URL til siden, f.eks. om-os.'
    }

    if (slug.length > 200) {
        return 'URL’en må højst være 200 tegn.'
    }

    if (/\s/.test(slug)) {
        return 'Brug bindestreger i stedet for mellemrum, f.eks. om-os.'
    }

    if (/[A-ZÆØÅæøå]/.test(slug)) {
        return 'Brug kun små bogstaver fra a-z, tal og bindestreger.'
    }

    if (!/^[a-z0-9-]+$/.test(slug)) {
        return 'URL’en må kun indeholde a-z, 0-9 og bindestreger.'
    }

    return ''
}

export function getPageFieldErrors(title, slug) {
    return {
        title: getTitleError(title),
        slug: getSlugError(slug)
    }
}

// Omsætter tekniske API-fejl til forståelige beskeder.
export function getPageRequestError(error, action = 'gemmes') {
    const status =
        error?.statusCode ??
        error?.response?.status ??
        error?.status

    if (status === 409) {
        return 'Denne URL bruges allerede. Vælg en anden URL.'
    }

    if (status === 400) {
        return 'Der er ugyldige oplysninger. Kontrollér felterne og prøv igen.'
    }

    if (status === 401 || status === 403) {
        return 'Du har ikke adgang. Log ind igen og prøv igen.'
    }

    if (status === 429) {
        return 'For mange forsøg. Prøv igen senere.'
    }

    if (!status || status >= 500) {
        return `Siden kunne ikke ${action}. Kontrollér forbindelsen og prøv igen.`
    }

    return `Siden kunne ikke ${action}. Prøv igen.`
}
