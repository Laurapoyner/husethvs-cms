<script setup>
    const props = defineProps({
        section: {
            type: Object,
            required: true
        }
    })

    const dayNames = [
        'Mandag',
        'Tirsdag',
        'Onsdag',
        'Torsdag',
        'Fredag',
        'Lørdag',
        'Søndag'
    ]

    // Initialiserer ugens åbningstider.
    if (!Array.isArray(props.section.hours)) {
        props.section.hours = dayNames.map(name => ({
            name,
            open: '10:00',
            close: '17:00',
            closed: name === 'Søndag'
        }))
    }

    // Kopierer mandagens åbningstider til tirsdag-fredag.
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

        <!-- STANDARDÅBNINGSTIDER -->
        <label class="source-choice">

            <AtomsBaseCheckbox v-model="section.useBusinessDefaults" />

            Brug standardåbningstider fra Virksomhedsdata og SEO

        </label>

        <p v-if="section.useBusinessDefaults"
           class="editor-hint">

            Åbningstiderne hentes automatisk fra
            Virksomhedsdata og SEO. Fjern markeringen
            for at bruge egne åbningstider.

        </p>

        <!-- INDIVIDUELLE ÅBNINGSTIDER -->
        <template v-else>

            <strong class="heading">
                Ugens åbningstider
            </strong>

            <div class="hours-table">

                <!-- KOLONNEOVERSKRIFTER -->
                <div class="table-header">

                    <span>Dag</span>
                    <span>Åbner</span>
                    <span>Lukker</span>
                    <span>Lukket</span>

                </div>

                <!-- UGENS DAGE -->
                <div v-for="day in section.hours"
                     :key="day.name"
                     class="hours-row">

                    <span class="day-name">
                        {{ day.name }}
                    </span>

                    <!-- ÅBNINGSTID -->
                    <AtomsBaseInput v-model="day.open"
                                    type="time"
                                    class="time-input"
                                    :aria-label="`${day.name} åbner`"
                                    :disabled="day.closed" />

                    <!-- LUKKETID -->
                    <AtomsBaseInput v-model="day.close"
                                    type="time"
                                    class="time-input"
                                    :aria-label="`${day.name} lukker`"
                                    :disabled="day.closed" />

                    <!-- LUKKEDAG -->
                    <div class="closed-cell">

                        <AtomsBaseCheckbox v-model="day.closed"
                                           :aria-label="`${day.name} lukket`" />

                    </div>

                </div>

            </div>

            <!-- KOPIER ÅBNINGSTIDER -->
            <div class="hours-actions">

                <AtomsBaseButton type="button"
                                 variant="secondary"
                                 class="copy-hours-button"
                                 @click="copyWeekdays">

                    Kopiér mandag til hverdage

                </AtomsBaseButton>

            </div>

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

    /* Valg af åbningstider */

    .source-choice {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 13px;
        line-height: 1.5;
        cursor: pointer;
    }

        .source-choice :deep(input) {
            flex-shrink: 0;
            margin-top: 2px;
        }

    .heading {
        font-size: 14px;
    }

    /* Åbningstider */

    .hours-table {
        width: 100%;
        min-width: 0;
        overflow-x: auto;
    }

    .table-header,
    .hours-row {
        display: grid;
        grid-template-columns: minmax(52px, .9fr) minmax(0, 1fr) minmax(0, 1fr) 42px;
        gap: 6px;
        align-items: center;
        min-width: 280px;
    }

    .table-header {
        padding-bottom: 8px;
        font-size: 11px;
        color: var(--ui-muted, #666);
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
        font-size: 12px;
        font-weight: 600;
    }

    /* Tidsfelter */

    .time-input {
        height: 36px;
        padding: 4px;
        font-size: 12px;
    }

    .closed-cell {
        display: flex;
        justify-content: center;
        align-items: center;
    }

    /* Handlinger */

    .hours-actions {
        display: flex;
        justify-content: flex-start;
    }

    .copy-hours-button {
        width: 100%;
        padding: 9px 12px;
        font-size: 12px;
    }

    /* Hjælpetekst */

    .editor-hint {
        margin: 0;
        font-size: 12px;
        color: var(--ui-muted, #666);
        line-height: 1.5;
    }
</style>