
const path = require('path')
const { VueLoaderPlugin } = require('vue-loader')

module.exports = {
    title: 'HUSET - Design System',

    defaultExample: true,
    pagePerSection: true,
    usageMode: 'expand',
    exampleMode: 'expand',

    serverPort: 6060,

    styleguideDir: 'styleguide',

    sections: [
        {
            name: 'Atoms',
            components: 'app/components/atoms/**/*.vue'
        },
        {
            name: 'Molecules',
            components: 'app/components/molecules/**/*.vue'
        },
        {
            name: 'Organisms',
            components: 'app/components/organisms/**/*.vue'
        },
        {
            name: 'Sections',
            components: 'app/components/sections/**/*.vue'
        },
        {
            name: 'Shared',
            components: 'app/components/shared/**/*.vue'
        },
        {
            name: 'Admin',
            sections: [
                {
                    name: 'Media',
                    components: 'app/components/admin/media/**/*.vue'
                },
                {
                    name: 'Pages',
                    components: 'app/components/admin/pages/**/*.vue'
                },
                {
                    name: 'Preview',
                    components: 'app/components/admin/preview/**/*.vue'
                },
                {
                    name: 'Section Editors',
                    components: 'app/components/admin/sections/**/*.vue'
                },
                {
                    name: 'Security',
                    components: 'app/components/admin/security/**/*.vue'
                },
                {
                    name: 'SEO',
                    components: 'app/components/admin/seo/**/*.vue'
                },
                {
                    name: 'Structured Data',
                    components: 'app/components/admin/structured-data/**/*.vue'
                }
            ]
        },
        {
            name: 'Layouts',
            components: 'app/layouts/**/*.vue'
        },
        {
            name: 'Pages',
            components: 'app/pages/**/*.vue'
        }
    ],

    require: [
        path.resolve(__dirname, 'app/assets/css/main.css'),
        path.resolve(__dirname, 'app/assets/css/tokens.css')
    ],

    webpackConfig: {
        resolve: {
            extensions: [
                '.js',
                '.ts',
                '.vue',
                '.json'
            ],

            alias: {
                '~': path.resolve(__dirname, 'app'),
                '@': path.resolve(__dirname, 'app'),
                '~~': __dirname,
                '@@': __dirname,

                '#shared': path.resolve(__dirname, 'shared'),

                'assets': path.resolve(__dirname, 'app/assets'),
                'public': path.resolve(__dirname, 'public'),

                'vue$': 'vue/dist/vue.esm-bundler.js'
            }
        },

        module: {
            rules: [
                {
                    test: /\.vue$/,
                    loader: 'vue-loader'
                },
                {
                    test: /\.css$/,
                    use: ['style-loader', 'css-loader']
                }
            ]
        },

        plugins: [
            new VueLoaderPlugin()
        ]
    }
}
