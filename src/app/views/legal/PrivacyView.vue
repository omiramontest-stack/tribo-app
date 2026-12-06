<script setup lang="ts">
import LegalDocumentPage from '@/app/components/Shared/LegalDocumentPage.vue'
import { PRIVACY } from '@/app/content/legal/privacy'
</script>

<template>
  <LegalDocumentPage :document="PRIVACY" :related="{ label: 'Términos y Condiciones', routeName: 'Terms' }" />
</template>
