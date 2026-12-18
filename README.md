# DermaBridge 0.3

Protótipo experimental independente para testes de experiência e fotografia. Sem autenticação real, sem serviço de nuvem, sem OpenAI e sem Supabase.

## Teste no navegador

Use Node.js 24 e pnpm 11. Na raiz do projeto, execute `pnpm install --frozen-lockfile`, `pnpm build` e `pnpm start`. Abra http://localhost:3020. Para desenvolvimento use `pnpm dev`. A versão de produção é estática e está em out após o build. Para acesso remoto com câmera use uma origem HTTPS confiável. [Requisitos de câmera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

1. Na primeira visita, o sorriso de sete barras aparece em fundo branco. A opção de reduzir movimento do sistema pula a animação.
2. Informe um apelido e, se desejar, um e-mail fictício ou entre como visitante. O app não pede senha, envia e-mail ou cria uma identidade no servidor.
3. Responda às perguntas sobre foco, pele, sensibilidade e tempo. Em Perfil, edite ou apague os dados. A rotina combina regras de perfil e o padrão da foto quando aplicável.
4. Escolha um foco de rosto e tire uma foto ou selecione uma da galeria. Para um teste sem dados pessoais use public/skin.png, um retrato sintético. Evite maquiagem, filtros e fundos muito claros. Centralize um único rosto e use luz uniforme.
5. Confirme a foto para executar a análise. Em Evolução, abra um registro para comparar com o primeiro da mesma categoria. Repita a iluminação e o enquadramento. Confira se as fotos mostram a mesma pessoa e região. O botão de resumo abre a versão de impressão.
6. O modo de área específica registra apenas a foto e o brilho. Não classifica pintas. Não há histórico simulado inicial.

## Android

DermaBridge-teste.apk é uma compilação de teste assinada com chave de desenvolvimento. Android 8 ou superior com Android System WebView atualizado. Permita a câmera apenas se desejar capturar imagens. O seletor do Android usa arquivos de imagem, inclusive no botão de contingência do sistema. O APK embute o site, os modelos e o runtime e não solicita permissão INTERNET. A voz depende de suporte do WebView e das vozes instaladas. Os dados do navegador e do APK ficam separados.

Para recompilar no Windows, após o build do Next, forneça os caminhos absolutos de Android Build Tools 35, plataforma android-35, JDK 17, diretório temporário e arquivo de destino.

```powershell
./android/build.ps1 -Tools C:\Android\build-tools\35.0.0 -Platform C:\Android\platforms\android-35 -Jdk C:\jdk17 -Temp C:\temp\derma -Destination C:\temp\derma.apk
```

O script gera uma chave local de teste em Temp. Não distribua a chave nem use este certificado em produção. Se trocar de certificado será necessário desinstalar a cópia anterior, o que apaga seus dados.

## Modelo e limites

[AAINA Skin Type Classifier](https://github.com/AAINA-The-Skincare-App/AAINA-Skin-Type-Classifier), MIT, licença em public/AAINA-LICENSE.txt. O arquivo public/aaina.bin contém os parâmetros numéricos da SVM RBF, ~146 KB. O detector [BlazeFace short range](https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector) recorta o rosto. Em app/model.ts o navegador redimensiona o recorte para 64 × 64, extrai 37 características de cor e textura e usa votação entre pares das três classes. O redimensionamento do navegador pode divergir do Pillow original. A rotina é uma sugestão por regras, não uma saída do classificador.

Para reproduzir a conversão baixe aaina_skin_model.pkl do repositório original e rode `python extract.py caminho/do/arquivo.pkl`. O conversor verifica o hash e lê os buffers com pickletools sem executar o pickle. `node verify.mjs` verifica características e votação sobre os vetores de suporte. É um teste de implementação, sem estimativa de acurácia independente.

O treino descrito pelo autor usa apenas 689 amostras e três classes. Mesmo uma pele equilibrada pode receber uma delas. O classificador não confirma acne, nem mede oleosidade, hidratação ou gravidade. Luz, cor da pele, maquiagem e contexto podem enviesar o resultado. Não há validação clínica neste projeto. Uma foto não exclui doença. [Informações do INCA](https://www.gov.br/inca/pt-br/assuntos/cancer/tipos/pele-melanoma/versao-para-profissionais-de-saude/).

## Privacidade

Dados e JPEG comprimidos são guardados no localStorage da origem sem criptografia própria. A cota é limitada. Se o armazenamento falhar, novos registros podem existir só na sessão. O perfil é único por origem, sem proteção por senha. Use fotos próprias ou autorizadas e apague os dados depois de demonstrar. Antes de uso público, revisar licença dos dados de treino, vieses, segurança, consentimento, retenção, LGPD e enquadramento regulatório. Uma futura integração Supabase exigirá autenticação, políticas de acesso por usuário e armazenamento privado. Não há sincronização neste protótipo.

Catálogo de referência com [CeraVe](https://www.cerave.com.br/todos-os-produtos/gel-de-limpeza), [Vichy](https://www.vichy.com.br/todos-os-produtos/skincare/face-serums/ressecamento/mineral-89-booster) e [La Roche-Posay](https://www.laroche-posay.com.br/anthelios/airlicium-cores-fps80).


## Aprendizado pessoal (0.3)

Na tela Resultado de uma nova foto facial, escolha como percebe a pele, marque a autorização e toque em **Treinar com esta foto**. As quatro opções descrevem percepções. O app não usa as previsões do AAINA como respostas automáticas. É possível trocar a resposta, retirar um registro do treino ou limpar todo o treinamento em Perfil sem apagar as fotos.

Cada registro facial novo contém 37 números normalizados de cor e textura, derivados da mesma imagem da análise. Esses números são dados pessoais e permanecem junto à foto no armazenamento local. Só registros com resposta explícita entram no ajuste. Fotos de áreas específicas e registros antigos sem vetor ficam fora. A base é de um único perfil por origem. Não compartilhe o perfil entre participantes. Não há envio ao GitHub nem aprendizado coletivo entre aparelhos.

O classificador auxiliar usa regressão logística multiclasse regularizada com funções radiais. É reajustado do zero em memória ao abrir ou atualizar o resultado, a partir de até 48 vetores distintos autorizados. A marcação mais recente por ordem de captura prevalece entre duplicatas. A comparação exclui a própria foto e vetores idênticos. O modelo se abstém para distâncias altas ou margens pequenas. Os limiares são experimentais. O resultado descreve semelhança com as próprias respostas e não altera as sugestões de produtos, o registro clínico ou os pesos públicos do AAINA.

### Ensaio reproduzível

Execute **pnpm test** com Node 24. O script training.mjs ajusta o modelo auxiliar sobre 48 vetores de suporte públicos do AAINA e compara com as classes dos outros 419. Obtivemos 51 acertos, 99 erros e 269 abstenções. O conjunto foi pré-selecionado pelo AAINA e não contém a quarta classe. Este ensaio não mede desempenho em usuários reais, tampouco valida diagnóstico. O ajuste experimental não é distribuído como modelo treinado. Cada instalação inicia sem exemplos pessoais.

Os testes também cobrem os casos de amostra inválida, conjunto vazio, rótulo corrigido, duplicata, vetor distante e remoção. Não inclua fotos, backups de perfil, segredos, bases de treino ou certificados no Git.

## Android para testes

[Baixar o APK v0.3.0 na página de versões](https://github.com/Lucaasrm6/DermaBridge/releases/tag/v0.3.0). É necessário acesso ao repositório privado. O APK foi gerado do commit 8f619fe e inclui AAINA, BlazeFace, WebAssembly e o classificador pessoal. A soma SHA-256 está em SHA256SUMS.txt na mesma página.

## Preparação do Supabase

A migração em supabase/migrations define uma tabela opcional para avaliação da experiência de uso. Ela só aceita uma nota de 1 a 5 por versão e recurso de cada conta autenticada e não anônima. O usuário pode ler, corrigir a nota ou excluir apenas suas avaliações. Não há campo livre, foto, vetor de treino, e-mail ou classificação de pele. O vínculo com a conta ainda é dado pessoal. O APK 0.3.0 não faz chamadas ao Supabase. Uma autorização de treino local não autoriza sincronização.

Para testar localmente, na raiz do repositório execute os comandos abaixo. Os testes usam PostgreSQL em memória com papéis e funções de autenticação simulados, sem tocar em projetos remotos.

~~~sh
pnpm --dir supabase/tests-local install --frozen-lockfile
node supabase/tests-local/test.mjs
~~~

Antes de habilitar envio em versões futuras, confirmar consentimento, autenticação, retenção, políticas no servidor e exclusão dos dados da conta. Nunca colocar uma chave administrativa no APK ou no Git.
