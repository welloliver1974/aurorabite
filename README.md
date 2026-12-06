# Aurora Drift: Expedição Boreal

Remake 2.5D moderno e original inspirado no clássico loop de travessia no gelo, com identidade própria (Aurora Drift). O projeto usa a mesma base técnica dos jogos Canyon Strike 2.5D e Pitfall 25D HD: Next.js 14 + TypeScript + Tailwind + React Three Fiber + Zustand + áudio procedural + Capacitor (Android) + Tauri (Windows).

> iOS não é alvo deste projeto. Plataformas suportadas: Web, Android (APK/AAB) e Windows (EXE/MSI/Setup).

## Conceito

Kai, o explorador, precisa atravessar quatro faixas de gelo à deriva, coletar blocos de gelo e construir um abrigo antes que a temperatura chegue a −40 °C.

- **Temperatura:** começa em +5 °C e cai até −40 °C. Abaixo de 0 °C o HUD entra em estado crítico. Ao atingir −40 °C, o jogador congela e perde uma vida.
- **Faixas:** quatro correntes independentes, com velocidade e direção próprias. Pisar em uma faixa carrega o jogador junto.
- **Girar faixa:** custa 1 bloco e inverte a corrente da faixa atual, permitindo alcançar blocos e sobreviver.
- **Abrigo:** com 16 blocos, ande até o igloo (Abrigo) na costa para concluir a fase.
- **Perigos:** água, borda do mapa, caranguejos, moluscos que abrem e fecham, gaivotas e um urso-polar que patrulha a costa.
- **Peixes dourados:** bônus de pontos e temperatura.
- **Vidas:** 3 por partida. Ao congelar, a temperatura reinicia em +5 °C.

## Modos

| Modo | Descrição |
| --- | --- |
| **Expedição** | 12 fases com dificuldade crescente, chefes de perigo e final. |
| **Clássico** | Travessia infinita; a dificuldade sobe com o tempo. |
| **Nevasca** | Temperatura acelerada, vento forte e multiplicador de pontos ×1,5. |

## Controles

### Teclado
- **Setas / WASD:** mover e pular entre faixas
- **Espaço:** girar a faixa atual (custa 1 bloco)
- **P:** pausar
- **M:** som
- **Esc:** menu / voltar

### Toque (Android e mobile web)
- **D-pad:** mover e pular
- **Swipe:** pular nas quatro direções
- **Botão Girar:** inverter a faixa
- Layout retrato, câmera com auto-ajuste ao viewport.

## Stack

- Next.js 14 (App Router, export estático)
- TypeScript
- Tailwind CSS
- Three.js + React Three Fiber + Drei + postprocessing
- Zustand (estado, persistência, conquistas)
- Áudio 100% procedural (Web Audio API)
- Capacitor 8 (Android)
- Tauri 2 (Windows)
- Vitest/testes: suíte unitária em `tests/engine.test.mjs` (`npm test` via `node --test`), `typecheck`, `next build` e verificação E2E/screenshots via Chrome CDP.

## Estrutura

```
src/
  app/                 layout, página, PWA e estilos globais
  components/game/     cena 3D, HUD, controles, simulação
  game/                engine, níveis, tipos, input, conquistas
  i18n/                strings PT/EN
  store/               Zustand + persistência v2 (aurora_drift_v2)
  utils/               áudio reativo, haptics, texturas procedurais, versão
public/
  assets/              key arts HD e sprites com contorno runtime
  icons/               ícones PWA (192x192 e 512x512)
  manifest.json        manifesto PWA
  sw.js                service worker cache-first
  og-image.png         imagem OpenGraph 1200x630
assets-src/            fonte do ícone/splash
docs/                  documentação do plano técnico v2
tests/                 testes unitários da engine (node --test)
.github/workflows/     CI web, Android e Windows
scripts/               geração de ícone, splash e runner de testes
android/               projeto Capacitor Android
src-tauri/             projeto Tauri Windows
dist-builds/           artefatos gerados + SHA256SUMS.txt + preview/
```

## Desenvolvimento

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`.

### Verificações

```bash
npm run typecheck
npm test
npm run build
```

## Build Android

Pré-requisitos: JDK 21 (Android Studio JBR funciona), Android SDK e Gradle wrapper incluído.

```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
npm run android:sync
cd android
.\gradlew.bat assembleDebug
.\gradlew.bat assembleRelease bundleRelease
```

Artefatos:

- `android/app/build/outputs/apk/debug/app-debug.apk`
- `android/app/build/outputs/apk/release/app-release.apk`
- `android/app/build/outputs/bundle/release/app-release.aab`

### Assinatura

O build de release usa `android/keystore.properties` e `android/keystore/aurora-drift-release.jks`.

- Alias: `aurora-drift`
- Senha: definida em `android/keystore.properties`

**Antes de publicar em uma loja, gere um keystore próprio e mantenha-o em local seguro.** O keystore incluído é apenas para builds locais/entrega inicial. `keystore.properties` e `*.jks` estão no `.gitignore`.

## Build Windows (Tauri)

Pré-requisitos: Rust (cargo), WebView2 e WiX/NSIS (o Tauri CLI baixa o necessário).

```bash
npm run desktop:build
```

Artefatos em `src-tauri/target/release/bundle/` (MSI, NSIS setup e executável).

## Artefatos desta entrega

Em `dist-builds/`:

- `AuroraDrift-1.0.0-debug.apk` — APK de depuração, instalável.
- `AuroraDrift-1.0.0-release.apk` — APK de release assinado.
- `AuroraDrift-1.0.0-release.aab` — AAB assinado para publicação.
- `AuroraDrift-1.0.0-windows-x64.msi` — instalador MSI (WiX).
- `AuroraDrift-1.0.0-windows-x64-setup.exe` — instalador NSIS.
- `AuroraDrift-1.0.0-windows-x64-portable.exe` — executável portátil.
- `SHA256SUMS.txt` — hashes SHA-256 dos seis artefatos.
- `preview/` — capturas de verificação: menu e jogo em retrato (390×844) e desktop (1280×800).

## Identidade e legal

- Nome, marca, HUD, appId e metadados são originais deste projeto.
- Nenhum asset, sprite, som ou texto do jogo original é distribuído.
- O loop de jogo é inspirado em mecânicas clássicas de arcade; a expressão visual e a identidade são novas.
- Antes de publicar, verifique disponibilidade de nome/marca no INPI e nas lojas (existe um app de cassino chamado "777 Aurora Drift" na Aptoide; o subtítulo "Expedição Boreal" ajuda a diferenciar, mas a checagem é recomendada).

## Estado atual / próximos passos

- [x] Loop jogável: faixas, saltos, blocos, temperatura, perigos, abrigo.
- [x] 12 fases, 3 modos, conquistas, ranking local, ajustes PT/EN.
- [x] HUD, menus, pausa, game over, vitória, tutorial.
- [x] Controles de teclado e toque.
- [x] Build web estático.
- [x] Android APK/AAB assinados.
- [x] Pacotes Windows (MSI, NSIS e portátil).
- [x] Verificação de fluxo: fase concluída, próxima fase, congelamento, game over, vitória e pausa.
- [x] Layout retrato mobile e controles de toque verificados (390×844 e 412×915).
- [x] Rework v2 — Fase 1 (orientação topo→baixo, eixo Z alinhado, peixe aquece temperatura, Nevasca ×1,5 global, gelo frágil `hp=1` e respawn imediato em `ready`); ver [plano técnico](docs/rework-v2-plan.md).
- [x] Rework v2 — Fases 2 e 3 (mouse na UI/Tauri, alvos `≥ 44/48 px`, `100dvh`, `clamp()` no toque, overlay de rotação em celular paisagem, rail lateral em tablet paisagem e Android `fullSensor`/imersivo).
- [x] Rework v2 — Fases 4–7 (menu com key art HD sem glass/blobs, HUD consolidado com termômetro vertical, sprites com contorno escuro, iglu de 16 blocos, input buffer `120 ms` + hitstop + shake + áudio reativo, Save v2, PWA, `npm test` e CI).
- [x] Key art, OG image e contorno HD nos sprites aplicados.
- [x] Auditoria visual pós-rework concluída (costa sem faixa traseira, água sem zig-zag, limpeza BFS nos sprites, icebergs contínuos, Lua reposicionada e `metadataBase` sem warnings).
- [x] Ajustes pós-entrega: modal `Ajustes` com scroll interno sem cortes e espaçamento ampliado das 4 faixas de gelo (Opção A) calibrado para celular, tablet e desktop/Windows.
- [x] Rebuild nativo final pós-rework v2 concluído (Android APK/AAB e Windows MSI/NSIS/Portátil em `dist-builds/` com `SHA256SUMS.txt` atualizado).
- [x] Modo paisagem no celular + 3 modos de controle no toque (`2 Mãos` padrão, `Joystick` contínuo e `Deslizar` aprimorado com seletor direto no Menu em dispositivos touch — ver `docs/rework-v2-plan.md`, seção 3 e 5).
- [ ] Testes em dispositivos Android físicos, ajuste fino de dificuldade e revisão final de marca/lojas (keystore definitivo antes de publicar).
