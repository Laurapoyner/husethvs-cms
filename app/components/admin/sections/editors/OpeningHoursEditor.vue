
<script setup>
    const props = defineProps({
        section: {
            type: Object,
            required: true
        }
    })

    const dayNames = [
        'Mandag', 'Tirsdag', 'Onsdag',
        'Torsdag', 'Fredag', 'Lørdag', 'Søndag'
    ]

    if (!Array.isArray(props.section.hours)) {
        props.section.hours = dayNames.map(name => ({
            name,
            open: '10:00',
            close: '17:00',
            closed: name === 'Søndag'
        }))
    }

    function copyWeekdays() {
        const monday = props.section.hours[0]
        if (!monday) return

        props.section.hours.slice(1, 5).forEach(day => {
            day.open = monday.open
            day.close = monday.close
            day.closed = monday.closed
        })
    }
</script>

<template>
    <div class="hours-editor">
        <label class="source-choice">
            <input v-model="section.useBusinessDefaults"
                   type="checkbox" />

            Brug standardåbningstider fra Virksomhedsdata og SEO
        </label>

        <p v-if="section.useBusinessDefaults"
           class="editor-hint">
            Åbningstiderne hentes automatisk fra
            Virksomhedsdata og SEO. Fjern markeringen
            for at bruge egne tider, f.eks. til Outlet.
        </p>

        <template v-else>
            <strong class="heading">Ugens åbningstider</strong>

            <div class="hours-table">
                <div class="table-header">
                    <span>Dag</span>
                    <span>Åbner</span>
                    <span>Lukker</span>
                    <span>Lukket</span>
                </div>

                <div v-for="day in section.hours"
                     :key="day.name"
                     class="hours-row">
                    <span class="day-name">
                        {{ day.name }}
                    </span>

                    <input v-model="day.open"
                           type="time"
                           class="time-input"
                           :aria-label="`${day.name} åbner`"
                           :disabled="day.closed" />

                    <input v-model="day.close"
                           type="time"
                           class="time-input"
                           :aria-label="`${day.name} lukker`"
                           :disabled="day.closed" />

                    <label class="closed-cell">
                        <input v-model="day.closed"
                               type="checkbox"
                               :aria-label="`${day.name} lukket`" />
                    </label>
                </div>
            </div>

            <div class="hours-actions">
                <button type="button"
                        class="copy-hours-button"
                        @click="copyWeekdays">
                    Kopiér mandag til hverdage
                </button>
            </div>

            <p class="editor-hint">
                Ændringer vises i forhåndsvisningen.
                Husk at gemme siden.
            </p>
        </template>
    </div>
</template>

<style scoped>
    .hours-editor {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
    }

    .source-choice {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 13px;
        cursor: pointer;
    }

        .source-choice input {
            margin-top: 2px;
        }

    .heading {
        font-size: 14px;
    }

    .hours-table {
        width: 100%;
        min-width: 0;
    }

    .table-header,
    .hours-row {
        display: grid;
        grid-template-columns: minmax(52px, .9fr) minmax(0, 1fr) minmax(0, 1fr) 42px;
        gap: 6px;
        align-items: center;
    }

    .table-header {
        font-size: 11px;
        color: var(--ui-muted, #666);
        padding-bottom: 8px;
    }

        .table-header span:last-child {
            text-align: center;
        }

    .hours-row {
        min-height: 49px;
        padding: 7px 0;
        border-top: 1px solid var(--ui-border, #eee);
    }

    .day-name {
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 12px;
        font-weight: 600;
    }

    .time-input {
        width: 100%;
        min-width: 0;
        height: 34px;
        padding: 4px;
        border: 1px solid var(--ui-border, #ddd);
        border-radius: 6px;
        background: white;
        font: inherit;
        font-size: 12px;
        box-sizing: border-box;
    }

        .time-input:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 1px;
        }

        .time-input:disabled {
            background: #f5f5f5;
            opacity: .6;
        }

    .closed-cell {
        display: flex;
        justify-content: center;
        align-items: center;
    }

        .closed-cell input {
            width: 17px;
            height: 17px;
            accent-color: #303030;
            cursor: pointer;
        }

    .hours-actions {
        display: flex;
        justify-content: flex-start;
    }

    .copy-hours-button {
        padding: 6px 10px;
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        color: #404650;
        background: #f1f3f5;
        border: 1px solid #dfe2e6;
        border-radius: 6px;
        cursor: pointer;
    }

        .copy-hours-button:hover {
            background: #e4e8ed;
        }

        .copy-hours-button:focus-visible {
            outline: 2px solid #2563eb;
            outline-offset: 2px;
        }

    .editor-hint {
        margin: 0;
        font-size: 12px;
        color: var(--ui-muted, #666);
        line-height: 1.5;
    }
</style>
