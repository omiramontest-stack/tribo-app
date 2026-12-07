<script setup lang="ts">
import type { OnboardingStepId } from '@/domain/onboarding/OnboardingProgress'

/**
 * Mini animación que muestra cómo se hace cada paso de la guía (la wallet se arma, el
 * pase llega al celular, el sello se marca…). Es decorativa: el texto del paso explica
 * lo mismo para lectores de pantalla. Los estilos base son el estado final, así que con
 * "reducir movimiento" se ve la escena terminada y quieta.
 */
defineProps<{ stepId: OnboardingStepId }>()

const CARD_STAMPS = 6
const SCAN_STAMPS = 5
const SCAN_FILLED_BEFORE = 2
const TEAM_MEMBERS = ['A', 'L'] as const
</script>

<template>
  <div class="gss" aria-hidden="true">
    <!-- 1. Crear wallet: la tarjeta se arma -->
    <div v-if="stepId === 'createWallet'" class="gss-scene gss-create">
      <div class="gss-card">
        <div class="gss-card-head">
          <span class="gss-logo" />
          <span class="gss-bar gss-bar--title" />
        </div>
        <div class="gss-stamps">
          <span v-for="i in CARD_STAMPS" :key="i" class="gss-stamp gss-stamp--pop" :style="{ '--i': i }" />
        </div>
        <span class="gss-bar gss-bar--reward" />
      </div>
      <span class="gss-cursor" />
    </div>

    <!-- 2. Generar pase: se llena el formulario y sale el pase -->
    <div v-else-if="stepId === 'issuePass'" class="gss-scene gss-issue">
      <div class="gss-form">
        <span class="gss-input"><span class="gss-typing" /></span>
        <span class="gss-input"><span class="gss-typing gss-typing--late" /></span>
        <span class="gss-btn">Generar pase</span>
      </div>
      <div class="gss-mini-pass">
        <span class="gss-logo" />
        <span class="gss-qr" />
        <span class="gss-sparkle">✦</span>
      </div>
    </div>

    <!-- 3. Entregar pase: QR → celular → wallet -->
    <div v-else-if="stepId === 'sharePass'" class="gss-scene gss-share">
      <div class="gss-qr-big"><span class="gss-scanline" /></div>
      <span class="gss-flying-pass" />
      <div class="gss-phone">
        <span class="gss-wallet-card gss-wallet-card--back" />
        <span class="gss-wallet-card gss-wallet-card--back2" />
        <span class="gss-wallet-card gss-wallet-card--new" />
        <span class="gss-added">Agregado ✓</span>
      </div>
    </div>

    <!-- 4. Primer escaneo: el sello se marca -->
    <div v-else-if="stepId === 'firstScan'" class="gss-scene gss-scan">
      <div class="gss-phone gss-phone--wide">
        <div class="gss-stamps gss-stamps--row">
          <span
            v-for="i in SCAN_STAMPS"
            :key="i"
            class="gss-stamp"
            :class="{ 'gss-stamp--filled': i <= SCAN_FILLED_BEFORE, 'gss-stamp--new': i === SCAN_FILLED_BEFORE + 1 }"
          />
        </div>
        <span class="gss-qr gss-qr--center" />
      </div>
      <div class="gss-viewfinder"><span /><span /><span /><span /></div>
      <span class="gss-plus">+1</span>
    </div>

    <!-- 5. Ubicación: el cliente llega y aparece el aviso -->
    <div v-else-if="stepId === 'locationAlerts'" class="gss-scene gss-geo">
      <div class="gss-map">
        <span class="gss-ring" />
        <span class="gss-ring gss-ring--late" />
        <span class="gss-pin">📍</span>
        <span class="gss-walker" />
      </div>
      <div class="gss-notif gss-notif--geo"><span class="gss-logo" /> Estás cerca · ¡pasa por tu sello!</div>
    </div>

    <!-- 6. Campaña: llegan las notificaciones -->
    <div v-else-if="stepId === 'firstCampaign'" class="gss-scene gss-campaign">
      <div class="gss-phone gss-phone--tall">
        <div class="gss-notif gss-notif--a"><span class="gss-logo" /> 2x1 solo hoy ☕</div>
        <div class="gss-notif gss-notif--b"><span class="gss-logo" /> Te falta 1 sello 🎁</div>
      </div>
      <span class="gss-send">➤</span>
    </div>

    <!-- 7. Equipo: se suman personas -->
    <div v-else class="gss-scene gss-team">
      <span class="gss-avatar gss-avatar--you">Tú</span>
      <span
        v-for="(member, i) in TEAM_MEMBERS"
        :key="member"
        class="gss-avatar gss-avatar--join"
        :class="i === 0 ? 'gss-avatar--left' : 'gss-avatar--right'"
      >{{ member }}<span class="gss-check">✓</span></span>
    </div>
  </div>
</template>

<style scoped>
.gss {
  --gss-brand: var(--primary);
  --gss-accent: var(--amber);
  --gss-loop: 4.2s;
  /* QR ilustrativo (no codifica nada). */
  --gss-qr-img: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 21 21' shape-rendering='crispEdges'><path fill='%23111' d='M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z'/><path fill='%23fff' d='M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z'/><path fill='%23111' d='M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2zM9 1h2v2H9zM8 4h1v2H8zM11 5h2v1h-2zM9 8h3v1H9zM14 9h2v2h-2zM18 8h2v1h-2zM8 10h1v3H8zM10 11h2v2h-2zM1 9h2v1H1zM4 8h2v2H4zM15 13h3v1h-3zM19 12h1v3h-1zM9 15h2v2H9zM12 14h1v3h-1zM14 16h2v2h-2zM17 17h3v1h-3zM9 18h3v2H9zM15 19h2v1h-2zM13 11h1v1h-1z'/></svg>");
  position: relative;
  width: 220px;
  height: 140px;
  flex-shrink: 0;
  border-radius: 14px;
  overflow: hidden;
  background:
    radial-gradient(circle at 85% 10%, color-mix(in srgb, var(--gss-accent) 28%, transparent), transparent 55%),
    color-mix(in srgb, var(--gss-brand) 8%, var(--bg-page));
  border: 1px solid var(--border);
}
.gss-scene { position: absolute; inset: 0; display: grid; place-items: center; }
.gss * { box-sizing: border-box; }

/* Piezas comunes */
.gss-logo { width: 12px; height: 12px; border-radius: 4px; background: var(--gss-accent); flex-shrink: 0; display: inline-block; }
.gss-bar { display: block; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, 0.55); }
.gss-qr { width: 26px; height: 26px; border-radius: 3px; padding: 2px; background: #fff var(--gss-qr-img) center / calc(100% - 4px) no-repeat; }
.gss-phone { position: relative; width: 76px; height: 116px; border-radius: 14px; background: #10151f; border: 3px solid #2a3140; padding: 10px 7px; display: flex; flex-direction: column; gap: 6px; align-items: center; }
.gss-stamps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
.gss-stamps--row { grid-template-columns: repeat(5, 1fr); gap: 4px; }
.gss-stamp { width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.4); }
.gss-stamp--filled { background: var(--gss-accent); border-color: var(--gss-accent); }
.gss-notif { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.96); color: #111; font-size: 9.5px; font-weight: 700; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18); white-space: nowrap; }

/* 1. Crear wallet */
.gss-card { width: 150px; padding: 12px; border-radius: 14px; background: var(--gss-brand); display: flex; flex-direction: column; gap: 10px; box-shadow: 0 12px 26px rgba(0, 0, 0, 0.22); animation: gss-build var(--gss-loop) ease-in-out infinite; }
.gss-card-head { display: flex; align-items: center; gap: 8px; }
.gss-bar--title { width: 60px; }
.gss-bar--reward { width: 90px; background: var(--gss-accent); opacity: 0.8; }
.gss-create .gss-stamps { grid-template-columns: repeat(6, 1fr); }
.gss-stamp--pop { background: var(--gss-accent); border-color: var(--gss-accent); animation: gss-pop var(--gss-loop) ease-out infinite; animation-delay: calc(var(--i) * 0.18s); }
.gss-cursor { position: absolute; width: 14px; height: 14px; border-radius: 50%; background: rgba(255, 255, 255, 0.9); border: 2px solid var(--gss-brand); right: 40px; bottom: 26px; animation: gss-tap var(--gss-loop) ease-in-out infinite; }
@keyframes gss-build {
  0% { transform: scale(0.9); background: transparent; outline: 2px dashed var(--border); }
  20%, 100% { transform: scale(1); background: var(--gss-brand); outline: 2px dashed transparent; }
}
@keyframes gss-pop {
  0%, 25% { transform: scale(0); }
  35% { transform: scale(1.25); }
  42%, 100% { transform: scale(1); }
}
@keyframes gss-tap {
  0%, 15% { transform: translate(-60px, -50px); opacity: 0; }
  30% { transform: translate(0, 0); opacity: 1; }
  36% { transform: scale(0.75); }
  42%, 80% { transform: scale(1); opacity: 1; }
  100% { opacity: 0; }
}

/* 2. Generar pase */
.gss-issue { grid-template-columns: auto auto; gap: 14px; }
.gss-form { width: 92px; padding: 10px; border-radius: 12px; background: var(--bg-surface); display: flex; flex-direction: column; gap: 7px; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1); }
.gss-input { height: 12px; border-radius: 4px; border: 1px solid var(--border); padding: 3px; }
.gss-typing { display: block; height: 100%; width: 80%; border-radius: 2px; background: var(--text-faint); animation: gss-type var(--gss-loop) steps(8) infinite; }
.gss-typing--late { width: 60%; animation-delay: 0.5s; }
.gss-btn { margin-top: 2px; padding: 4px; border-radius: 5px; background: var(--gss-brand); color: #fff; font-size: 7.5px; font-weight: 800; text-align: center; animation: gss-press var(--gss-loop) ease-in-out infinite; }
.gss-mini-pass { position: relative; width: 60px; height: 84px; border-radius: 10px; background: var(--gss-brand); padding: 8px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; box-shadow: 0 10px 22px rgba(0, 0, 0, 0.25); animation: gss-slide-in var(--gss-loop) cubic-bezier(0.2, 1.3, 0.4, 1) infinite; }
.gss-mini-pass .gss-logo { align-self: flex-start; }
.gss-sparkle { position: absolute; top: -8px; right: -8px; color: var(--gss-accent); font-size: 16px; animation: gss-twinkle var(--gss-loop) ease-in-out infinite; }
@keyframes gss-type { 0% { width: 0; } 30%, 100% { width: 80%; } }
@keyframes gss-press { 0%, 40% { transform: scale(1); } 45% { transform: scale(0.9); } 50%, 100% { transform: scale(1); } }
@keyframes gss-slide-in { 0%, 48% { transform: translateX(-30px) scale(0.6); opacity: 0; } 62%, 100% { transform: none; opacity: 1; } }
@keyframes gss-twinkle { 0%, 60% { transform: scale(0) rotate(0); } 70% { transform: scale(1.3) rotate(90deg); } 80%, 100% { transform: scale(1) rotate(90deg); } }

/* 3. Entregar pase */
.gss-share { grid-template-columns: auto auto; gap: 44px; }
.gss-qr-big { position: relative; width: 56px; height: 56px; border-radius: 8px; overflow: hidden; border: 3px solid #fff; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15); background: #fff var(--gss-qr-img) center / 100% no-repeat; }
.gss-scanline { position: absolute; left: 0; right: 0; height: 3px; background: var(--gss-accent); box-shadow: 0 0 10px var(--gss-accent); animation: gss-scanline var(--gss-loop) ease-in-out infinite; }
.gss-flying-pass { position: absolute; width: 26px; height: 36px; border-radius: 5px; background: var(--gss-brand); left: 70px; top: 52px; opacity: 0; animation: gss-fly var(--gss-loop) ease-in-out infinite; }
.gss-wallet-card { position: absolute; left: 7px; right: 7px; height: 30px; border-radius: 6px; }
.gss-wallet-card--back { top: 12px; background: #3b82f6; }
.gss-wallet-card--back2 { top: 26px; background: #ef4444; }
.gss-wallet-card--new { top: 40px; height: 50px; background: var(--gss-brand); border: 1px solid rgba(255, 255, 255, 0.2); animation: gss-land var(--gss-loop) ease-out infinite; }
.gss-added { position: absolute; bottom: 6px; font-size: 7.5px; font-weight: 800; color: #4ade80; animation: gss-fade-late var(--gss-loop) ease infinite; }
@keyframes gss-scanline { 0% { top: 0; } 25% { top: calc(100% - 3px); } 35%, 100% { top: 0; opacity: 0; } }
@keyframes gss-fly { 0%, 30% { transform: translateX(0) scale(0.5); opacity: 0; } 35% { opacity: 1; } 55% { transform: translateX(62px) scale(1); opacity: 1; } 60%, 100% { opacity: 0; } }
@keyframes gss-land { 0%, 55% { transform: translateY(40px); opacity: 0; } 68%, 100% { transform: none; opacity: 1; } }
@keyframes gss-fade-late { 0%, 68% { opacity: 0; } 76%, 100% { opacity: 1; } }

/* 4. Primer escaneo */
.gss-phone--wide { width: 108px; height: 100px; background: var(--gss-brand); border-color: #2a3140; justify-content: space-between; padding: 12px 8px; }
.gss-qr--center { width: 34px; height: 34px; }
.gss-stamp--new { animation: gss-stamp-in var(--gss-loop) ease-out infinite; background: var(--gss-accent); border-color: var(--gss-accent); }
.gss-viewfinder { position: absolute; width: 52px; height: 52px; top: 68px; left: 50%; translate: -50% 0; animation: gss-focus var(--gss-loop) ease-in-out infinite; }
.gss-viewfinder span { position: absolute; width: 12px; height: 12px; border: 3px solid var(--gss-accent); }
.gss-viewfinder span:nth-child(1) { top: 0; left: 0; border-right: none; border-bottom: none; border-radius: 4px 0 0 0; }
.gss-viewfinder span:nth-child(2) { top: 0; right: 0; border-left: none; border-bottom: none; border-radius: 0 4px 0 0; }
.gss-viewfinder span:nth-child(3) { bottom: 0; left: 0; border-right: none; border-top: none; border-radius: 0 0 0 4px; }
.gss-viewfinder span:nth-child(4) { bottom: 0; right: 0; border-left: none; border-top: none; border-radius: 0 0 4px 0; }
.gss-plus { position: absolute; top: 14px; right: 46px; font-size: 14px; font-weight: 900; color: var(--gss-accent); opacity: 0; animation: gss-float-up var(--gss-loop) ease-out infinite; }
@keyframes gss-focus { 0% { transform: scale(1.5); opacity: 0; } 15% { opacity: 1; } 35% { transform: scale(1); } 45% { transform: scale(0.92); } 50%, 100% { transform: scale(1); opacity: 0; } }
@keyframes gss-stamp-in { 0%, 45% { transform: scale(0); } 55% { transform: scale(1.4); } 62%, 100% { transform: scale(1); } }
@keyframes gss-float-up { 0%, 50% { transform: translateY(8px); opacity: 0; } 60% { opacity: 1; } 85% { transform: translateY(-10px); opacity: 1; } 100% { opacity: 0; } }

/* 5. Ubicación */
.gss-map {
  position: absolute; inset: 0;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--text-faint) 25%, transparent) 1px, transparent 1px) 0 0 / 22px 22px,
    linear-gradient(color-mix(in srgb, var(--text-faint) 25%, transparent) 1px, transparent 1px) 0 0 / 22px 22px;
}
.gss-pin { position: absolute; left: 68%; top: 72px; font-size: 18px; translate: -50% -100%; }
.gss-ring { position: absolute; left: 68%; top: 70px; width: 56px; height: 56px; translate: -50% -50%; border-radius: 50%; border: 2px solid var(--gss-brand); background: color-mix(in srgb, var(--gss-brand) 12%, transparent); animation: gss-ripple 2.1s ease-out infinite; }
.gss-ring--late { animation-delay: 1.05s; }
.gss-walker { position: absolute; left: 68%; top: 84px; width: 12px; height: 12px; border-radius: 50%; background: var(--gss-accent); border: 2px solid #fff; translate: -50% -50%; animation: gss-walk var(--gss-loop) ease-in-out infinite; }
.gss-notif--geo { position: absolute; top: 8px; left: 10px; right: 10px; animation: gss-drop var(--gss-loop) cubic-bezier(0.2, 1.2, 0.4, 1) infinite; }
@keyframes gss-ripple { from { transform: scale(0.4); opacity: 0.9; } to { transform: scale(1.6); opacity: 0; } }
@keyframes gss-walk { 0% { transform: translate(-110px, 30px); } 45%, 100% { transform: translate(0, 0); } }
@keyframes gss-drop { 0%, 48% { transform: translateY(-60px); opacity: 0; } 58%, 88% { transform: none; opacity: 1; } 100% { transform: translateY(-60px); opacity: 0; } }

/* 6. Campaña */
.gss-phone--tall { width: 120px; height: 124px; padding: 14px 6px; gap: 6px; justify-content: flex-start; }
.gss-phone--tall .gss-notif { width: 100%; font-size: 8.5px; padding: 5px 6px; }
.gss-notif--a { animation: gss-stack-a var(--gss-loop) cubic-bezier(0.2, 1.2, 0.4, 1) infinite; }
.gss-notif--b { animation: gss-stack-b var(--gss-loop) cubic-bezier(0.2, 1.2, 0.4, 1) infinite; }
/* Se envía (botón), llega la primera, luego la segunda; ambas se quedan y se van juntas. */
@keyframes gss-stack-a { 0%, 28% { transform: translateY(-40px); opacity: 0; } 36%, 90% { transform: none; opacity: 1; } 100% { transform: translateY(-40px); opacity: 0; } }
@keyframes gss-stack-b { 0%, 46% { transform: translateY(-40px); opacity: 0; } 54%, 90% { transform: none; opacity: 1; } 100% { transform: translateY(-40px); opacity: 0; } }
.gss-send { position: absolute; right: 22px; bottom: 18px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--gss-brand); color: var(--gss-accent); font-size: 13px; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.2); animation: gss-pulse var(--gss-loop) ease-in-out infinite; }
@keyframes gss-pulse { 0%, 20% { transform: scale(1); } 26% { transform: scale(0.85); } 34%, 100% { transform: scale(1); } }

/* 7. Equipo */
.gss-avatar { position: absolute; top: 50%; left: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 800; color: #fff; border: 3px solid var(--bg-surface); box-shadow: 0 6px 14px rgba(0, 0, 0, 0.15); }
.gss-avatar--you { background: var(--gss-brand); z-index: 1; }
.gss-avatar--join { background: var(--gss-accent); color: var(--gss-brand); }
.gss-avatar--left { transform: translateX(-52px); animation: gss-join-left var(--gss-loop) cubic-bezier(0.2, 1.3, 0.4, 1) infinite; }
.gss-avatar--right { transform: translateX(52px); animation: gss-join-right var(--gss-loop) cubic-bezier(0.2, 1.3, 0.4, 1) infinite; animation-delay: 0.35s; }
.gss-check { position: absolute; right: -4px; bottom: -4px; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; background: var(--success); color: #fff; font-size: 9px; border: 2px solid var(--bg-surface); animation: gss-fade-late var(--gss-loop) ease infinite; }
@keyframes gss-join-left { 0%, 10% { transform: translateX(-130px); opacity: 0; } 40%, 100% { transform: translateX(-52px); opacity: 1; } }
@keyframes gss-join-right { 0%, 10% { transform: translateX(130px); opacity: 0; } 40%, 100% { transform: translateX(52px); opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .gss *, .gss *::before, .gss *::after { animation: none !important; }
  .gss-flying-pass, .gss-viewfinder, .gss-plus { display: none; }
}
@media (max-width: 600px) {
  .gss { width: 100%; }
}
</style>
