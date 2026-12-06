# Aurora Drift — Plano Técnico de Reformulação v2

> **Documento de referência no repositório — Status: CONCLUÍDO (Fases 1–7 + Auditoria Visual + Builds Nativos Android/Windows em 03/12/2026).**
> Alinha diagnóstico, decisões aprovadas, implementação das 7 fases, correções da auditoria visual, comandos de build e artefatos finais.
> **Regras invioláveis:** zero referências ao nome do jogo clássico original em código, assets, docs ou metadados; sem iOS (plataformas: Web, Android, Windows); UI em PT-BR e EN e código em inglês; zero dependências extras desnecessárias.

---

## 1. Diagnóstico e Decisões Aprovadas

### Problemas identificados na v1
1. **Orientação invertida:** costa e abrigo ficavam na parte inferior (`SHORE_Z = 5.15`, `LANE_Z = [3.05, 1.4, -0.25, -1.9]`), obrigando o jogador a subir para as faixas.
2. **Pegadinhas de eixo Z e bugs mecânicos na engine:**
   - Aurora em `z = -5` atravessaria a costa ao inverter Z; spawn de peixes com range fixo para o Z antigo; `pointLight` e neve desalinhados.
   - Peixe dourado não recuperava temperatura (apenas pontos).
   - Multiplicador `×1,5` do modo Nevasca aplicava apenas no bônus de fim de fase (não em blocos/peixes).
   - Gelo frágil (`fragile`) iniciava com `hp: 2` e não restaurava `hp` após regenerar.
   - Respawn durante o estado `ready` só executava ao voltar para `playing`.
3. **Mouse na UI (Windows/Tauri):** auditar foco do WebView2, `pointer-events` dos overlays, desmontagem do loader e estados `:hover` / `:focus-visible`.
4. **Mobile/tablet incompletos:** `100%` em vez de `100dvh`, `HUD` preso a `max-w-lg`, ausência de layout adaptativo para tablet retrato/paisagem e overlay de rotação em celular paisagem.
5. **Menu e HUD:** remover estética genérica (blobs `blur-[80px]`, glassmorphism excessivo, gradiente animado) em favor de key art full-bleed, tipografia condensada/mono e painéis sólidos.
6. **Gráficos e Game Feel:** direção "diorama ártico pintado HD" + hitstop, screen shake, popups, input buffer (120 ms) e áudio reativo.
7. **Infra e Produto:** Vitest, Playwright, PWA (`manifest.json`, ícones, `favicon.ico`), OG image, save v2 com migração de `aurora_drift_v1`, CI e assets de loja.

### Decisões aprovadas
- **Orientação:** costa + abrigo no **topo** (`SHORE_Z = -5.15`, `LANE_Z = [-3.05, -1.4, 0.25, 1.9]`). Kai nasce no topo, desce com `↓` para as faixas e sobe com `↑` para entregar os 16 blocos.
- **Mouse:** apenas para UI (menu, modais, botões, pausa, ajustes). Gameplay permanece teclado no desktop e toque no mobile.
- **Tablet e Mobile:** mobile retrato primeiro; celular paisagem exibe aviso para girar; tablet adaptativo em retrato e paisagem (rail lateral na paisagem).
- **Arte:** diorama ártico pintado em HD, contorno escuro, paleta limitada (`#06121f`, `#bfe9ff`, `#7dffc8`, `#ffb15e`, `#ff7a5c`), luz quente concentrada no abrigo.
- **Menu:** key art full-bleed + tipografia condensada + painéis sólidos (zero glassmorphism/blobs).

---

## 2. Roadmap das 7 Fases

### Fase 1 — Corrigir orientação, eixo Z e 4 bugs mecânicos (P0)
- `src/game/engine.ts`: inverter `SHORE_Z` e `LANE_Z`, inverter direção do salto (`↑` → `row - 1`, `↓` → `row + 1`), derivar spawn de peixes de `LANE_Z`, peixe aquecer `+6 °C`, multiplicador `1.5×` do modo Nevasca na coleta de blocos, gelo frágil com `hp: 1` e restauração de `hp` ao regenerar.
- `src/store/gameStore.ts`: multiplicador `1.5×` em `catchFish()`.
- `src/components/game/Simulation.tsx`: executar `engine.respawn()` já no estado `ready`.
- `src/components/game/World.tsx`, `Creatures.tsx`, `Effects.tsx`, `CameraRig.tsx`: espelhar costa, abrigo, água/espuma, urso, aurora, luzes, neve e `CameraRig.target.z = -1.4`.
- `src/components/game/MobileControls.tsx` e `src/i18n/strings.ts`: `aria-label` e textos atualizados (`16 blocos ↑ abrigo`, dica do peixe).

### Fase 2 — Mouse na UI e controles de toque (P0)
- Auditoria WebView2/Tauri (loader fora do DOM após fade, `pointer-events-auto` por overlay, `window.set_focus()`, bloqueio de `contextmenu`/arraste).
- `cursor: pointer`, `:hover`, `:active`, `:focus-visible`, alvos ≥ 44×44 px (≥ 48 px toque), pausa apenas no botão do HUD.

### Fase 3 — Mobile e tablet responsivo (P0)
- `100dvh`, `safe-area-inset-*`, `overscroll-behavior: none`, `clamp()` nos controles.
- Layouts: celular retrato, celular paisagem (overlay "Gire o aparelho"), tablet retrato, tablet paisagem (rail lateral), desktop.
- Capacitor: `fullSensor`, immersive mode, `FLAG_KEEP_SCREEN_ON`.
- Verificação em matriz CDP (`360×640` até `1920×1080`).

### Fase 4 — Menu e HUD (P1) — Concluída
- Key art full-bleed (`public/assets/keyart-desktop.png`, `public/assets/keyart-portrait.png`, `public/og-image.png`), remoção de blobs/glass, `.font-display` / `.font-mono-num`, 3 placas sólidas de modo, CTA sólido `#ffb15e`, HUD consolidado com termômetro vertical (`0 °C` marcado), 16 pips (`flex-wrap` no retrato), barra de combo e popups flutuantes.

### Fase 5 — Gráficos e Arte HD (P1) — Concluída
- Pipeline runtime de contorno escuro `#06121f` e limpeza de sprites (`useGameTextures.ts` com filtro BFS de componentes conectados), Kai ampliado (`1.38 × 1.92`) com invulnerabilidade por flash/pulso (sem `opacity: 0.35`), floes com borda retangular limpa (`makeRimTexture`), saia submersa e bounce ao pousar, costa esculpida revelando horizonte/icebergs/aurora e iglu de 16 blocos individuais com luz quente.

### Fase 6 — Game Feel (P1) — Concluída
- Input buffer `120 ms`, landing squash `80 ms`, hitstop `60–85 ms`, screen shake (`CameraRig.tsx`), janela de combo `2 s`, áudio reativo ao frio/vento e batimento abaixo de `0 °C` (`soundEngine.ts`), slider de volume e toggle de vibração (`haptics.ts`).

### Fase 7 — Infra, Testes e Produto (P2) — Concluída
- Suíte de 8 testes unitários (`npm test` via `node --test` em `tests/engine.test.mjs`), PWA (`manifest.json`, `sw.js`, `favicon.ico`, ícones `192`/`512`), `og-image.png` (`1200×630`) + `metadataBase`, `lang` dinâmico (`pt-BR`/`en`), versão única (`src/utils/version.ts`), Save v2 (`aurora_drift_v2` com migração automática de `aurora_drift_v1`) e CI (`.github/workflows/ci.yml`).

---

## 3. Auditoria Visual, Verificações e Artefatos Finais

### Correções da Auditoria Visual Pós-Fase 7
1. **Costa (`World.tsx`):** removida a faixa branca artificial na traseira da costa (`z = -12.1`), mantendo fechamento escuro limpo.
2. **Água (`World.tsx`):** substituído o padrão em zig-zag por ondulações horizontais suaves.
3. **Sprites (`useGameTextures.ts`):** limpeza via BFS de componentes conectados removeu ilhas isoladas acima do capuz de Kai e sob as patas do urso antes de aplicar o contorno `#06121f`.
4. **Icebergs e Lua (`World.tsx`):** cume nevado alinhado à inclinação da base (silhueta contínua) e Lua reposicionada para `[5.4, 8.2, -22]`.
5. **Metadados (`layout.tsx`):** `metadataBase: new URL('https://auroradrift.app')` eliminou warnings de OpenGraph/Twitter no `next build`.
6. **Modal de Ajustes (`HUD.tsx`):** header fixo com `border-b`, corpo rolável interno (`flex-1 min-h-0 overflow-y-auto`) contido pelo `overflow-hidden` do card (`max-h-[90dvh]`) e `SettingRow` compactado, eliminando o corte inferior e o vazamento da barra de rolagem.
7. **Espaçamento das 4 faixas de gelo — Opção A (`engine.ts`, `Lanes.tsx`, `CameraRig.tsx`, `World.tsx`, `useGameTextures.ts`):** `LANE_Z` ampliado para `[-2.95, -1.0, 0.95, 2.9]`, blocos mais profundos no eixo Z, enquadramento responsivo ajustado para celular retrato, tablet retrato/paisagem e desktop/Windows, sombra da água ajustada e limpeza BFS reforçada nas patas do urso polar.
8. **Correção do `.exe` e espaço inferior no celular (`sw.js`, `page.tsx`, `globals.css`, `CameraRig.tsx`, `MainActivity.java`, `styles.xml`):** desativação e autocura do Service Worker em shells nativos (`tauri.localhost`/Capacitor), fundo `#06121f` e recorte `shortEdges` no Android WebView e câmera retrato mais próxima (`neededWidth = 14.0`, `dir = (0, 1.32, 0.68)`, `targetZ = 0.25`) preenchendo a altura útil acima dos controles de toque.
9. **Sprites do Kai (`player_idle_front.png`, `player_walk_1..5.png`, `player_jump_vertical.png`):** preenchidas as luvas vazadas dos dois braços, corrigidas as lacunas nas botas e removidos os rastros verticais sob os pés no sprite de salto para evitar mão faltando ao espelhar esquerda/direita.
10. **Controles Mobile Ergonômicos e Modo Paisagem no Celular (`types.ts`, `gameStore.ts`, `strings.ts`, `MobileControls.tsx`, `HUD.tsx`, `CameraRig.tsx`):** adicionados 3 modos selecionáveis direto no Menu Inicial em telas de toque (e nos Ajustes): **2 Mãos** (padrão, trilha horizontal contínua à esquerda + botões grandes `Subir`/`Descer` e `Girar faixa` à direita), **Joystick** contínuo unificado e **Deslizar** aprimorado (múltiplos pulos contínuos); removido o bloqueio `"Gire o aparelho"`, adicionado HUD fino superior + termômetro compacto e enquadramento `isWideLandscape` para jogar no celular deitado.

### Verificações executadas
- `npm run typecheck`: passou (exit code `0`).
- `npm test`: **8/8 testes** unitários passaram (`tests/engine.test.mjs`).
- `npm run build`: passou sem warnings (`out/`).
- Auditoria Chrome CDP: zero erros de console, zero 404s, `overflowX: false` e `scrollH === clientH` em menu desktop (`1280×800`), menu e jogo celular retrato (`390×844`), menu e jogo celular paisagem (`844×390`), modal retrato (`360×640`), tablet retrato (`768×1024`) e tablet paisagem (`1024×768`).
- Smoke test do `AuroraDrift-1.0.0-windows-x64-portable.exe`: processo iniciado sem erro com janela ativa `"Aurora Drift: Expedição Boreal"`.
- Zero ocorrências do termo proibido em código, testes, CI e documentação.

### Artefatos gerados em `dist-builds/` (04/12/2026)
| Artefato | Plataforma | SHA-256 |
|---|---|---|
| `AuroraDrift-1.0.0-windows-x64-portable.exe` | Windows (Portátil) | `3e03bd3335d6f08d2f94db4e65b43d1a85ad7e33c7b7d4ff32eb3203bb38d21b` |
| `AuroraDrift-1.0.0-windows-x64-setup.exe` | Windows (NSIS Setup) | `81a04b1f6592ec0906f1a3c745f920897a846d7e2f80525ba838810da2908b2a` |
| `AuroraDrift-1.0.0-windows-x64.msi` | Windows (MSI WiX) | `e31d0bbd0330805a06d82becb147ff1c97b16b80e7e59852bf9dad242d83b51e` |
| `AuroraDrift-1.0.0-release.apk` | Android (Release assinado) | `ab68d18d1688d24f017204c254e3d778e7167eb5ed9aea49cc1d693ed7776bee` |
| `AuroraDrift-1.0.0-debug.apk` | Android (Debug) | `ef09072348222290c030d6422b9220d34cb0fe64c56f4570e629dfef4ffa2edf` |
| `AuroraDrift-1.0.0-release.aab` | Android (Play Store AAB) | `390730afc187ec23bcbea15745612275d0cdeeef1cdba062a5ce224e49991fa4` |

---

## 4. Comandos e Armadilhas

```powershell
# Verificação padrão após cada fase
npm run typecheck
npm run build

# Android (JDK 21 obrigatório)
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
npm run android:sync
cd android
.\gradlew.bat assembleDebug assembleRelease bundleRelease

# Windows (parar next dev antes)
npx tauri build
```

- **Java 11 no PATH:** sempre apontar `JAVA_HOME` para o JBR do Android Studio (Java 21).
- **Tauri com `next dev` aberto:** parar `npm run dev` antes de rodar `npx tauri build`.
- **Screenshots headless:** usar CDP `Emulation.setDeviceMetricsOverride` em vez de `--window-size`.
- **Globals de debug:** `window.__arctic` e `window.__store` só existem em `NODE_ENV !== 'production'`.

---

## 5. Backlog / Próximas Ideias

### Modo Paisagem no Celular (layout estilo console portátil)
- **Remover o bloqueio/pausa automática `"Gire o aparelho"`** (`isPhoneLandscape` em `HUD.tsx`) para permitir jogar com o celular deitado.
- **Câmera centralizada (`CameraRig.tsx`):** aproveitar as sobras laterais da proporção larga (`~2.1:1`) para os polegares sem tampar a costa nem as 4 faixas de gelo.
- **HUD superior ultra compacto (`~38 px`):** faixa fina única com fase, vidas, blocos (`0/16`), pontos, som e pausa + termômetro compacto na borda esquerda.
- **Controles de toque compactos (`MobileControls.tsx`):** D-pad menor (`~116 px`) e semitransparente no canto inferior esquerdo e botão **Girar faixa** (`~64 px`) no canto inferior direito (ou tela totalmente limpa no modo **Deslizar**).
