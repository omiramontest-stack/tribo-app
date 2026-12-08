<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import { ApiError } from '@/infrastructure/http/ApiClient'
import { LEGAL_VERSION } from '@/app/config/legal'
import LoginShowcase from '@/app/components/Auth/LoginShowcase.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

type Tab = 'login' | 'register'
/** La landing enlaza a `/login?tab=register` para abrir directo "Crear cuenta". */
const TAB_QUERY_PARAM = 'tab'
const tab = ref<Tab>(route.query[TAB_QUERY_PARAM] === 'register' ? 'register' : 'login')
const loading = ref(false)
const error = ref(route.query.error === 'google_auth_failed' ? 'El enlace de Google expiró o ya fue usado. Intenta de nuevo.' : '')

const MIN_PASSWORD_LENGTH = 8
const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'login', label: 'Iniciar sesión' },
  { id: 'register', label: 'Crear cuenta' },
]

const showPassword = ref(false)
/** Cambia en cada error para volver a disparar la animación de "sacudida". */
const errorKey = ref(0)

const loginForm = reactive({ email: '', password: '' })
const registerForm = reactive({ email: '', password: '', acceptLegal: false })

function switchTab(t: Tab) {
  tab.value = t
  error.value = ''
  showPassword.value = false
}

function setError(message: string) {
  error.value = message
  errorKey.value++
}

async function handleLogin() {
  try {
    loading.value = true
    error.value = ''
    await authStore.login(loginForm.email, loginForm.password)
    await router.push({ name: 'Dashboard' })
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) {
      setError('Demasiados intentos. Espera unos minutos e intenta de nuevo.')
    } else {
      setError('Correo o contraseña incorrectos')
    }
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  try {
    loading.value = true
    error.value = ''
    if (!registerForm.acceptLegal) return
    await authStore.register({
      email: registerForm.email,
      password: registerForm.password,
      acceptedLegalVersion: LEGAL_VERSION,
    })
    await router.push({ name: 'Onboarding' })
  } catch (e: unknown) {
    const body = (e as { body?: { error?: string } })?.body
    setError(body?.error === 'EMAIL_TAKEN' ? 'Este email ya está registrado' : 'Error al crear la cuenta')
  } finally {
    loading.value = false
  }
}

function handleGoogle() {
  window.location.href = `${import.meta.env.VITE_API_URL}/auth/google`
}
</script>

<template>
  <div class="lg">
    <!-- ── Vitrina animada ─────────────────────────────────── -->
    <aside class="lg-hero" aria-label="Tribo">
      <div class="lg-hero-logo">
        <svg width="28" height="28" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <line x1="10" y1="28" x2="30" y2="28" stroke="var(--amber)" stroke-width="2"/>
          <line x1="10" y1="28" x2="20" y2="10" stroke="var(--amber)" stroke-width="2"/>
          <line x1="20" y1="10" x2="30" y2="28" stroke="var(--amber)" stroke-width="2"/>
          <circle cx="20" cy="10" r="3.5" fill="var(--amber)"/><circle cx="10" cy="28" r="3.5" fill="var(--amber)"/><circle cx="30" cy="28" r="3.5" fill="var(--amber)"/>
        </svg>
        <span>trib<span class="lg-o">o</span></span>
      </div>
      <LoginShowcase />
    </aside>

    <!-- ── Formulario ──────────────────────────────────────── -->
    <main class="lg-side">
      <div class="lg-mobile-band" aria-hidden="true">
        <span class="lg-band-orb lg-band-orb--a" /><span class="lg-band-orb lg-band-orb--b" />
      </div>

      <div class="lg-card">
        <div class="lg-card-logo">
          <svg width="26" height="26" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <line x1="10" y1="28" x2="30" y2="28" stroke="var(--amber)" stroke-width="2"/>
            <line x1="10" y1="28" x2="20" y2="10" stroke="var(--amber)" stroke-width="2"/>
            <line x1="20" y1="10" x2="30" y2="28" stroke="var(--amber)" stroke-width="2"/>
            <circle cx="20" cy="10" r="3.5" fill="var(--amber)"/><circle cx="10" cy="28" r="3.5" fill="var(--amber)"/><circle cx="30" cy="28" r="3.5" fill="var(--amber)"/>
          </svg>
          <span>trib<span class="lg-o">o</span></span>
        </div>

        <header class="lg-head">
          <Transition name="lg-swap" mode="out-in">
            <div :key="tab">
              <h1 class="lg-title">{{ tab === 'login' ? 'Bienvenido de vuelta 👋' : 'Crea tu cuenta gratis ✨' }}</h1>
              <p class="lg-sub">
                {{ tab === 'login'
                  ? 'Entra para ver cómo va tu programa de lealtad.'
                  : '14 días de prueba para lanzar tu programa de lealtad.' }}
              </p>
            </div>
          </Transition>
        </header>

        <!-- Tabs con indicador deslizante -->
        <div class="lg-tabs" role="tablist" aria-label="Acceso" :data-active="tab">
          <span class="lg-tabs-pill" aria-hidden="true" />
          <button
            v-for="t in TABS"
            :key="t.id"
            type="button"
            role="tab"
            class="lg-tab"
            :class="{ 'lg-tab--on': tab === t.id }"
            :aria-selected="tab === t.id"
            @click="switchTab(t.id)"
          >
            {{ t.label }}
          </button>
        </div>

        <Transition name="lg-swap" mode="out-in">
          <!-- Login -->
          <form v-if="tab === 'login'" key="login" class="lg-form" @submit.prevent="handleLogin">
            <label class="lg-field">
              <span class="lg-label">Email</span>
              <span class="lg-control">
                <svg class="lg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M22 7l-10 6L2 7"/></svg>
                <input v-model="loginForm.email" type="email" required placeholder="admin@negocio.com" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" class="lg-input" />
              </span>
            </label>
            <label class="lg-field">
              <span class="lg-label-row">
                <span class="lg-label">Contraseña</span>
                <button type="button" class="lg-link" @click="router.push({ name: 'ForgotPassword' })">¿La olvidaste?</button>
              </span>
              <span class="lg-control">
                <svg class="lg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
                <input v-model="loginForm.password" :type="showPassword ? 'text' : 'password'" required placeholder="••••••••" autocomplete="current-password" class="lg-input" />
                <button type="button" class="lg-eye" :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'" :aria-pressed="showPassword" @click="showPassword = !showPassword">
                  <svg v-if="!showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0112 19c-7 0-11-7-11-7a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 7 11 7a18.5 18.5 0 01-2.16 3.19M1 1l22 22"/></svg>
                </button>
              </span>
            </label>

            <p v-if="error" :key="errorKey" class="lg-error" role="alert">{{ error }}</p>

            <button type="submit" :disabled="loading" class="lg-btn">
              <span v-if="loading" class="lg-spinner" aria-hidden="true" />
              <span>{{ loading ? 'Entrando…' : 'Iniciar sesión' }}</span>
              <svg v-if="!loading" class="lg-btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </button>
          </form>

          <!-- Registro -->
          <form v-else key="register" class="lg-form" @submit.prevent="handleRegister">
            <label class="lg-field">
              <span class="lg-label">Email</span>
              <span class="lg-control">
                <svg class="lg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M22 7l-10 6L2 7"/></svg>
                <input v-model="registerForm.email" type="email" required placeholder="admin@negocio.com" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" class="lg-input" />
              </span>
            </label>
            <label class="lg-field">
              <span class="lg-label">Contraseña</span>
              <span class="lg-control">
                <svg class="lg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
                <input v-model="registerForm.password" :type="showPassword ? 'text' : 'password'" required :minlength="MIN_PASSWORD_LENGTH" :placeholder="`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`" autocomplete="new-password" class="lg-input" />
                <button type="button" class="lg-eye" :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'" :aria-pressed="showPassword" @click="showPassword = !showPassword">
                  <svg v-if="!showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0112 19c-7 0-11-7-11-7a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 7 11 7a18.5 18.5 0 01-2.16 3.19M1 1l22 22"/></svg>
                </button>
              </span>
              <span class="lg-meter" aria-hidden="true">
                <span class="lg-meter-fill" :style="{ width: `${Math.min(100, (registerForm.password.length / MIN_PASSWORD_LENGTH) * 100)}%` }" :class="{ 'lg-meter-fill--ok': registerForm.password.length >= MIN_PASSWORD_LENGTH }" />
              </span>
            </label>

            <label class="lg-legal">
              <input v-model="registerForm.acceptLegal" type="checkbox" required />
              <span>
                Acepto los
                <RouterLink :to="{ name: 'Terms' }" target="_blank" class="lg-legal-link">Términos y Condiciones</RouterLink>
                y el
                <RouterLink :to="{ name: 'Privacy' }" target="_blank" class="lg-legal-link">Aviso de Privacidad</RouterLink>
              </span>
            </label>

            <p v-if="error" :key="errorKey" class="lg-error" role="alert">{{ error }}</p>

            <button type="submit" :disabled="loading || !registerForm.acceptLegal" class="lg-btn">
              <span v-if="loading" class="lg-spinner" aria-hidden="true" />
              <span>{{ loading ? 'Creando cuenta…' : 'Crear cuenta' }}</span>
              <svg v-if="!loading" class="lg-btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </button>
          </form>
        </Transition>

        <div class="lg-divider"><span>o continúa con</span></div>

        <button type="button" class="lg-google" @click="handleGoogle">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continuar con Google
        </button>

        <p class="lg-terms">
          Al continuar con Google aceptas los
          <RouterLink :to="{ name: 'Terms' }" target="_blank" class="lg-legal-link">Términos y Condiciones</RouterLink>
          y el
          <RouterLink :to="{ name: 'Privacy' }" target="_blank" class="lg-legal-link">Aviso de Privacidad</RouterLink>
        </p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.lg { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); min-height: 100dvh; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--bg-page); }
.lg-o { color: var(--amber); }

/* Vitrina */
.lg-hero { position: sticky; top: 0; height: 100dvh; }
.lg-hero-logo { position: absolute; z-index: 2; top: 32px; left: clamp(28px, 5vw, 64px); display: flex; align-items: center; gap: 8px; font-size: 19px; font-weight: 800; letter-spacing: -0.02em; color: #fff; }

/* Lado del formulario */
.lg-side { position: relative; display: grid; place-items: center; padding: 48px 24px; overflow: hidden; }
.lg-side::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--amber) 14%, transparent), transparent 45%),
              radial-gradient(circle at 0% 100%, color-mix(in srgb, var(--primary-mid) 10%, transparent), transparent 40%);
}
.lg-card { position: relative; width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 20px; }
.lg-card > * { animation: lg-rise 0.55s cubic-bezier(0.2, 0.9, 0.3, 1) both; }
.lg-card > :nth-child(2) { animation-delay: 0.05s; }
.lg-card > :nth-child(3) { animation-delay: 0.1s; }
.lg-card > :nth-child(4) { animation-delay: 0.15s; }
.lg-card > :nth-child(5) { animation-delay: 0.2s; }
.lg-card > :nth-child(6) { animation-delay: 0.25s; }
.lg-card > :nth-child(7) { animation-delay: 0.3s; }
.lg-card-logo { display: none; align-items: center; gap: 8px; font-size: 19px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); }

.lg-title { margin: 0; font-size: clamp(24px, 2.4vw, 30px); font-weight: 800; letter-spacing: -0.03em; color: var(--text-ink); }
.lg-sub { margin: 6px 0 0; font-size: 14.5px; color: var(--text-muted); }

/* Tabs */
.lg-tabs { position: relative; display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border); }
.lg-tabs-pill { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: 9px; background: var(--bg-surface); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08); transition: transform 0.35s cubic-bezier(0.3, 1.2, 0.4, 1); }
.lg-tabs[data-active="register"] .lg-tabs-pill { transform: translateX(100%); }
.lg-tab { position: relative; z-index: 1; padding: 10px 14px; border: none; background: none; font: inherit; font-size: 13.5px; font-weight: 700; color: var(--text-muted); cursor: pointer; transition: color 0.2s; }
.lg-tab--on { color: var(--text-ink); }

/* Campos */
.lg-form { display: flex; flex-direction: column; gap: 16px; }
.lg-field { display: flex; flex-direction: column; gap: 7px; }
.lg-label-row { display: flex; align-items: center; justify-content: space-between; }
.lg-label { font-size: 12.5px; font-weight: 700; color: var(--text-medium); }
.lg-control { position: relative; display: flex; align-items: center; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg-surface); transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s; }
.lg-control:focus-within { border-color: var(--amber); box-shadow: 0 0 0 4px var(--amber-bg); }
.lg-icon { position: absolute; left: 14px; color: var(--text-faint); transition: color 0.2s; pointer-events: none; }
.lg-control:focus-within .lg-icon { color: var(--amber); }
.lg-input { flex: 1; min-width: 0; height: 48px; padding: 0 14px 0 42px; border: none; border-radius: 12px; background: transparent; font: inherit; font-size: 14.5px; color: var(--text-ink); outline: none; }
.lg-input::placeholder { color: var(--text-faint); }
.lg-eye { width: 40px; height: 40px; margin-right: 4px; display: grid; place-items: center; border: none; border-radius: 9px; background: none; color: var(--text-faint); cursor: pointer; }
.lg-eye:hover { color: var(--text-ink); background: var(--bg-subtle); }
.lg-link { padding: 0; border: none; background: none; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--primary-text); cursor: pointer; }
.lg-link:hover { text-decoration: underline; }
.lg-meter { height: 4px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; }
.lg-meter-fill { display: block; height: 100%; border-radius: inherit; background: var(--amber); transition: width 0.25s ease, background 0.25s; }
.lg-meter-fill--ok { background: var(--success); }

.lg-legal { display: flex; align-items: flex-start; gap: 9px; font-size: 12.5px; line-height: 1.5; color: var(--text-medium); cursor: pointer; }
.lg-legal input { width: 16px; height: 16px; margin-top: 1px; accent-color: var(--primary); }
.lg-legal-link { color: var(--primary-text); font-weight: 600; text-decoration: none; }
.lg-legal-link:hover { text-decoration: underline; }

.lg-error { margin: 0; padding: 10px 12px; border-radius: 10px; font-size: 13px; color: var(--danger); background: var(--danger-bg); animation: lg-shake 0.4s ease; }

/* Botones */
.lg-btn {
  position: relative; overflow: hidden;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  height: 50px; border: none; border-radius: 12px;
  background: var(--primary); color: #fff;
  font: inherit; font-size: 15px; font-weight: 700; cursor: pointer;
  box-shadow: 0 10px 24px color-mix(in srgb, var(--primary) 32%, transparent);
  transition: transform 0.15s, box-shadow 0.2s, opacity 0.2s;
}
.lg-btn::after { content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, 0.22) 50%, transparent 70%); transform: translateX(-100%); }
.lg-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 14px 30px color-mix(in srgb, var(--primary) 40%, transparent); }
.lg-btn:hover:not(:disabled)::after { transform: translateX(100%); transition: transform 0.7s ease; }
.lg-btn:active:not(:disabled) { transform: translateY(0) scale(0.99); }
.lg-btn:disabled { opacity: 0.55; cursor: not-allowed; box-shadow: none; }
.lg-btn-arrow { transition: transform 0.2s; }
.lg-btn:hover:not(:disabled) .lg-btn-arrow { transform: translateX(3px); }
.lg-spinner { width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid rgba(255, 255, 255, 0.35); border-top-color: #fff; animation: lg-spin 0.8s linear infinite; }

.lg-divider { display: flex; align-items: center; gap: 12px; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-faint); }
.lg-divider::before, .lg-divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
.lg-google { display: flex; align-items: center; justify-content: center; gap: 10px; height: 48px; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg-surface); font: inherit; font-size: 14px; font-weight: 600; color: var(--text-ink); cursor: pointer; transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s; }
.lg-google:hover { border-color: var(--text-faint); transform: translateY(-1px); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06); }
.lg-terms { margin: 0; font-size: 11.5px; line-height: 1.5; text-align: center; color: var(--text-faint); }

/* Transiciones */
.lg-swap-enter-active, .lg-swap-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.lg-swap-enter-from { opacity: 0; transform: translateY(8px); }
.lg-swap-leave-to { opacity: 0; transform: translateY(-8px); }

@keyframes lg-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes lg-shake { 0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@keyframes lg-spin { to { transform: rotate(360deg); } }
@keyframes lg-band { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(30px, 10px); } }

/* Móvil: banda de color animada en lugar de la vitrina */
.lg-mobile-band { display: none; }
@media (max-width: 900px) {
  .lg { grid-template-columns: 1fr; }
  .lg-hero { display: none; }
  .lg-side { place-items: start center; padding: 0 20px 40px; }
  .lg-mobile-band {
    display: block; position: relative; width: calc(100% + 40px); margin: 0 -20px 28px; height: 120px; overflow: hidden;
    background: linear-gradient(140deg, var(--primary), var(--primary-mid));
    border-radius: 0 0 28px 28px;
  }
  .lg-band-orb { position: absolute; border-radius: 50%; filter: blur(30px); animation: lg-band 8s ease-in-out infinite; }
  .lg-band-orb--a { width: 140px; height: 140px; background: var(--amber); opacity: 0.55; top: -50px; right: 10%; }
  .lg-band-orb--b { width: 110px; height: 110px; background: #22d3ee; opacity: 0.3; bottom: -50px; left: 10%; animation-direction: reverse; }
  .lg-side { display: flex; flex-direction: column; align-items: center; }
  .lg-card { margin-top: -84px; padding: 22px 20px; border-radius: 20px; background: var(--bg-surface); border: 1px solid var(--border); box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08); }
  .lg-card-logo { display: flex; }
}
@media (prefers-reduced-motion: reduce) {
  .lg *, .lg *::before, .lg *::after { animation: none !important; transition: none !important; }
}
</style>
