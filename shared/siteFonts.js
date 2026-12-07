
// Hjemmesidens tilgængelige skrifttyper.
export const siteFonts = [
    {
        value: 'system',
        label: 'Arial – Standard',
        family: 'Arial, Helvetica, sans-serif'
    },
    {
        value: 'modern',
        label: 'Inter – Moderne',
        family: '"Inter Variable", Arial, sans-serif'
    },
    {
        value: 'montserrat',
        label: 'Montserrat – Minimalistisk',
        family: '"Montserrat Variable", Arial, sans-serif'
    },
    {
        value: 'poppins',
        label: 'Poppins – Blød og moderne',
        family: 'Poppins, Arial, sans-serif'
    },
    {
        value: 'classic',
        label: 'Georgia – Klassisk',
        family: 'Georgia, Times New Roman, serif'
    },
    {
        value: 'playfair',
        label: 'Playfair Display – Eksklusiv',
        family: '"Playfair Display Variable", Georgia, serif'
    },
    {
        value: 'lora',
        label: 'Lora – Elegant',
        family: '"Lora Variable", Georgia, serif'
    }
]

// Skrifttyper til rendering og servervalidering.
export const siteFontOptions = Object.fromEntries(
    siteFonts.map(font => [
        font.value,
        font.family
    ])
)

// Valgmuligheder til dropdown.
export const siteFontChoices = siteFonts.map(font => ({
    value: font.value,
    label: font.label
}))
