

<script setup>
    // Modtager menupunkter fra den overordnede komponent
    defineProps({
        menuItems: {
            type: Array,
            default: () => []
        }
    })
</script>


<template>
    <nav aria-label="Hovednavigation">
        <ul class="nav-list">
            <li v-for="item in menuItems" :key="item.path">
                <!-- NuxtLink navigerer uden fuld genindlæsning -->
                <NuxtLink :to="item.path">
                    {{ item.label }}
                </NuxtLink>
            </li>
        </ul>
    </nav>
</template>

<style scoped>
    .nav-list {
        display: flex;
        justify-content: center;
        gap: var(--spacing-large);
        list-style: none;
        margin: 0;
        padding: 0;
    }

        .nav-list a {
            color: inherit;
            text-decoration: none;
        }

            .nav-list a:hover {
                text-decoration: underline;
            }
</style>
