<script setup>
    defineProps({
        group: {
            type: Object,
            required: true
        }
    })
</script>

<template>
    <div class="login-details">

        <h4>Detaljer om loginforsøg</h4>

        <div class="details-summary">

            <div>
                <span>Antal forsøg</span>
                <strong>{{ group.attempts ?? 0 }}</strong>
            </div>

            <div>
                <span>Godkendte</span>
                <strong>{{ group.successes ?? 0 }}</strong>
            </div>

            <div>
                <span>Afviste</span>
                <strong>{{ group.failures ?? 0 }}</strong>
            </div>

        </div>

        <h4>Registrerede e-mailadresser</h4>

        <ul v-if="group.emails?.length"
            class="email-list">

            <li v-for="(email, index) in group.emails"
                :key="index">

                <span>{{ email.label }}</span>

                <strong>
                    {{ email.attempts }}
                    {{ email.attempts === 1 ? 'forsøg' : 'forsøg' }}
                </strong>

            </li>

        </ul>

        <p v-else class="empty-message">
            Ingen registrerede e-mailadresser.
        </p>

    </div>
</template>

<style scoped>
    .login-details {
        padding: 18px;
        background: var(--huset-bg, #f6f4ef);
    }

        .login-details h4 {
            margin: 0 0 12px;
            font-size: 13px;
            font-weight: 700;
        }

    .details-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 16px 32px;
        margin-bottom: 20px;
    }

        .details-summary > div {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .details-summary span {
            color: var(--huset-muted, #72706a);
            font-size: 12px;
        }

        .details-summary strong {
            font-size: 18px;
        }

    .email-list {
        display: grid;
        gap: 8px;
        max-width: 500px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

        .email-list li {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            padding: 10px 12px;
            border: 1px solid var(--huset-border, #dedbd3);
            border-radius: 9px;
            background: var(--huset-surface, #fff);
            font-size: 12px;
        }

            .email-list li span {
                overflow-wrap: anywhere;
            }

            .email-list li strong {
                flex-shrink: 0;
            }

    .empty-message {
        margin: 0;
        color: var(--huset-muted, #72706a);
        font-size: 12px;
    }
</style>