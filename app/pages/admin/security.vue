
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

        <MoleculesAdminPageHeader title="Sikkerhed"
                                  description="Overblik over adgang til HUSET CMS og administration af adgangskoden."
                                  back-to="/admin"
                                  back-label="Gå tilbage" />

        <!-- Hurtig navigation -->
        <nav class="quick-links"
             aria-label="Hurtig adgang til sikkerhedsfunktioner">

            <a href="#loginhistorik"
               class="quick-link">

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
               class="quick-link">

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

        <LoginHistory />

        <PasswordChangeForm />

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

    /* Hurtig navigation */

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
        background: #fff;
        color: #302c29;
        font-size: 13px;
        font-weight: 750;
        text-decoration: none;
        transition: background .15s ease;
    }

        .quick-link svg {
            width: 19px;
            height: 19px;
        }

        .quick-link:hover {
            background: #faf6f2;
            color: #302c29;
        }

    .security-page a:focus-visible {
        outline: 2px solid #3475a5;
        outline-offset: 3px;
    }

    @media (max-width: 600px) {
        .security-page {
            padding: 8px 0 28px;
        }

        .quick-link {
            flex: 1;
            min-width: max-content;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .quick-link {
            transition: none;
        }
    }
</style>
