# DermaBridge 0.5.0-beta.1 • Android e navegador

Protótipo de acompanhamento fotográfico e rotina cosmética. Não é um dispositivo médico validado. Não detecta câncer nem descarta doenças.

## Testar

[Versões no GitHub](https://github.com/Lucaasrm6/DermaBridge/releases). Android 8+ com WebView atualizado. A prévia 3D usa pacote e chave de teste separados. Pode coexistir com a versão 0.4 mas não lê os dados dessa instalação. Não desinstale a versão anterior para conservar seu histórico. A câmera do navegador requer localhost ou HTTPS. O APK serve os recursos locais por uma origem virtual HTTPS e libera acesso de rede ao Auth e REST do projeto de teste.

No computador use Node 24 e pnpm 11.

~~~sh
pnpm install --frozen-lockfile
pnpm test
node --test calendar.test.mjs faceScan.test.mjs
pnpm build
pnpm start
~~~

Abra http://localhost:3020. Fotos novas ficam no IndexedDB e o perfil e o progresso diário ficam no localStorage. Não há senha ou proteção contra outra pessoa com acesso ao mesmo perfil do aparelho. O histórico 0.3 é lido na ausência de dados novos e migrado na próxima gravação. Apagar os dados do aplicativo pelo Android também apaga o histórico.

## Mapa facial experimental

Em Foto ou Perfil, abra Mapa facial 3D. Após o aceite, registre o rosto de frente e depois virado aproximadamente 25° para cada lado. Use a mesma pessoa, sessão, câmera, distância e luz difusa, sem filtros. O aplicativo verifica o enquadramento e a pose, mas não verifica identidade. Evite misturar imagens espelhadas e não espelhadas.

O [Face Landmarker do MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) roda localmente. O [modelo float16 v1](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) tem SHA-256 `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`. A malha combina 468 vértices alinhados pelo centro do rosto, rotação estimada e distância entre cantos externos dos olhos, com peso duplo para a frontal. É uma aproximação de profundidade relativa, sem escala física.

Em cinco regiões são amostrados contraste local e mínimos escuros isolados em escala normalizada. A região abaixo de cada olho é comparada à bochecha do mesmo lado. O resultado usa a mediana das vistas e omite indicadores instáveis. Limiares experimentais, sem validação de precisão em diferentes peles, dispositivos ou ambientes. Não detecta poros individuais, não identifica a causa de olheiras e não deve orientar tratamento. A rotina mantém as regras cosméticas do perfil e acrescenta cuidados conservadores.

A imagem frontal, a malha e os indicadores ficam no IndexedDB local, sem senha. As laterais são temporárias. Exclua o registro em Evolução. O consentimento coletivo continua separado e não inclui fotos ou malha. A exportação de produção restringe conexões externas ao Supabase do projeto.

Para gerar a prévia isolada no Linux, após `pnpm build`, execute `TOOLS=/caminho/build-tools/35.0.0 PLATFORM=/caminho/platforms/android-35 KEYSTORE=/diretorio-privado/preview.jks android/preview.sh` com JDK 17 ou 21 e Python 3. Guarde a chave fora do repositório. O script cria uma chave de teste com senha pública se o arquivo não existir. Nunca use essa chave em produção.

## Fluxo

- Crie um perfil local ou entre como visitante. Escolha um foco, tipo de pele, sensibilidade e duração da rotina. Escolha o período inicial. O modo automático abre a noite a partir das 18h.
- Toque em um dia da semana para consultar a rotina. Em Rotina, use as setas para voltar a semanas anteriores. Só é possível marcar o dia atual. A primeira marcação fixa a lista de produtos desse dia. O app recupera o único dia disponível na chave antiga `db-tasks`. Os demais dias sem dados aparecem vazios.
- Marque os cuidados de manhã e noite. As sugestões são geradas por regras. Exemplos de catálogo [CeraVe](https://www.cerave.com.br/todos-os-produtos/gel-de-limpeza), [Vichy](https://www.vichy.com.br/todos-os-produtos/skincare/face-serums/ressecamento/mineral-89-booster) e [La Roche-Posay](https://www.laroche-posay.com.br/anthelios/airlicium-cores-fps80).
- Em Foto, escolha o foco só para esse registro. Use a câmera ou abra diretamente a galeria. A data é a do registro no aplicativo. public/skin.png é um retrato sintético. O [BlazeFace](https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector) enquadra o rosto e [AAINA](https://github.com/AAINA-The-Skincare-App/AAINA-Skin-Type-Classifier) compara a aparência com três classes. A ausência de categoria equilibrada, a iluminação e a população de treino limitam a interpretação.
- Brilho é a luminância média. Textura é o gradiente médio multiplicado por 3 e limitado a 100. Cor é a contribuição média do vermelho no RGB. As cinco janelas sobre o recorte facial são aproximadas. Não medem acne, inflamação, oleosidade nem hidratação.
- Em Pintas, marque frente ou costas, posicione e nomeie um ponto, tire uma foto e registre mudanças observadas e diâmetro opcional, medido manualmente. Volte ao ponto e use Repetir foto para comparar. A sobreposição ajuda no alinhamento. Apenas medidas digitadas são subtraídas. O app não estima diâmetro pela foto nem determina progressão. Os avisos usam respostas ou crescimento informado. Consulte o [INCA](https://www.gov.br/inca/pt-br/assuntos/cancer/tipos/pele-melanoma/versao-para-populacao) e procure avaliação se notar sinais novos ou mudanças.
- Em Evolução, filtre por tipo e período. Em Comparar fotos, escolha dois registros faciais ou duas fotos do mesmo ponto. Use a vista lado a lado ou deslize a divisória de sobreposição.
- Em Evolução selecione um registro para imprimir, comparar ou apagar.

## Aprendizado e privacidade

O modelo pessoal opcional usa as últimas 48 marcações distintas e 37 atributos normalizados, com regressão logística e bases radiais. Não envia exemplos. O ensaio em training.mjs usou 48 vetores de suporte para ajuste e obteve 51 acertos, 99 erros e 269 abstenções em outros 419. Não é validação clínica.

No treino coletivo opcional, adultos precisam selecionar sua percepção, confirmar que a foto é própria e autorizar separadamente o uso dos dados. O app cria uma sessão Supabase Auth sem e-mail e envia seis números de 0 a 10, a classe informada, versão dos termos e aceite. Os números são desvios dos canais RGB e média/desvio do gradiente e média da variância local, normalizados pelo AAINA, arredondados e limitados. Dados vinculados ao identificador da sessão são potencialmente sensíveis. Não são enviados foto, mapa corporal, medidas, nome ou e-mail. O provedor pode registrar metadados de rede.

Uma contribuição ativa por conta de instalação. O banco recalcula os centroides por classe após inserção ou exclusão. Só médias com ao menos dez contas são consultáveis. As consultas iniciais de médias ocorrem mesmo sem adesão e não incluem atributos da foto. A comparação só é mostrada quando duas classes ou mais atingem o mínimo. O envio é individual e voluntário. Abrir Perfil e retirar antes de desinstalar ou limpar a sessão. Apagar a foto isoladamente não retira a contribuição. Não há recuperação da conta anônima. Revogar apaga o exemplo do banco e recalcula o modelo. A conta técnica pode continuar no Auth. A retenção do exemplo é até a retirada. O serviço não é anônimo no sentido jurídico e não tem privacidade diferencial. Não há proteção suficiente contra contas múltiplas, inferência por diferenças ou envenenamento. Restrito a teste controlado. Revisar consentimento, retenção, LGPD, CAPTCHA e governança antes de acesso público.

O projeto usa apenas a chave publicável do Supabase no cliente. RLS restringe as contribuições ao próprio dono. Não há relação entre autorrelato cosmético e diagnóstico. Não treine modelos de doença com estes registros.

## Experimento independente em dados médicos

[PAD-UFES-20, Pacheco et al., 2020, Mendeley Data V1](https://doi.org/10.17632/zr7vgbcyr2.1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Metadados originais verificados pelo SHA-256 oficial. Não distribuímos dados individuais. Transformações em pad_research.py. Execute com Python e NumPy, fornecendo metadata.csv como primeiro argumento. Saída em pad_experiment.json, fora da pasta pública.

Regressão logística sobre seis sintomas relatados. Apenas lesões biopsiadas, uma linha por lesão. BCC, SCC e MEL agrupados contra as demais categorias. Separação determinística por paciente. Treino com 812 lesões, teste com 235, 141 verdadeiros positivos, 29 verdadeiros negativos, 54 falsos negativos, 11 falsos positivos. AUC 0,759. Não houve treino de visão clínica com fotos. O conjunto é selecionado por biópsia, tem classes desbalanceadas e não representa o público geral. Não usar em triagem. Nenhum peso do experimento é servido ao app.

## Engenharia

O histórico de rotinas fica em `app/calendar.ts` (armazenamento local por data), as imagens em `app/history.ts` (IndexedDB) e o compartilhamento voluntário em `app/Community.tsx` (Supabase). Uma futura integração com Oracle Cloud deve ficar fora dos componentes de tela e respeitar o consentimento específico para cada uso. Não há sincronização de fotos ou rotinas.

- Conversão do AAINA com extract.py e o pickle original verificado, sem executar o pickle. Licença em public/AAINA-LICENSE.txt.
- Para testar RLS em memória rode pnpm --dir supabase/tests-local install --frozen-lockfile e depois node supabase/tests-local/test.mjs e node supabase/tests-local/unified.mjs na raiz.
- Android no Windows após pnpm build, com JDK 17 e SDK 35. Reutilize seu diretório temporário protegido para manter a chave de teste. Não use essa chave em produção.

~~~powershell
./android/build.ps1 -Tools C:\Android\build-tools\35.0.0 -Platform C:\Android\platforms\android-35 -Jdk C:\jdk17 -Temp C:\temp\derma -Destination C:\temp\derma.apk
~~~

