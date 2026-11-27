# NaEsquina na AWS: passo a passo (Learner Lab, região us-east-1)

Cinco templates do CloudFormation, um por camada. **Crie nesta ordem** e use exatamente estes nomes de pilha
(os templates procuram uns aos outros por esses nomes):

| # | Arquivo | Nome da pilha | Custa? | Parâmetros que você digita |
|---|---------|---------------|--------|----------------------------|
| 1 | `network.yaml` | `naesquina-network` | Não | nenhum |
| 2 | `storage.yaml` | `naesquina-storage` | Não (centavos) | nenhum |
| 3 | *(enviar o pacote ao S3, veja abaixo)* | | | |
| 4 | `database.yaml` | `naesquina-database` | **Sim**, por hora | `MasterPassword` (12+ letras/números) |
| 5 | `application.yaml` | `naesquina-application` | **Sim**, por hora | `DbPassword` (a mesma do passo 4), `AdminKey` (8+ letras/números) |
| 6 | `monitoring.yaml` | `naesquina-monitoring` | Não (camada gratuita) | `AlertEmail` |

Como criar cada pilha: console AWS > CloudFormation > Create stack > With new resources > Upload a template file >
escolha o arquivo > Next > digite o nome da pilha e os parâmetros > Next > Next > Submit. Espere `CREATE_COMPLETE`.

## Passo 3: empacotar e enviar a aplicação

O servidor da aplicação não tem internet (sem NAT Gateway). Por isso você leva tudo pronto, num único arquivo.

**Windows (Prompt de Comando, dentro da pasta NaEsquina):**
```
cd frontend
npm install
npm run build
cd ..
rmdir /s /q backend\public
xcopy /E /I /Y frontend\dist\frontend\browser backend\public
cd backend
npm install --omit=dev
cd ..
tar -czf naesquina.tar.gz backend/src backend/package.json backend/node_modules backend/public database
```
**Linux/Mac/Git Bash:** `bash infrastructure/empacotar.sh`

Depois: console > S3 > bucket `naesquina-<id-da-conta>-us-east-1` > Upload > envie `naesquina.tar.gz`
(o nome precisa ser esse). O pacote **não leva** `.env` nem senhas.

## Como funciona o servidor ao ligar
Cada instância instala o Node.js, baixa o pacote do S3, grava o `.env` (com `DB_SSL=true`), cria as tabelas e os
dados de demonstração **somente se o banco estiver vazio** (as duas instâncias não duplicam nada) e inicia o serviço.
Leva de 3 a 6 minutos. O balanceador só envia tráfego depois que `/health` responde.

## Endereço do site
Pilha `naesquina-application` > aba **Outputs** > `AppUrl`. A área admin é `AppUrl/admin` com a `AdminKey` que você definiu.

## Custo aproximado (us-east-1, **ligado 24 h**; confira no AWS Pricing Calculator)
| Recurso | US$/dia |
|---------|---------|
| 2 × EC2 t3.micro | 0,50 |
| Application Load Balancer + 2 IPs públicos | 0,78 |
| RDS db.t4g.micro Single-AZ + 20 GB | 0,46 |
| **Total** | **≈ 1,75** (≈ 2,15 com Multi-AZ; 4 instâncias somam +0,50) |

Rede, S3, SNS, alarmes e dashboard são gratuitos ou centavos. Os testes de carga com Auto Scaling e o Multi-AZ
só precisam ficar ligados durante o teste.

## Economizar
- **Servidores:** pilha `naesquina-application` > Update > *Use existing template* > `MinSize` 0 e `DesiredCapacity` 0.
  Para religar, volte para 2 e 2. **O balanceador continua cobrando**; para zerar, exclua a pilha de aplicação.
- **Banco:** RDS > Databases > naesquina-db > Actions > Stop temporarily (a AWS religa sozinha após 7 dias).
- **Multi-AZ só nos testes de disponibilidade:** pilha `naesquina-database` > Update > `MultiAZ` = `true` (e volte a `false`).
- **HTTPS:** só com certificado. Cole o ARN do ACM no parâmetro `CertificateArn` da aplicação; vazio = HTTP.

## Apagar tudo (nesta ordem)
`naesquina-monitoring` → `naesquina-application` → `naesquina-database` → esvaziar o bucket S3 (Empty) → `naesquina-storage` → `naesquina-network`.

## Se algo der errado
| Sintoma | Causa provável | O que fazer |
|---------|----------------|-------------|
| Pilha em `ROLLBACK` | Serviço ou permissão bloqueado no Learner Lab | Abra a aba **Events** da pilha, copie a linha em vermelho e me envie |
| Alvos `unhealthy` no balanceador | Pacote não enviado ao S3, nome errado ou senha do banco diferente nas duas pilhas | Confira `naesquina.tar.gz` no bucket e as senhas; EC2 > instância > Actions > Monitor > *Get system log* |
| Site abre, mas sem vendedores/erro 500 | Banco ainda não criado ou senha errada | Aguarde alguns minutos; confira se a `DbPassword` é igual à `MasterPassword` |
| `CreateTrail`/`CreateBudget` falham | Serviço bloqueado no laboratório | Deixe os dois em `false` e registre a limitação |
| Alarme não chega por e-mail | Assinatura do SNS não confirmada | Abra o e-mail "AWS Notification - Subscription Confirmation" e clique em Confirm |

## O que não dá para testar daqui
Os templates passaram na validação do `cfn-lint`, o script das instâncias foi testado localmente (sintaxe, criação do
banco com duas execuções simultâneas e o pacote rodando) e o dashboard tem JSON válido. A criação real na AWS só acontece
na sua conta, então algum ajuste pode aparecer no primeiro `CREATE`. Mande-me o erro que eu corrijo.

## Windows sem o comando `tar`
Se aparecer "'tar' não é reconhecido", faça só o último comando do Passo 3 assim (dentro da pasta NaEsquina):
```
cd infrastructure
npm install tar
cd ..
node infrastructure/empacotar.js
```
O resultado é o mesmo `naesquina.tar.gz`. (Os comandos anteriores, de compilar o site e instalar o backend, continuam iguais.)

## Atualização: login, vendedores e carrinho

O pacote `naesquina.tar.gz` passou a incluir `jsonwebtoken` e `bcryptjs` (rode `npm install --omit=dev` em `backend` antes de empacotar).
O `application.yaml` agora gera sozinho o `JWT_SECRET` (hash de AdminKey + DbPassword), igual em todas as instâncias.
Se a pilha `naesquina-application` já existia, atualize-a (Update stack com o novo `application.yaml`) e depois
faça um *Instance refresh* no Auto Scaling Group para as instâncias baixarem o pacote novo.
O banco novo (vazio) já é criado com as tabelas de usuários e pedidos; num RDS que já tem dados, rode
`database/migracao_login_carrinho.sql` (por uma instância ou pelo seu computador, se o RDS estiver acessível).
