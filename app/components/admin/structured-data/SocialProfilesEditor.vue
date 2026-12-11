
<script setup>
    import { computed } from 'vue'
    import {
        siFacebook,
        siInstagram,
        siTiktok,
        siYoutube,
        siPinterest,
        siX,
        siSnapchat
    } from 'simple-icons'

    const simpleIcons = {
        siFacebook,
        siInstagram,
        siTiktok,
        siYoutube,
        siPinterest,
        siX,
        siSnapchat
    }

    const props = defineProps({
        modelValue: {
            type: Array,
            default: () => []
        }
    })

    const emit = defineEmits(['update:modelValue'])

    // Hent et ikon, hvis det findes i den installerede version.
    function getIcon(name) {
        const icon = simpleIcons[name]

        return icon?.path && icon?.hex ? icon : null
    }

    const platforms = [
        {
            key: 'facebook',
            label: 'Facebook',
            icon: getIcon('siFacebook'),
            placeholder: 'https://www.facebook.com/...'
        },
        {
            key: 'instagram',
            label: 'Instagram',
            icon: getIcon('siInstagram'),
            placeholder: 'https://www.instagram.com/...'
        },
        {
            key: 'tiktok',
            label: 'TikTok',
            icon: getIcon('siTiktok'),
            placeholder: 'https://www.tiktok.com/@...'
        },
        {
            key: 'linkedin',
            label: 'LinkedIn',
            icon: getIcon('siLinkedin'),
            placeholder: 'https://www.linkedin.com/company/...'
        },
        {
            key: 'youtube',
            label: 'YouTube',
            icon: getIcon('siYoutube'),
            placeholder: 'https://www.youtube.com/@...'
        },
        {
            key: 'pinterest',
            label: 'Pinterest',
            icon: getIcon('siPinterest'),
            placeholder: 'https://www.pinterest.com/...'
        },
        {
            key: 'x',
            label: 'X / Twitter',
            icon: getIcon('siX'),
            placeholder: 'https://x.com/...'
        },
        {
            key: 'snapchat',
            label: 'Snapchat',
            icon: getIcon('siSnapchat'),
            placeholder: 'https://www.snapchat.com/add/...'
        }
    ]

    const customProfiles = computed(() =>
        props.modelValue.filter(
            item => item.platform === 'custom'
        )
    )

    function getUrl(platform) {
        return props.modelValue.find(
            item => item.platform === platform
        )?.url ?? ''
    }

    // Opdater et fast socialt medie.
    function updatePlatform(platform, url) {
        const next = props.modelValue.filter(
            item => item.platform !== platform
        )

        if (url.trim()) {
            const info = platforms.find(
                item => item.key === platform
            )

            next.push({
                platform,
                label: info?.label || platform,
                url
            })
        }

        emit('update:modelValue', next)
    }

    // Tilføj brugerdefineret link.
    function addCustom() {
        emit('update:modelValue', [
            ...props.modelValue,
            {
                platform: 'custom',
                label: '',
                url: ''
            }
        ])
    }

    // Rediger brugerdefineret link.
    function updateCustom(index, field, value) {
        let customIndex = 0

        const next = props.modelValue.map(item => {
            if (item.platform !== 'custom') {
                return item
            }

            if (customIndex++ === index) {
                return {
                    ...item,
                    [field]: value
                }
            }

            return item
        })

        emit('update:modelValue', next)
    }

    // Fjern brugerdefineret link.
    function removeCustom(index) {
        let customIndex = 0

        emit(
            'update:modelValue',
            props.modelValue.filter(item => {
                if (item.platform !== 'custom') {
                    return true
                }

                return customIndex++ !== index
            })
        )
    }
</script>

<template>
    <div class="social-editor">
        <p class="help">
            Udfyld kun de sociale medier,
            virksomheden bruger.
        </p>

        <!-- FASTE SOCIALE MEDIER -->
        <div class="platform-grid">
            <div v-for="platform in platforms"
                 :key="platform.key"
                 class="field">
                <label :for="`social-${platform.key}`"
                       class="platform-label">
                    <span class="brand-icon"
                          :style="{
                            color: platform.icon
                                ? `#${platform.icon.hex}`
                                : '#242321'
                        }"
                          aria-hidden="true">
                        <!-- Brug SVG-logo, når det findes -->
                        <svg v-if="platform.icon"
                             xmlns="http://www.w3.org/2000/svg"
                             viewBox="0 0 24 24"
                             fill="currentColor">
                            <path :d="platform.icon.path" />
                        </svg>

                        <!-- Fallback hvis brandikonet mangler -->
                        <span v-else
                              class="icon-fallback">
                            {{
 platform.key === 'linkedin'
                                ? 'in'
                                : platform.label.charAt(0)
                            }}
                        </span>
                    </span>

                    <span>{{ platform.label }}</span>
                </label>

                <input :id="`social-${platform.key}`"
                       type="url"
                       :value="getUrl(platform.key)"
                       :placeholder="platform.placeholder"
                       @input="
                        updatePlatform(
                            platform.key,
                            $event.target.value
                        )
                    " />
            </div>
        </div>

        <!-- EGNE LINKS -->
        <div class="custom-header">
            <h3>Andre sociale medier</h3>

            <p class="help">
                Tilføj eksempelvis Threads, Bluesky
                eller en anden platform.
            </p>
        </div>

        <div v-for="(profile, index) in customProfiles"
             :key="index"
             class="custom-row">
            <div class="field">
                <label :for="`custom-name-${index}`">
                    Navn
                </label>

                <input :id="`custom-name-${index}`"
                       :value="profile.label"
                       maxlength="80"
                       placeholder="F.eks. Threads"
                       @input="
                        updateCustom(
                            index,
                            'label',
                            $event.target.value
                        )
                    " />
            </div>

            <div class="field">
                <label :for="`custom-url-${index}`">
                    Link
                </label>

                <input :id="`custom-url-${index}`"
                       type="url"
                       :value="profile.url"
                       placeholder="https://..."
                       @input="
                        updateCustom(
                            index,
                            'url',
                            $event.target.value
                        )
                    " />
            </div>

            <button type="button"
                    class="remove-button"
                    @click="removeCustom(index)">
                Fjern
            </button>
        </div>

        <button type="button"
                class="add-button"
                :disabled="customProfiles.length >= 12"
                @click="addCustom">
            + Tilføj eget link
        </button>
    </div>
</template>

<style scoped>
    .social-editor {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .platform-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
    }

    .field {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

        .field label {
            font-size: 13px;
            font-weight: 600;
        }

    .platform-label {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .brand-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        flex-shrink: 0;
    }

        .brand-icon svg {
            display: block;
            width: 100%;
            height: 100%;
        }

    .icon-fallback {
        display: grid;
        place-items: center;
        min-width: 22px;
        height: 22px;
        border-radius: 5px;
        background: #eeece6;
        font-size: 12px;
        font-weight: 700;
    }

    .field input {
        width: 100%;
        min-height: 42px;
        padding: 10px 12px;
        border: 1px solid #dedbd3;
        border-radius: 10px;
        background: white;
        color: #191919;
        font: inherit;
        box-sizing: border-box;
    }

        .field input:focus {
            outline: 2px solid #242321;
            outline-offset: 1px;
        }

    .help {
        margin: 0;
        color: #72706a;
        font-size: 13px;
        line-height: 1.5;
    }

    .custom-header {
        padding-top: 16px;
        border-top: 1px solid #eeece6;
    }

        .custom-header h3 {
            margin: 0 0 8px;
            font-size: 16px;
        }

    .custom-row {
        display: grid;
        grid-template-columns: 1fr 2fr auto;
        align-items: end;
        gap: 12px;
        padding: 16px;
        border: 1px solid #eeece6;
        border-radius: 12px;
    }

    .add-button,
    .remove-button {
        padding: 11px 15px;
        border-radius: 10px;
        font: inherit;
        cursor: pointer;
    }

    .add-button {
        align-self: flex-start;
        background: white;
        color: #191919;
        border: 1px solid #dedbd3;
        font-weight: 600;
    }

    .remove-button {
        color: #a33b32;
        background: white;
        border: 1px solid #e8c9c4;
    }

    .add-button:hover {
        background: #f6f4ef;
    }

    .add-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    @media (max-width: 700px) {
        .platform-grid,
        .custom-row {
            grid-template-columns: 1fr;
        }

        .remove-button {
            justify-self: start;
        }
    }
</style>
