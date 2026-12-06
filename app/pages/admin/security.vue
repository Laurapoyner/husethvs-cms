
<script setup>
    import LoginHistory from '~/components/admin/security/LoginHistory.vue'
    import PasswordChangeForm from '~/components/admin/security/PasswordChangeForm.vue'

    definePageMeta({
        layout: 'admin',
        middleware: 'admin'
    })
</script>

<template>
    <section class="security-page">
        <header class="security-intro">
            <h1>Sikkerhed</h1>
            <p>
                Overblik over adgang til HUSET CMS
                og administration af adgangskoden.
            </p>
        </header>

        <!-- Hurtig navigation -->
        <nav class="quick-links"
             aria-label="Hurtig adgang til sikkerhedsfunktioner">
            <a href="#loginhistorik"
               class="quick-link quick-link--primary">
                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     aria-hidden="true">
                    <path d="M4 5h16M4 12h16M4 19h16" />
                </svg>
                Loginhistorik
            </a>

            <a href="#password"
               class="quick-link quick-link--secondary">
                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     aria-hidden="true">
                    <rect x="5"
                          y="10"
                          width="14"
                          height="11"
                          rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
                Skift adgangskode
            </a>
        </nav>

        <!-- Selvstændige komponenter -->
        <LoginHistory />
        <PasswordChangeForm />

        <NuxtLink to="/admin" class="back-link">
            ← Tilbage til Dashboard
        </NuxtLink>
    </section>
</template>

<style scoped>
    .security-page {
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 0 44px;
        color: #242321;
    }

    .security-intro {
        margin-bottom: 19px;
    }

        .security-intro h1 {
            margin: 0 0 9px;
            font-size: clamp(30px, 3.4vw, 44px);
            font-weight: 850;
            letter-spacing: -.04em;
            line-height: 1.15;
        }

        .security-intro p {
            margin: 0;
            color: #72706a;
            font-size: 15px;
            line-height: 1.5;
        }

    /* Hurtigknapper */
    .quick-links {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 24px;
    }

    .quick-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 44px;
        padding: 10px 15px;
        border: 1px solid #d5c7be;
        border-radius: 11px;
        font-size: 13px;
        font-weight: 750;
        text-decoration: none;
    }

        .quick-link svg {
            width: 19px;
            height: 19px;
        }

    .quick-link--primary {
        color: #fff;
        background: #302c29;
        border-color: #302c29;
    }

        .quick-link--primary:hover {
            color: #fff;
            background: #494039;
        }

    .quick-link--secondary {
        color: #302c29;
        background: #fff;
    }

        .quick-link--secondary:hover {
            background: #faf6f2;
        }

    .back-link {
        display: inline-block;
        margin-top: 22px;
        color: #302c29;
        font-size: 13px;
        font-weight: 750;
        text-decoration: none;
    }

        .back-link:hover {
            text-decoration: underline;
        }

    .security-page a:focus-visible {
        outline: 2px solid #3475a5;
        outline-offset: 3px;
    }

    @media (max-width: 600px) {
        .security-page {
            padding: 8px 0 28px;
        }

        .security-intro h1 {
            font-size: 30px;
        }

        .security-intro p {
            font-size: 13px;
        }

        .quick-link {
            flex: 1;
            min-width: max-content;
        }
    }
</style>
