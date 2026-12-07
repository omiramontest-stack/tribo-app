<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import WalletPassPreview from '@/app/components/Wallet/WalletPassPreview.vue'
import { SHOWCASE_ACTIVITY, SHOWCASE_HEADLINE_WORDS, SHOWCASE_PASSES, SHOWCASE_TIMING } from '@/app/config/loginShowcase'

/**
 * Vitrina del login: un mazo de pases reales (mismo componente que ve el negocio) que
 * rota solo, actividad en vivo simulada y un titular que cambia. Se pausa al pasar el
 * mouse y queda quieta con "reducir movimiento".
 */
const activePass = ref(0)
const activeActivity = ref(0)
const activeWord = ref(0)
const paused = ref(false)

const timers: ReturnType<typeof setInterval>[] = []

function every(ms: number, fn: () => void) {
  timers.push(setInterval(() => { if (!paused.value) fn() }, ms))
}

/** Posición de cada pase en el mazo: 0 = al frente. */
function deckSlot(index: number): number {
  return (index - activePass.value + SHOWCASE_PASSES.length) % SHOWCASE_PASSES.length
}

const activity = computed(() => SHOWCASE_ACTIVITY[activeActivity.value])
const headlineWord = computed(() => SHOWCASE_HEADLINE_WORDS[activeWord.value])

function bringToFront(index: number) {
  activePass.value = index
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  every(SHOWCASE_TIMING.passRotation, () => { activePass.value = (activePass.value + 1) % SHOWCASE_PASSES.length })
  every(SHOWCASE_TIMING.activityRotation, () => { activeActivity.value = (activeActivity.value + 1) % SHOWCASE_ACTIVITY.length })
  every(SHOWCASE_TIMING.headlineRotation, () => { activeWord.value = (activeWord.value + 1) % SHOWCASE_HEADLINE_WORDS.length })
})
onBeforeUnmount(() => timers.forEach(clearInterval))
</script>

<template>
  <div class="ls" @mouseenter="paused = true" @mouseleave="paused = false">
    <span class="ls-orb ls-orb--a" aria-hidden="true" />
    <span class="ls-orb ls-orb--b" aria-hidden="true" />
    <span class="ls-orb ls-orb--c" aria-hidden="true" />
    <span class="ls-grid" aria-hidden="true" />

    <div class="ls-content">
      <h2 class="ls-title">
        Convierte visitas en
        <span class="ls-word-wrap">
          <Transition name="ls-word" mode="out-in">
            <span :key="headlineWord" class="ls-word">{{ headlineWord }}</span>
          </Transition>
        </span>
      </h2>
      <p class="ls-sub">Tarjetas de lealtad en Apple Wallet y Google Wallet. Sin apps, sin tarjetas de papel.</p>

      <div class="ls-stage" aria-hidden="true">
        <div class="ls-deck">
          <div
            v-for="(pass, i) in SHOWCASE_PASSES"
            :key="pass.businessName"
            class="ls-card"
            :data-slot="deckSlot(i)"
            @click="bringToFront(i)"
          >
            <WalletPassPreview
              :rules="pass.rules"
              :business-name="pass.businessName"
              :background="pass.background"
              :accent="pass.accent"
              compact
            />
          </div>
        </div>

        <div class="ls-toast-anchor">
          <Transition name="ls-toast" mode="out-in">
            <div :key="activeActivity" class="ls-toast">
              <span class="ls-toast-icon">{{ activity.emoji }}</span>
              <span class="ls-toast-text">{{ activity.text }}</span>
              <span class="ls-toast-time">ahora</span>
            </div>
          </Transition>
        </div>
      </div>

      <ul class="ls-perks">
        <li><span aria-hidden="true">⚡</span> Lista en 3 minutos</li>
        <li><span aria-hidden="true">🔔</span> Avisos al estar cerca</li>
        <li><span aria-hidden="true">📈</span> Analítica en tiempo real</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.ls {
  position: relative;
  height: 100%;
  overflow: hidden;
  background: linear-gradient(140deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 70%, #000) 55%, var(--primary-mid) 100%);
  color: #fff;
}
.ls-orb { position: absolute; border-radius: 50%; filter: blur(60px); opacity: 0.55; pointer-events: none; }
.ls-orb--a { width: 340px; height: 340px; background: var(--amber); top: -120px; right: -80px; animation: ls-drift 14s ease-in-out infinite; }
.ls-orb--b { width: 260px; height: 260px; background: #22d3ee; bottom: -100px; left: -60px; opacity: 0.3; animation: ls-drift 18s ease-in-out infinite reverse; }
.ls-orb--c { width: 180px; height: 180px; background: #f472b6; top: 45%; left: 55%; opacity: 0.22; animation: ls-drift 22s ease-in-out infinite; }
.ls-grid {
  position: absolute; inset: 0; pointer-events: none; opacity: 0.08;
  background-image: radial-gradient(circle, #fff 1px, transparent 1px);
  background-size: 28px 28px;
  mask-image: radial-gradient(ellipse at center, #000 30%, transparent 75%);
}

.ls-content { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; gap: 18px; justify-content: center; padding: 0 clamp(28px, 5vw, 64px); }
.ls-title { margin: 0; font-size: clamp(28px, 3.2vw, 42px); font-weight: 800; line-height: 1.12; letter-spacing: -0.03em; animation: ls-rise 0.7s ease both; }
.ls-word-wrap { display: block; min-height: 1.15em; }
.ls-word { display: inline-block; color: var(--amber); }
.ls-sub { margin: 0; max-width: 400px; font-size: 15px; line-height: 1.55; color: rgba(255, 255, 255, 0.82); animation: ls-rise 0.7s 0.1s ease both; }

/* Mazo de pases */
.ls-stage { position: relative; height: 380px; margin-top: 8px; animation: ls-rise 0.8s 0.2s ease both; }
.ls-deck { position: absolute; left: 50%; top: 18px; width: 240px; translate: -50% 0; scale: 0.9; transform-origin: 50% 0; }
.ls-card { position: absolute; inset: 0 auto auto 0; width: 240px; cursor: pointer; transition: transform 0.8s cubic-bezier(0.3, 1.1, 0.4, 1), opacity 0.6s ease, filter 0.6s ease; transform-origin: 50% 100%; }
.ls-card[data-slot="0"] { z-index: 3; transform: translate(0, 0) rotate(-2deg); filter: drop-shadow(0 30px 40px rgba(0, 0, 0, 0.4)); }
.ls-card[data-slot="1"] { z-index: 2; transform: translate(70px, -18px) rotate(8deg) scale(0.9); opacity: 0.85; filter: drop-shadow(0 16px 24px rgba(0, 0, 0, 0.3)) brightness(0.92); }
.ls-card[data-slot="2"] { z-index: 1; transform: translate(-70px, -26px) rotate(-11deg) scale(0.82); opacity: 0.6; filter: drop-shadow(0 12px 20px rgba(0, 0, 0, 0.25)) brightness(0.85); }
.ls-deck { animation: ls-float 6s ease-in-out infinite; }
.ls-toast-anchor { position: absolute; left: calc(50% + 70px); top: 150px; z-index: 4; }

/* Actividad en vivo */
.ls-toast {
  display: flex; align-items: center; gap: 10px; width: max-content; max-width: 260px;
  padding: 10px 14px; border-radius: 14px;
  background: rgba(255, 255, 255, 0.95); color: #111; box-shadow: 0 14px 30px rgba(0, 0, 0, 0.25);
}
.ls-toast-icon { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: #f4f1ea; font-size: 15px; }
.ls-toast-text { flex: 1; font-size: 13px; font-weight: 700; }
.ls-toast-time { font-size: 11px; color: #6b7280; }

.ls-perks { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; animation: ls-rise 0.8s 0.3s ease both; }
.ls-perks li { padding: 7px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.16); font-size: 12.5px; font-weight: 600; backdrop-filter: blur(6px); }

/* Transiciones */
.ls-word-enter-active, .ls-word-leave-active { transition: opacity 0.3s ease, transform 0.3s ease, filter 0.3s ease; }
.ls-word-enter-from { opacity: 0; transform: translateY(14px); filter: blur(4px); }
.ls-word-leave-to { opacity: 0; transform: translateY(-14px); filter: blur(4px); }
.ls-toast-enter-active { transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.2, 1.3, 0.4, 1); }
.ls-toast-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.ls-toast-enter-from { opacity: 0; transform: translateY(16px) scale(0.95); }
.ls-toast-leave-to { opacity: 0; transform: translateY(-10px) scale(0.98); }

@keyframes ls-drift { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(30px, 40px) scale(1.1); } 66% { transform: translate(-25px, 15px) scale(0.95); } }
@keyframes ls-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@keyframes ls-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }

@media (max-height: 780px) { .ls-stage { height: 320px; } .ls-deck { scale: 0.76; } .ls-perks { display: none; } }
@media (max-width: 1200px) { .ls-toast-anchor { left: auto; right: 12px; top: auto; bottom: 8px; } }
@media (prefers-reduced-motion: reduce) {
  .ls *, .ls *::before, .ls *::after { animation: none !important; transition: none !important; }
}
</style>
