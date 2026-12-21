# DermaBridge 0.6 • Android e navegador

Protótipo de acompanhamento fotográfico, rotina cosmética e mapa corporal/facial local. Não é um dispositivo médico validado. Não detecta câncer nem descarta doenças.

## Testar no computador

Use Node 22+ e pnpm.

~~~sh
pnpm install --frozen-lockfile
pnpm vision:copy
pnpm test
pnpm lint
pnpm build
pnpm preview
~~~

Abra http://localhost:3020.

Para configurar variáveis do Supabase em outro ambiente, copie `.env.example` para `.env`.

## Compilar o APK (Android 8+)

O projeto Android usa **Capacitor + Gradle** em [android/](file:///C:/Users/Gustavo/.gemini/antigravity/scratch/DermaBridge/android).

Pré-requisitos: JDK 21 e Android SDK (API 35/36).

~~~sh
pnpm android:sync
cd android && ./gradlew assembleDebug
~~~

O APK gerado fica em `android/app/build/outputs/apk/debug/app-debug.apk`. Para release (`assembleRelease`), configure uma keystore fora do repositório.

O GitHub Actions (`.github/workflows/ci.yml`) também valida lint, testes, build web e gera o APK de debug automaticamente.

## O que mudou na reformulação 0.6

- **Vite + React 19 + TypeScript estrito**: substituiu o Next.js estático, reduzindo complexidade e tempo de build, com ESLint e checagem de tipos.
- **Armazenamento v2 em IndexedDB (`src/storage/journal.ts`)**: cada foto é gravada individualmente como `Blob` (sem reescrever o histórico inteiro em base64 a cada ação), com migração automática dos registros anteriores (`derma-journal` v1 e `derma-photos-2`).
- **APK com Capacitor + Gradle**:
  - Botão **Voltar** do Android integrado às telas, ao fluxo do mapa facial 3D e à câmera.
  - Câmera do sistema (`capture`) funcional como fallback nativo, além da câmera ao vivo (`getUserMedia`) e galeria.
  - Ícone adaptativo vetorial, splash screen nativa (`androidx.core:core-splashscreen`), edge-to-edge e impressão nativa via `PrintManager`.
  - Redução de assets: removidos o runtime WASM duplicado (`vision_wasm_module_internal.*`, ~15 MB), o `NOTICE` de 1,4 MB dos assets e a imagem não utilizada `skin.png` (2,1 MB); `scripts/copy-vision-assets.mjs` copia apenas `vision_wasm_internal.{js,wasm}` da versão instalada.

## Fluxo

- Crie um perfil local ou entre como visitante. Escolha foco, tipo de pele, sensibilidade e duração da rotina.
- Marque os cuidados de manhã e noite no calendário semanal (`src/lib/calendar.ts`).
- Em **Foto**, registre uma foto frontal (BlazeFace + AAINA local) ou abra o **Mapa facial 3D** (3 vistas guiadas).
- Em **Pintas**, marque frente ou costas, posicione o ponto, tire a foto e acompanhe medidas manuais e comparações antes/depois.
- Em **Evolução**, filtre, compare duas fotos lado a lado ou sobrepostas e gere o resumo para impressão/PDF.

## Aprendizado, privacidade e pesquisa clínica

- O modelo pessoal opcional (`src/lib/learn.ts`) usa as últimas 48 marcações distintas e 37 atributos normalizados com regressão logística e bases radiais, apenas no aparelho.
- O treino coletivo opcional (`src/components/Community.tsx`) cria sessão Supabase Auth anônima após aceite explícito de adulto e envia apenas 6 indicadores arredondados, rótulo percebido e versão dos termos (`supabase/migrations/`).
- O experimento clínico isolado em `pad_research.py` / `pad_experiment.json` não é servido ao aplicativo.
- Conversão do AAINA documentada em `extract.py`; licença em `public/AAINA-LICENSE.txt`.
- Testes de RLS em memória: `pnpm --dir supabase/tests-local install --frozen-lockfile && node supabase/tests-local/test.mjs && node supabase/tests-local/unified.mjs`.
