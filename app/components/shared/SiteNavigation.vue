
<script setup>
    defineProps({
        menuItems: {
            type: Array,
            default: () => []
        }
    })
</script>

<template>
    <nav class="site-navigation"
         aria-label="Hovednavigation">
        <ul class="nav-list">
            <li v-for="item in menuItems"
                :key="item.path">
                <NuxtLink :to="item.path"
                          class="nav-link">
                    {{ item.label }}
                </NuxtLink>
            </li>
        </ul>
    </nav>
</template>

<style scoped>
    .site-navigation {
        width: 100%;
    }

    .nav-list {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        column-gap: 28px;
        row-gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .nav-link {
        display: inline-block;
        padding: 4px 0;
        color: inherit;
        text-decoration: none;
        font-size: 14px;
        line-height: 1.4;
    }

        .nav-link:hover {
            text-decoration: underline;
        }

        .nav-link.router-link-exact-active {
            text-decoration: underline;
            text-underline-offset: 5px;
        }

        .nav-link:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: 4px;
            border-radius: 2px;
        }

    @media (max-width: 600px) {
        .nav-list {
            column-gap: 18px;
        }

        .nav-link {
            font-size: 13px;
        }
    }
</style>
