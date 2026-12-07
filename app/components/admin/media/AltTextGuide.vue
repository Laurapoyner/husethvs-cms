<template>
    <details class="alt-guide">

        <summary>
            Hjælp: Hvordan skriver jeg en god ALT-tekst?
        </summary>

        <div class="guide-content">

            <p>
                Beskriv kort det vigtigste på billedet,
                så en person, der ikke kan se det,
                får samme information.
                Beskriv handling, tøj og farver,
                hvis det er relevant.
            </p>

            <p class="good">
                <strong>Godt:</strong>
                Mand i beige jakkesæt ser på bukser
                i tøjbutik.
            </p>

            <p class="bad">
                <strong>Undgå:</strong>
                Billede af tøj, mode, shopping,
                butik, herretøj.
            </p>

        </div>

    </details>
</template>

<style scoped>
    .alt-guide {
        font-size: 13px;
        line-height: 1.55;
    }

        .alt-guide summary {
            cursor: pointer;
            font-weight: 500;
            color: var(--huset-muted, #72706a);
        }

            .alt-guide summary:hover {
                color: var(--huset-text, #191919);
            }

    .guide-content {
        margin-top: 10px;
        padding: 12px;
        border: 1px solid var(--huset-border, #dedbd3);
        border-radius: 10px;
        background: var(--huset-bg, #f6f4ef);
    }

        .guide-content p {
            margin: 0 0 8px;
        }

            .guide-content p:last-child {
                margin-bottom: 0;
            }

    .good {
        color: #236d3c;
    }

    .bad {
        color: #915e2a;
    }
</style>