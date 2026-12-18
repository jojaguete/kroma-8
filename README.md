# Kroma 8 (v3 — Fluid Mobile + Fullscreen)

Puzle 8×8 de cristal y neón optimizado para **iPhone, Android y PC** en **GitHub Pages (coste 0 €)**.

## Mejoras de la v3
- **Safe Area iOS/Android:** respeta el notch, la barra superior y los gestos inferiores (`env(safe-area-inset-*)`).
- **Pantalla completa en Android:** botón `⛶` en la cabecera que activa la Fullscreen API en navegadores compatibles (además del modo PWA standalone).
- **Rendimiento fluido 60 fps:** eliminado el `shadowBlur` continuo por celda en Canvas y añadidos bloques estilo cristal con brillo plano.
- **Arrastre arreglado:** `touch-action: none` en `.tray` y `.tray-slot`, cierre limpio en `pointercancel` y **pieza flotante** elevada sobre el dedo al arrastrar.
- **Icono de acceso directo:** `assets/icon.svg` enlazado como `apple-touch-icon`, `favicon` y cabecera del Dashboard.
