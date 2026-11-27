#!/bin/bash
# Teste de integração: login, cadastro, painel do vendedor e carrinho/pedidos.
# Uso: ./test_login_carrinho.sh http://localhost:3000
B=${1:-http://localhost:3000}
ok=0; fail=0
chk(){ if [ "$2" == "$3" ]; then echo "OK   $1 ($2)"; ok=$((ok+1)); else echo "FALHOU $1: esperado $3, veio $2"; fail=$((fail+1)); fi; }
J='Content-Type: application/json'
R=/tmp/resp_lc.json
call(){ curl -s -o $R -w '%{http_code}' "$@"; }
jq_(){ python3 -c "import sys,json;d=json.load(open('$R'));print($1)"; }
S=$RANDOM$RANDOM

echo "--- Acesso sem login ---"
chk "GET vendedores sem token"          $(call $B/api/vendedores) 401
chk "Categorias são públicas (cadastro)" $(call $B/api/categorias) 200
chk "GET pedidos sem token"             $(call $B/api/pedidos) 401
chk "Painel do vendedor sem token"      $(call $B/api/meu-negocio) 401
chk "Token inválido"                    $(call $B/api/vendedores -H "Authorization: Bearer abc.def.ghi") 401
chk "/health continua aberto"           $(call $B/health) 200

echo "--- Cadastro ---"
chk "Cadastro sem dados"                $(call -X POST $B/api/auth/registro -H "$J" -d '{}') 400
chk "E-mail inválido"                   $(call -X POST $B/api/auth/registro -H "$J" -d '{"nome":"Ana","email":"ana","senha":"senha12345"}') 400
chk "Senha curta"                       $(call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Ana\",\"email\":\"a$S@t.com\",\"senha\":\"123\"}") 400
chk "Vendedor sem dados do negócio"     $(call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Zé\",\"email\":\"v$S@t.com\",\"senha\":\"senha12345\",\"papel\":\"vendedor\"}") 400
chk "Cadastro de cliente"               $(call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Cliente $S\",\"email\":\"c$S@t.com\",\"senha\":\"senha12345\"}") 201
TC=$(jq_ "d['token']")
chk "Papel padrão é cliente"            "$(jq_ "d['usuario']['papel']")" cliente
chk "Resposta não vaza a senha"         "$(grep -c senha_hash $R)" 0
chk "E-mail repetido"                   $(call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Outro\",\"email\":\"C$S@T.com\",\"senha\":\"senha12345\"}") 409
chk "Cadastro de vendedor"              $(call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Vendedor $S\",\"email\":\"v$S@t.com\",\"senha\":\"senha12345\",\"papel\":\"vendedor\",\"negocio\":{\"nome\":\"Barraca $S\",\"categoria_id\":1}}") 201
TV=$(jq_ "d['token']")
chk "Vendedor ligado a um negócio"      "$(jq_ "d['usuario']['vendedor_id'] is not None")" True
chk "Cadastro vendedor categoria falsa" $(call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Vendedor\",\"email\":\"w$S@t.com\",\"senha\":\"senha12345\",\"papel\":\"vendedor\",\"negocio\":{\"nome\":\"Barraca\",\"categoria_id\":9999}}") 400
chk "Falha no cadastro não cria conta"  $(call -X POST $B/api/auth/login -H "$J" -d "{\"email\":\"w$S@t.com\",\"senha\":\"senha12345\"}") 401

echo "--- Login ---"
chk "Login correto"                     $(call -X POST $B/api/auth/login -H "$J" -d "{\"email\":\"c$S@t.com\",\"senha\":\"senha12345\"}") 200
chk "Senha errada"                      $(call -X POST $B/api/auth/login -H "$J" -d "{\"email\":\"c$S@t.com\",\"senha\":\"errada12345\"}") 401
chk "E-mail inexistente"                $(call -X POST $B/api/auth/login -H "$J" -d '{"email":"naoexiste@t.com","senha":"senha12345"}') 401
chk "Login sem corpo"                   $(call -X POST $B/api/auth/login -H "$J" -d '{}') 400
chk "GET /auth/eu"                      $(call $B/api/auth/eu -H "Authorization: Bearer $TC") 200
chk "Com token a lista abre"            $(call $B/api/vendedores -H "Authorization: Bearer $TC") 200

echo "--- Painel do vendedor ---"
chk "Cliente não acessa o painel"       $(call $B/api/meu-negocio -H "Authorization: Bearer $TC") 403
chk "Vendedor acessa o painel"          $(call $B/api/meu-negocio -H "Authorization: Bearer $TV") 200
VID=$(jq_ "d['id']")
chk "Vendedor cria item"                $(call -X POST $B/api/meu-negocio/produtos -H "$J" -H "Authorization: Bearer $TV" -d '{"nome":"Coxinha","descricao":"Frango","preco":7.5}') 201
P1=$(jq_ "d['id']")
chk "Item pertence ao negócio dele"     "$(jq_ "d['vendedor_id']") " "$VID "
chk "Vendedor cria 2º item"             $(call -X POST $B/api/meu-negocio/produtos -H "$J" -H "Authorization: Bearer $TV" -d '{"nome":"Suco","preco":6}') 201
P2=$(jq_ "d['id']")
chk "Item com preço negativo"           $(call -X POST $B/api/meu-negocio/produtos -H "$J" -H "Authorization: Bearer $TV" -d '{"nome":"Ruim","preco":-1}') 400
chk "Cliente não cria item"             $(call -X POST $B/api/meu-negocio/produtos -H "$J" -H "Authorization: Bearer $TC" -d '{"nome":"X","preco":1}') 403
chk "Vendedor edita item"               $(call -X PUT $B/api/meu-negocio/produtos/$P1 -H "$J" -H "Authorization: Bearer $TV" -d '{"nome":"Coxinha","preco":8,"disponivel":true}') 200
# Outro vendedor tenta mexer no item do primeiro
call -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Outro V\",\"email\":\"o$S@t.com\",\"senha\":\"senha12345\",\"papel\":\"vendedor\",\"negocio\":{\"nome\":\"Outra $S\",\"categoria_id\":2}}" >/dev/null
TO=$(jq_ "d['token']")
chk "Outro vendedor não edita item"     $(call -X PUT $B/api/meu-negocio/produtos/$P1 -H "$J" -H "Authorization: Bearer $TO" -d '{"nome":"Hack","preco":1}') 404
chk "Outro vendedor não exclui item"    $(call -X DELETE $B/api/meu-negocio/produtos/$P1 -H "Authorization: Bearer $TO") 404
chk "Produto de seed intocável"         $(call -X DELETE $B/api/meu-negocio/produtos/1 -H "Authorization: Bearer $TV") 404
chk "Rota antiga de produto exige admin" $(call -X DELETE $B/api/produtos/$P1 -H "Authorization: Bearer $TV") 401
chk "Vendedor edita o negócio"          $(call -X PUT $B/api/meu-negocio -H "$J" -H "Authorization: Bearer $TV" -d "{\"nome\":\"Barraca $S Nova\",\"categoria_id\":1,\"latitude\":-22.9,\"longitude\":-43.17}") 200

echo "--- Carrinho / pedidos ---"
chk "Pedido vazio"                      $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TC" -d '{"itens":[]}') 400
chk "Quantidade 0"                      $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TC" -d "{\"itens\":[{\"produto_id\":$P1,\"quantidade\":0}]}") 400
chk "Produto inexistente"               $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TC" -d '{"itens":[{"produto_id":999999,"quantidade":1}]}') 400
chk "Vendedor não compra do próprio"    $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TV" -d "{\"itens\":[{\"produto_id\":$P1,\"quantidade\":1}]}") 400
chk "Pedido sem login"                  $(call -X POST $B/api/pedidos -H "$J" -d "{\"itens\":[{\"produto_id\":$P1,\"quantidade\":1}]}") 401
# Compra de 2 vendedores: o preço enviado pelo navegador deve ser IGNORADO
chk "Pedido com 2 vendedores"           $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TC" -d "{\"itens\":[{\"produto_id\":$P1,\"quantidade\":2,\"preco\":0.01},{\"produto_id\":$P2,\"quantidade\":1},{\"produto_id\":1,\"quantidade\":3}],\"observacao\":\"Sem cebola\"}") 201
chk "Gerou um pedido por vendedor"      "$(jq_ "len(d)")" 2
chk "Totais calculados no servidor"     "$(jq_ "sorted([p['total'] for p in d])")" "[22, 24]"
PED=$(jq_ "[p['id'] for p in d if p['vendedor_id']==$VID][0]")
chk "Vendedor vê o pedido recebido"     $(call $B/api/meu-negocio/pedidos -H "Authorization: Bearer $TV") 200
chk "Pedido aparece com o cliente"      "$(jq_ "[p['cliente'] for p in d if p['id']==$PED][0]")" "Cliente $S"
chk "Cliente lista suas compras"        $(call $B/api/pedidos -H "Authorization: Bearer $TC") 200
chk "Cliente vê só as próprias compras" "$(jq_ "len(d)")" 2
chk "Outro usuário não vê meus pedidos" $(call $B/api/pedidos -H "Authorization: Bearer $TO") 200
chk "  ...lista vazia"                  "$(jq_ "len(d)")" 0
chk "Outro vendedor não muda status"    $(call -X PATCH $B/api/meu-negocio/pedidos/$PED -H "$J" -H "Authorization: Bearer $TO" -d '{"status":"pronto"}') 404
chk "Status inválido"                   $(call -X PATCH $B/api/meu-negocio/pedidos/$PED -H "$J" -H "Authorization: Bearer $TV" -d '{"status":"qualquer"}') 400
chk "Vendedor muda status"              $(call -X PATCH $B/api/meu-negocio/pedidos/$PED -H "$J" -H "Authorization: Bearer $TV" -d '{"status":"preparando"}') 200
chk "Cliente não cancela após preparo"  $(call -X PATCH $B/api/pedidos/$PED/cancelar -H "Authorization: Bearer $TC") 409
chk "Excluir item não apaga histórico"  $(call -X DELETE $B/api/meu-negocio/produtos/$P1 -H "Authorization: Bearer $TV") 204
call $B/api/pedidos -H "Authorization: Bearer $TC" >/dev/null
chk "Histórico guarda o nome do item"   "$(jq_ "[i['nome'] for p in d if p['id']==$PED for i in p['itens']][0]")" Coxinha
chk "Produto excluído some do cardápio" $(call $B/api/vendedores/$VID -H "Authorization: Bearer $TC") 200
chk "  ...só sobra o outro item"        "$(jq_ "[p['nome'] for p in d['produtos']]")" "['Suco']"
chk "Produto indisponível não vende"    $(call -X PUT $B/api/meu-negocio/produtos/$P2 -H "$J" -H "Authorization: Bearer $TV" -d '{"nome":"Suco","preco":6,"disponivel":false}') 200
chk "Pedido de item indisponível"       $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TC" -d "{\"itens\":[{\"produto_id\":$P2,\"quantidade\":1}]}") 400
chk "Cancelar pedido novo"              $(call -X POST $B/api/pedidos -H "$J" -H "Authorization: Bearer $TC" -d '{"itens":[{"produto_id":2,"quantidade":1}]}') 201
NOVO=$(jq_ "d[0]['id']")
chk "Cliente cancela pedido recebido"   $(call -X PATCH $B/api/pedidos/$NOVO/cancelar -H "Authorization: Bearer $TC") 200
chk "  ...status cancelado"             "$(jq_ "d['status']")" cancelado

echo "--- Avaliação com login ---"
chk "Avaliar usa o nome da conta"       $(call -X POST $B/api/vendedores/$VID/avaliacoes -H "$J" -H "Authorization: Bearer $TC" -d '{"autor":"Falso","nota":5}') 201
chk "  ...autor = nome da conta"        "$(jq_ "d['autor']")" "Cliente $S"

echo; echo "Resultado: $ok ok, $fail falhas"; [ $fail -eq 0 ]
