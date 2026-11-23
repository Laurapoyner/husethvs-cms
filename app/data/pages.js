
// Midlertidige data til udvikling af CMS'et
// Senere bliver siderne gemt i MongoDB

export const pages = [
    {
        id: 'home',
        title: 'Forside',
        slug: '',
        showInNavigation: true,


        // Publicering (implementeres i Sprint 3)
        status: 'draft',

        // SEO-oplysninger (implementeres i Sprint 3)
        seo: {
            title: 'HUSET Men & Women | Hvide Sande',
            description: 'Mode til mænd og kvinder i Hvide Sande.'
        },


        sections: [
            {
                id: 'hero-1',
                type: 'hero',
                title: 'HUSET Men & Women',
                text: 'Mode og inspiration i Hvide Sande',
                image: '/images/hero.jpg'
            },

            {
                id: 'image-text-1',
                type: 'imageText',
                title: 'Velkommen til HUSET',
                text: 'Find inspiration til både dame- og herretøj.',
                image: '/images/hero.jpg',
                imagePosition: 'right'
            },

            {
                id: 'text-1',
                type: 'text',
                title: 'Velkommen til HUSET',
                text: 'Vi glæder os til at byde dig velkommen.'
            }
        ]
    },
    {
       
{
        id: 'about',
        title: 'Om os',
        slug: 'om-os',
        showInNavigation: true,
        status: 'draft',

        seo: {
            title: 'Om HUSET | Hvide Sande',
            description: 'Læs mere om HUSET Men & Women i Hvide Sande.'
        },

        sections: []
    },

    {
        id: 'contact',
        title: 'Kontakt',
        slug: 'kontakt',
        showInNavigation: true,
        status: 'draft',

        seo: {
            title: 'Kontakt HUSET | Hvide Sande',
            description: 'Find adresse og kontaktoplysninger til HUSET.'
        },

        sections: []
    }

]
