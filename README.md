<div align="center">

<img src="public/icon.svg" width="88" height="88" alt="DermaBridge Logo" />

# DermaBridge 0.7.0

**Diário visual de cuidados com a pele, mapa facial 3D e acompanhamento de pintas — responsivo para celular, tablet e computador.**

[![Versão](https://img.shields.io/badge/versão-0.7.0-0666c5?style=for-the-badge)](https://github.com/Lucaasrm6/DermaBridge/releases)
[![React 19 + Vite](https://img.shields.io/badge/React_19_+_Vite-8-61dafb?style=for-the-badge&logo=react&logoColor=0b1929)](https://vite.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Android Capacitor](https://img.shields.io/badge/Android_8+-Capacitor_9-0e8270?style=for-the-badge&logo=android&logoColor=white)](https://capacitorjs.com)
[![IA Local](https://img.shields.io/badge/IA_Local-MediaPipe_+_AAINA-1f883d?style=for-the-badge)](#arquitetura)
[![Privacidade](https://img.shields.io/badge/Privacidade-Offline_First-694db5?style=for-the-badge)](#aprendizado-privacidade-e-lgpd)

[Baixar APK (Releases)](https://github.com/Lucaasrm6/DermaBridge/releases) · [Recursos](#-recursos-principais) · [Arquitetura](#-arquitetura) · [Como executar](#-como-executar) · [Privacidade](#-aprendizado-privacidade-e-lgpd)

</div>

---

> **Aviso importante:** O DermaBridge é um protótipo de acompanhamento fotográfico e rotina cosmética. **Não é um dispositivo médico validado**, não realiza diagnóstico, não detecta câncer de pele e não substitui avaliação dermatológica presencial. Se notar uma pinta nova, em crescimento, ferida ou sangramento, procure um dermatologista.

---

## ✨ Recursos principais

| Módulo | O que faz | Onde funciona |
| :--- | :--- | :--- |
| **🖥️ Interface Multi-dispositivo** | Shell adaptativo real: **bottom dock** no celular (`< 768px`), **navigation rail** no tablet (`768px–1099px`) e **sidebar completa** no PC (`≥ 1100px`), com **tema claro/escuro** e **modo acessível** (texto ampliado + leitura por voz). | Celular · Tablet · PC |
| **🎥 Leitor por Vídeo ao Vivo** | BlazeFace em `requestAnimationFrame` com canvas reutilizável, **HUD translúcido** de luz e posição, **guia reativa** verde ao alinhar, **captura automática opcional (`Auto`)**, suporte a **múltiplas webcams**, atalho `Espaço`/`Enter` e **arrastar e soltar** fotos no PC. | Celular · Tablet · PC |
| **🧴 Rotina Diária e Sequência** | Checklist de manhã e noite, calendário semanal navegável com histórico por data, contador de **dias seguidos (streak)**, **dias registrados**, anel de progresso e avisos tipo toast. | Offline |
| **🧠 Análise Facial Local (AAINA)** | Enquadramento facial com BlazeFace e comparação local em 37 atributos via SVM RBF (cache em memória de `/aaina.bin`), com **cards regionais** de brilho, textura e cor e **badges de variação** entre fotos. | 100% no aparelho |
| **🧊 Mapa Facial 3D (Experimental)** | Captura guiada em 3 ângulos com **verificação de pose (`yaw`/inclinação) ao vivo**, reconstrução de **malha interativa de 468 vértices** (arraste por toque/mouse + botões `-35°`, `0°`, `+35°`) e cards visuais por região facial. | 100% no aparelho |
| **📍 Mapa Corporal de Pintas** | Estúdio 2 colunas no PC/tablet com silhueta anatômica Frente/Costas, pinos numerados, **badges de atenção**, sobreposição da foto anterior com **controle de opacidade**, comparador **antes/depois por arraste** e diâmetro medido manualmente. | 100% no aparelho |
| **📊 Galeria & Resumo em PDF** | Grade responsiva (`2` / `3` / `4` colunas), filtros por tipo e período, comparação lado a lado ou sobreposta com cortina arrastável e **impressão nativa / PDF** via `PrintManager` no Android. | Celular · Tablet · PC |
| **💾 Backup Local Offline** | Exporte e importe perfil, calendário de rotina e fotos em um único arquivo `.json` para transferir seus dados entre PC, tablet e Android **sem depender de nuvem**. | 100% offline |

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
  UI["React 19 + TypeScript\n(AppShell adaptativo + Light/Dark)"] --> CAM["Leitor por Vídeo\n(getUserMedia + Drag&Drop + Webcams)"]
  CAM --> MP["MediaPipe Tasks Vision\n(BlazeFace + FaceLandmarker WASM)"]
  CAM --> AAINA["Classificador Local AAINA\n(SVM RBF + cache /aaina.bin)"]
  UI --> IDB["IndexedDB v2\n(1 registro/foto em Blob)"]
  UI --> LS["localStorage\n(Perfil, Rotina e Tema)"]
  UI --> BKP["Backup Local Offline\n(Exportar / Importar .json)"]
  UI -. "Opt-in separado" .-> SUPA["Supabase\n(Auth anônimo + RLS)"]
  UI --> CAP["Capacitor 9 + Gradle\n(Android 8+, Splash, Edge-to-Edge, Print)"]
```

### Estrutura do projeto

```text
src/
├── App.tsx                 # Orquestração de telas, navegação, toast e backup
├── navigation.ts           # Tipos de rota, títulos e evento derma-back
├── native.ts               # Ponte Capacitor (Voltar, StatusBar, Splash, Print)
├── components/
│   ├── AppShell.tsx        # Sidebar (PC), Rail (tablet), Header + Dock (mobile)
│   ├── Camera.tsx          # Leitor ao vivo, multi-webcam, Auto-captura e Drag&Drop
│   ├── ConfirmDialog.tsx   # Modal de confirmação acessível
│   ├── Daily.tsx           # Dashboard inicial, rotina, calendário e Zones
│   ├── FaceMap.tsx         # Fluxo guiado 3D, malha interativa e cards regionais
│   ├── Feedback.tsx        # Aprendizado pessoal local (até 48 exemplos)
│   ├── Community.tsx       # Treino coletivo opcional via Supabase
│   ├── Spots.tsx           # Mapa corporal de pintas, observações e comparação
│   ├── Timeline.tsx        # Galeria responsiva e comparador antes/depois
│   ├── Toast.tsx           # Notificações discretas com auto-fechamento
│   ├── Smile.tsx           # Logotipo e mascote animado
│   └── Welcome.tsx         # Onboarding split-screen responsivo
├── lib/                    # Lógica pura (modelo, 3D, calendário, rotina, config)
├── storage/                # IndexedDB v2 (Blobs), preferências e backup .json
└── styles/                 # Design system unificado (tokens, layout, components, camera)
```

---

## 🚀 Como executar

### No computador (Web / PC / Tablet)

Pré-requisitos: **Node 22+** (recomendado **Node 24**) e **pnpm 12**.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm lint
pnpm dev
```

Para build de produção e pré-visualização:

```sh
pnpm build
pnpm preview
```

Abra `http://localhost:3020`. Para usar outro projeto Supabase, copie `.env.example` para `.env`.

### No Android (APK com Capacitor + Gradle)

Pré-requisitos: **JDK 21** e **Android SDK (API 35/37)**.

```sh
pnpm android:sync
cd android && ./gradlew assembleDebug
```

- **Debug APK:** `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release APK (R8 + `shrinkResources`, sem assinatura):** `cd android && ./gradlew assembleRelease`
- O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) valida `lint`, `test`, `build` e publica o APK automaticamente em **Releases** quando uma tag `v*` é enviada.

---

## 🧪 Novidades da versão 0.7.0

- **Design system reconstruído do zero** em 4 folhas limpas (`tokens.css`, `layout.css`, `components.css`, `camera.css`), eliminando conflitos dos estilos antigos focados apenas em celular.
- **Experiência real de PC e tablet**: Sidebar/Rail lateral, Dashboard em 2 colunas, Estúdio de Câmera lado a lado, Estúdio de Pintas em 2 colunas, Galeria em `2 / 3 / 4` colunas e Resultados analíticos lado a lado.
- **Backup local offline (`.json`)**: exporte e importe todo o histórico com validação de schema.
- **Leitor de vídeo aprimorado para desktop**: suporte a seleção/ciclo entre múltiplas webcams, fallback automático para `video: true`, captura por `Espaço`/`Enter` e upload por arrastar e soltar.
- **Estatísticas de consistência**: cálculo automático de dias seguidos (`streakCount`) e dias ativos (`activeDaysCount`) com testes unitários.
- **Malha 3D e comparadores interativos**: botões rápidos de ângulo (`-35°`, `0°`, `+35°`) na malha 3D e arraste direto sobre a cortina de comparação antes/depois.
- **Cards visuais no Mapa Facial 3D**: substituição da tabela crua por cards com barra de textura e badge de pontos de contraste.

---

## 🔒 Aprendizado, privacidade e LGPD

- **Armazenamento local por padrão**: fotos novas são gravadas individualmente como `Blob` no IndexedDB (`derma-journal` v2), com migração automática das versões anteriores (`v1` e `derma-photos-2`). Perfil, rotina e tema ficam no `localStorage`. Não há senha nem proteção contra outra pessoa com acesso ao mesmo perfil do aparelho.
- **Aprendizado pessoal opcional (`src/lib/learn.ts`)**: usa até 48 marcações distintas mais recentes e 37 atributos normalizados com regressão logística multinomial sobre bases radiais — **nenhum dado sai do aparelho**.
- **Treino coletivo opcional (`src/components/Community.tsx`)**: disponível apenas para maiores de 18 anos com confirmação separada. Cria sessão Supabase Auth anônima e envia somente **6 indicadores arredondados (0–10)**, rótulo percebido, versão dos termos e aceite. **Nunca envia fotos, mapa corporal, malha 3D, medidas, nome ou e-mail.**
  - Centróides só são expostos quando pelo menos **10 contas** participam da classe.
  - RLS em [`supabase/migrations/`](supabase/migrations/) restringe leitura/exclusão ao próprio dono.
  - Testes de RLS em memória: `pnpm --dir supabase/tests-local install --frozen-lockfile && node supabase/tests-local/test.mjs && node supabase/tests-local/unified.mjs`.
- **Limitações conhecidas**: sem proteção suficiente contra contas múltiplas, inferência por diferenças ou envenenamento em ambiente aberto; restrito a teste controlado até revisão de consentimento, retenção, CAPTCHA e governança LGPD.

---

## 🧬 Experimento clínico isolado (PAD-UFES-20)

- Base: [PAD-UFES-20, Pacheco et al., 2020, Mendeley Data V1](https://doi.org/10.17632/zr7vgbcyr2.1) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Transformações em `pad_research.py` e métricas em `pad_experiment.json` (fora da pasta pública).
- Regressão logística sobre 6 sintomas relatados em lesões biopsiadas (BCC, SCC e MEL vs. demais categorias), com separação por paciente (812 treino, 235 teste, AUC 0,759).
- **Nenhum dado individual é distribuído e nenhum peso desse experimento é servido ao aplicativo.** Não deve ser usado para triagem clínica.

---

<div align="center">

<sub>Conversão do modelo AAINA documentada em <code>extract.py</code> · Licença MIT em <code>public/AAINA-LICENSE.txt</code> · MediaPipe Tasks Vision (Apache 2.0)</sub>

</div>
