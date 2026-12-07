
<script setup>
    import AdminStatCard from '~/components/molecules/AdminStatCard.vue'

    defineProps({
        published: {
            type: [Number, String],
            default: '—'
        },
        drafts: {
            type: [Number, String],
            default: '—'
        },
        missingSeo: {
            type: [Number, String],
            default: '—'
        },
        images: {
            type: [Number, String],
            default: '—'
        },
        loading: {
            type: Boolean,
            default: false
        }
    })

    const emit = defineEmits(['showMissingSeo'])
</script>

<template>
    <div class="overview-stats">

        <!-- PUBLICEREDE SIDER -->
        <AdminStatCard label="Publicerede sider"
                       :value="loading ? '—' : published"
                       variant="success">

            <template #icon>

                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     aria-hidden="true">

                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18" />
                    <path d="M12 3a15 15 0 0 1 0 18" />
                    <path d="M12 3a15 15 0 0 0 0 18" />

                </svg>

            </template>

        </AdminStatCard>

        <!-- KLADDER -->
        <AdminStatCard label="Ikke publicerede sider"
                       :value="loading ? '—' : drafts"
                       variant="warning">

            <template #icon>

                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     aria-hidden="true">

                    <path d="m4 20 4-.8L20 7a2 2 0 0 0-3-3L5 16l-1 4Z" />

                </svg>

            </template>

        </AdminStatCard>

        <!-- SEO-MANGLER -->
        <button type="button"
                class="overview-stats__action"
                :disabled="loading"
                aria-label="Vis alle sider med SEO-mangler"
                @click="emit('showMissingSeo')">

            <AdminStatCard label="Publicerede sider mangler SEO"
                           :value="loading ? '—' : missingSeo"
                           variant="info">

                <template #icon>

                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8"
                         aria-hidden="true">

                        <circle cx="11" cy="11" r="7" />
                        <path d="m16 16 5 5" />

                    </svg>

                </template>

            </AdminStatCard>

        </button>

        <!-- MEDIEBIBLIOTEK -->
        <AdminStatCard label="Billeder i mediebiblioteket"
                       :value="images"
                       variant="purple">

            <template #icon>

                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     aria-hidden="true">

                    <rect x="3"
                          y="3"
                          width="18"
                          height="18"
                          rx="2" />

                    <circle cx="8"
                            cy="8"
                            r="1.5" />

                    <path d="m3 17 5-5 4 4 3-3 6 6" />

                </svg>

            </template>

        </AdminStatCard>

    </div>
</template>

<style scoped>
    .overview-stats {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
    }

    .overview-stats__action {
        appearance: none;
        display: block;
        width: 100%;
        min-width: 0;
        padding: 0;
        border: 0;
        background: none;
        text-align: left;
        font: inherit;
        cursor: pointer;
    }

        .overview-stats__action :deep(.admin-stat) {
            height: 100%;
            transition: background .15s, border-color .15s;
        }

        .overview-stats__action:not(:disabled):hover :deep(.admin-stat) {
            background: #f5f9fd;
            border-color: #b6cee0;
        }

        .overview-stats__action:focus-visible {
            outline: 2px solid var(--huset-dark, #242321);
            outline-offset: 3px;
            border-radius: 18px;
        }

        .overview-stats__action:disabled {
            opacity: .6;
            cursor: wait;
        }

    @media (max-width: 1100px) {
        .overview-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }

    @media (max-width: 600px) {
        .overview-stats {
            gap: 9px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .overview-stats__action :deep(.admin-stat) {
            transition: none;
        }
    }
</style>
