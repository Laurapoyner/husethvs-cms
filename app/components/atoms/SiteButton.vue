<script setup>import { computed } from 'vue'
    import { NuxtLink } from '#components'

    import {
        getCtaHref,
        isValidCta
    } from '#shared/sectionCta.js'

    const props = defineProps({
        cta: {
            type: Object,
            default: null
        },
        primaryColor: {
            type: String,
            default: '#242321'
        },
        editable: {
            type: Boolean,
            default: false
        }
    })

    const href = computed(() =>
        props.cta && isValidCta(props.cta)
            ? getCtaHref(props.cta)
            : ''
    )

    // Forhåndsvisningen må ikke navigere væk fra editoren.
    const element = computed(() => {
        if (props.editable) return 'span'

        return props.cta?.linkType === 'internal'
            ? NuxtLink
            : 'a'
    })

    const linkAttributes = computed(() => {
        if (props.editable) return {}

        return props.cta?.linkType === 'internal'
            ? { to: href.value }
            : { href: href.value }
    })

    // Kontrollerer hjemmesidens primærfarve.
    const backgroundColor = computed(() =>
        /^#[0-9a-f]{6}$/i.test(props.primaryColor)
            ? props.primaryColor
            : '#242321'
    )

    // Vælger sort eller hvid tekst ud fra farvens luminans.
    function getContrastColor(hex) {
        const rgb = [1, 3, 5].map(index => {
            const value =
                parseInt(hex.slice(index, index + 2), 16) / 255

            return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4
        })

        const luminance =
            rgb[0] * 0.2126 +
            rgb[1] * 0.7152 +
            rgb[2] * 0.0722

        return luminance > 0.179
            ? '#000000'
            : '#ffffff'
    }

    const buttonStyles = computed(() => ({
        '--cta-background': backgroundColor.value,
        '--cta-text': getContrastColor(backgroundColor.value)
    }))</script>

<template>
    <component v-if="href"
               :is="element"
               v-bind="linkAttributes"
               class="site-cta"
               :class="[
            `site-cta--${cta.variant}`,
            { 'site-cta--preview': editable }
        ]"
               :style="buttonStyles">

        <span>{{ cta.text.trim() }}</span>

    </component>
</template>

<style scoped>
    .site-cta {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        max-width: 100%;
        min-height: 48px;
        margin-top: 20px;
        padding: 12px 26px;
        border: 2px solid currentColor;
        border-radius: 8px;
        box-sizing: border-box;
        font-family: inherit;
        font-size: 1rem;
        font-weight: 600;
        line-height: 1.4;
        text-align: center;
        text-decoration: none;
        overflow-wrap: anywhere;
        cursor: pointer;
        pointer-events: auto;
        transition: opacity .2s ease;
    }

    /* Udfyldt knap */

    .site-cta--filled {
        background: var(--cta-background);
        border-color: var(--cta-background);
    }

        .site-cta--filled > span {
            color: var(--cta-text);
        }

    /* Knap med kant */

    .site-cta--outline {
        background: transparent;
        color: inherit;
    }

    .site-cta:not(.site-cta--preview):hover {
        opacity: .8;
    }

    .site-cta:focus-visible {
        outline: 2px solid currentColor;
        outline-offset: 4px;
    }

    .site-cta--preview {
        pointer-events: none;
        cursor: default;
    }

    @media (prefers-reduced-motion: reduce) {
        .site-cta {
            transition: none;
        }
    }

    @media (max-width: 600px) {
        .site-cta {
            padding: 12px 20px;
        }
    }
</style>