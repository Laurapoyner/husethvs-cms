import { createDefaultHours } from './sectionHelpers.js'

// Appens to eksisterende formater:
// Section: { name, open, close, closed }
// Virksomhedsdata: { day, opens, closes, closed }
// Bevarer begge formater – ingen ændring af gemte MongoDB-dokumenter.
export const WEEKDAYS = Object.freeze([
    { day: 'Monday', name: 'Mandag' },
    { day: 'Tuesday', name: 'Tirsdag' },
    { day: 'Wednesday', name: 'Onsdag' },
    { day: 'Thursday', name: 'Torsdag' },
    { day: 'Friday', name: 'Fredag' },
    { day: 'Saturday', name: 'Lørdag' },
    { day: 'Sunday', name: 'Søndag' }
])

function validTime(value, fallback) {
    return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
        ? value
        : fallback
}

export function createSectionHours() {
    return createDefaultHours()
}

export function createBusinessHours() {
    return WEEKDAYS.map(({ day }) => ({
        day,
        opens: '10:00',
        closes: '17:00',
        closed: day === 'Saturday' || day === 'Sunday'
    }))
}

// Omregn virksomhedsdata til sidemodulets feltnavne.
export function toSectionHours(businessHours = []) {
    const entries = Array.isArray(businessHours) ? businessHours : []
    const byDay = new Map(entries.map(item => [item?.day, item]))
    return WEEKDAYS.map(({ day, name }) => {
        const source = byDay.get(day)
        return {
            name,
            open: validTime(source?.opens, '10:00'),
            close: validTime(source?.closes, '17:00'),
            closed: typeof source?.closed === 'boolean' ? source.closed : day === 'Sunday'
        }
    })
}

// Omregn et sidemodul til virksomhedsdataenes feltnavne.
export function toBusinessHours(sectionHours = []) {
    const entries = Array.isArray(sectionHours) ? sectionHours : []
    const byName = new Map(entries.map(item => [item?.name, item]))
    return WEEKDAYS.map(({ day, name }) => {
        const source = byName.get(name)
        return {
            day,
            opens: validTime(source?.open, '10:00'),
            closes: validTime(source?.close, '17:00'),
            closed: typeof source?.closed === 'boolean'
                ? source.closed
                : day === 'Saturday' || day === 'Sunday'
        }
    })
}
