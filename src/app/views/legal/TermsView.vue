<script setup lang="ts">
import LegalDocumentPage from '@/app/components/Shared/LegalDocumentPage.vue'
import { TERMS } from '@/app/content/legal/terms'
</script>

<template>
  <LegalDocumentPage :document="TERMS" :related="{ label: 'Aviso de Privacidad', routeName: 'Privacy' }" />
</template>
