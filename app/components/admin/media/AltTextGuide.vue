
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

            <p>
                Skriv ikke "billede af", og gentag
                ikke søgeord. Hvis billedet kun er
                pynt, kan du markere det som dekorativt
                under sidens SEO. Så behøver det ikke
                en ALT-tekst.
            </p>
        </div>
    </details>
</template>

<style scoped>
    .alt-guide {
        padding: 11px 13px;
        border: 1px solid #d5e0ea;
        border-radius: 11px;
        background: #f5f9fd;
        color: #242321;
        font-size: 13px;
        line-height: 1.55;
    }

        .alt-guide summary {
            cursor: pointer;
            font-weight: 750;
            color: #28618c;
        }

    .guide-content {
        padding-top: 9px;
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
