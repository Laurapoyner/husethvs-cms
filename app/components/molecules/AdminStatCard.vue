
<script setup>
    defineProps({
        label: {
            type: String,
            required: true
        },
        value: {
            type: [Number, String],
            default: '—'
        },
        note: {
            type: String,
            default: ''
        },
        to: {
            type: String,
            default: ''
        },
        linkLabel: {
            type: String,
            default: 'Se detaljer'
        },
        variant: {
            type: String,
            default: 'neutral',
            validator: value => [
                'neutral',
                'success',
                'warning',
                'danger',
                'info',
                'purple'
            ].includes(value)
        }
    })
</script>

<template>
    <article class="admin-stat"
             :class="`admin-stat--${variant}`">

        <div class="admin-stat__main">

            <span class="admin-stat__icon"
                  aria-hidden="true">

                <slot name="icon">●</slot>

            </span>

            <div class="admin-stat__copy">

                <strong class="admin-stat__value">
                    {{ value }}
                </strong>

                <span class="admin-stat__label">
                    {{ label }}
                </span>

                <p v-if="note"
                   class="admin-stat__note">
                    {{ note }}
                </p>

            </div>

        </div>

        <NuxtLink v-if="to"
                  :to="to"
                  class="admin-stat__link">

            {{ linkLabel }} →

        </NuxtLink>

        <div v-if="$slots.default"
             class="admin-stat__extra">

            <slot />

        </div>

    </article>
</template>

<style scoped>
    .admin-stat {
        --stat-color: #72706a;
        --stat-bg: #eeece6;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 12px;
        min-width: 0;
        min-height: 102px;
        height: 100%;
        padding: 16px;
        background: var(--huset-surface, #fff);
        border: 1px solid #e8dfd8;
        border-radius: 18px;
        box-shadow: 0 3px 14px rgba(49, 37, 28, .035);
        box-sizing: border-box;
    }

    /* Farvevarianter */

    .admin-stat--success {
        --stat-color: #236d3c;
        --stat-bg: #edf5e9;
    }

    .admin-stat--warning {
        --stat-color: #a56b15;
        --stat-bg: #fff2e3;
    }

    .admin-stat--danger {
        --stat-color: #9b3d35;
        --stat-bg: #f6e7e4;
    }

    .admin-stat--info {
        --stat-color: #3475a5;
        --stat-bg: #edf4fb;
    }

    .admin-stat--purple {
        --stat-color: #765bad;
        --stat-bg: #f1ecf9;
    }

    /* Kortets indhold */

    .admin-stat__main {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
    }

    .admin-stat__icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 53px;
        height: 53px;
        border-radius: 14px;
        background: var(--stat-bg);
        color: var(--stat-color);
        font-weight: 800;
        font-size: 24px;
    }

        .admin-stat__icon :deep(svg) {
            width: 27px;
            height: 27px;
        }

    .admin-stat__copy {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        min-width: 0;
        text-align: left;
    }

    .admin-stat__value {
        color: var(--huset-text, #191919);
        font-size: 26px;
        font-weight: 800;
        line-height: 1;
        font-variant-numeric: tabular-nums;
    }

    .admin-stat__label {
        font-size: 12px;
        font-weight: 400;
        line-height: 1.35;
        color: #68635f;
        overflow-wrap: anywhere;
    }

    .admin-stat__note {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
        line-height: 1.4;
    }

    .admin-stat__link {
        font-size: 12px;
        font-weight: 750;
        color: var(--stat-color);
        text-decoration: none;
    }

        .admin-stat__link:hover {
            text-decoration: underline;
        }

    .admin-stat__extra {
        min-width: 0;
    }

    /* Mobilvisning */

    @media (max-width: 600px) {
        .admin-stat {
            padding: 12px;
            min-height: 128px;
        }

        .admin-stat__main {
            flex-direction: column;
            align-items: flex-start;
            gap: 9px;
        }

        .admin-stat__icon {
            width: 40px;
            height: 40px;
        }

            .admin-stat__icon :deep(svg) {
                width: 22px;
                height: 22px;
            }

        .admin-stat__value {
            font-size: 23px;
        }

        .admin-stat__label {
            font-size: 11px;
        }
    }
</style>
