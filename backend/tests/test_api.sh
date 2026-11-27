#!/bin/bash
# Teste de integração da API (Dia 3). Uso: ./test_api.sh http://localhost:3000 CHAVE
B=${1:-http://localhost:3000}; K=${2:-chave}
ok=0; fail=0
chk(){ if [ "$2" == "$3" ]; then echo "OK   $1 ($2)"; ok=$((ok+1)); else echo "FALHOU $1: esperado $3, veio $2"; fail=$((fail+1)); fi; }
J='Content-Type: application/json'
# Desde o login/cadastro, toda a API (menos /health e /api/auth) exige token: cria uma conta de teste.
EMAIL="teste_$RANDOM$RANDOM@exemplo.com"
TOKEN=$(curl -s -X POST $B/api/auth/registro -H "$J" -d "{\"nome\":\"Teste Auto\",\"email\":\"$EMAIL\",\"senha\":\"senha12345\"}" | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
code(){ curl -s -o /tmp/resp.json -w '%{http_code}' -H "Authorization: Bearer $TOKEN" "$@"; }
chk "GET /health" $(code $B/health) 200
chk "GET categorias" $(code $B/api/categorias) 200
chk "Criar vendedor sem chave" $(code -X POST $B/api/vendedores -H "$J" -d '{}') 401
chk "Criar vendedor chave errada" $(code -X POST $B/api/vendedores -H "$J" -H "x-admin-key: x" -d '{}') 401
chk "Criar vendedor inválido" $(code -X POST $B/api/vendedores -H "$J" -H "x-admin-key: $K" -d '{"nome":"A"}') 400
chk "Latitude fora da faixa" $(code -X POST $B/api/vendedores -H "$J" -H "x-admin-key: $K" -d '{"nome":"Teste","categoria_id":1,"latitude":99,"longitude":-43}') 400
chk "Categoria inexistente" $(code -X POST $B/api/vendedores -H "$J" -H "x-admin-key: $K" -d '{"nome":"Teste","categoria_id":9999,"latitude":-22.9,"longitude":-43.1}') 400
chk "Criar vendedor" $(code -X POST $B/api/vendedores -H "$J" -H "x-admin-key: $K" -d '{"nome":"Tapioca da Lapa","descricao":"Tapiocas","endereco":"Rua Teste","categoria_id":1,"latitude":-22.913,"longitude":-43.18}') 201
ID=$(python3 -c "import json;print(json.load(open('/tmp/resp.json'))['id'])")
chk "Editar vendedor" $(code -X PUT $B/api/vendedores/$ID -H "$J" -H "x-admin-key: $K" -d '{"nome":"Tapioca da Lapa 2","categoria_id":1,"latitude":-22.913,"longitude":-43.18}') 200
chk "Buscar vendedor editado" $(code "$B/api/vendedores?q=Lapa%202") 200
grep -q "Tapioca da Lapa 2" /tmp/resp.json && chk "Nome persistido" a a || chk "Nome persistido" a b
chk "Foto com javascript: rejeitada" $(code -X PUT $B/api/vendedores/$ID -H "$J" -H "x-admin-key: $K" -d '{"nome":"Teste","categoria_id":1,"latitude":1,"longitude":1,"foto_url":"javascript:alert(1)"}') 400
chk "Foto https salva" $(code -X PUT $B/api/vendedores/$ID -H "$J" -H "x-admin-key: $K" -d '{"nome":"Tapioca da Lapa 2","categoria_id":1,"latitude":-22.913,"longitude":-43.18,"foto_url":"https://images.unsplash.com/foto.jpg"}') 200
grep -q '"foto_url":"https://images.unsplash.com/foto.jpg"' /tmp/resp.json && chk "foto_url devolvida" a a || chk "foto_url devolvida" a b
chk "Editar inexistente" $(code -X PUT $B/api/vendedores/999999 -H "$J" -H "x-admin-key: $K" -d '{"nome":"Teste","categoria_id":1,"latitude":1,"longitude":1}') 404
chk "Produto sem chave" $(code -X POST $B/api/vendedores/$ID/produtos -H "$J" -d '{"nome":"X","preco":1}') 401
chk "Produto preço negativo" $(code -X POST $B/api/vendedores/$ID/produtos -H "$J" -H "x-admin-key: $K" -d '{"nome":"Tapioca","preco":-1}') 400
chk "Criar produto" $(code -X POST $B/api/vendedores/$ID/produtos -H "$J" -H "x-admin-key: $K" -d '{"nome":"Tapioca de coco","descricao":"Com leite condensado","preco":12.5}') 201
PID=$(python3 -c "import json;print(json.load(open('/tmp/resp.json'))['id'])")
chk "Editar produto" $(code -X PUT $B/api/produtos/$PID -H "$J" -H "x-admin-key: $K" -d '{"nome":"Tapioca de coco","preco":13,"disponivel":false}') 200
chk "Produto no cardápio" $(code $B/api/vendedores/$ID) 200
python3 - <<PY
import json;d=json.load(open('/tmp/resp.json'));p=d['produtos'][0]
print("OK   cardápio:",p['nome'],p['preco'],p['disponivel']) if p['preco']==13 and p['disponivel']==False else print("FALHOU cardápio",p)
PY
chk "Enviar avaliação" $(code -X POST $B/api/vendedores/$ID/avaliacoes -H "$J" -d '{"autor":"Maria","nota":5,"comentario":"Ótima"}') 201
AID=$(python3 -c "import json;print(json.load(open('/tmp/resp.json'))['id'])")
chk "Avaliação nota 6 rejeitada" $(code -X POST $B/api/vendedores/$ID/avaliacoes -H "$J" -d '{"autor":"Maria","nota":6}') 400
chk "SQL injection na busca" $(code "$B/api/vendedores?q=%27%3B%20DROP%20TABLE%20vendedores%3B--") 200
chk "Excluir avaliação sem chave" $(code -X DELETE $B/api/avaliacoes/$AID) 401
chk "Excluir avaliação" $(code -X DELETE $B/api/avaliacoes/$AID -H "x-admin-key: $K") 204
chk "Excluir produto" $(code -X DELETE $B/api/produtos/$PID -H "x-admin-key: $K") 204
chk "Excluir vendedor" $(code -X DELETE $B/api/vendedores/$ID -H "x-admin-key: $K") 204
chk "Vendedor excluído = 404" $(code $B/api/vendedores/$ID) 404
chk "Verificar chave admin" $(code $B/api/admin/verificar -H "x-admin-key: $K") 200
chk "Rota /api inexistente" $(code $B/api/xyz) 404
echo "Resultado: $ok ok, $fail falhas"; [ $fail -eq 0 ]
