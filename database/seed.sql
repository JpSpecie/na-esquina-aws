-- NaEsquina - Dados fictícios para demonstração
-- Uso: psql -U postgres -d naesquina -f database/seed.sql
-- Coordenadas fictícias na região central do Rio de Janeiro.

INSERT INTO categorias (nome, icone) VALUES
 ('Lanches',      '🍔'),
 ('Churrasquinho','🍢'),
 ('Doces',        '🍬'),
 ('Salgados',     '🥟'),
 ('Bebidas',      '🥤'),
 ('Pratos Típicos','🍛');

INSERT INTO vendedores (nome, descricao, endereco, categoria_id, latitude, longitude, horario, telefone) VALUES
 ('Hot Dog do Zé',        'Cachorro-quente completo com molho especial da casa.',        'Av. Rio Branco, 100 - Centro',        1, -22.903500, -43.175400, 'Seg-Sex 11h-20h', '(21) 99999-0001'),
 ('Espetinho da Dona Lúcia','Espetinhos de carne, frango e queijo coalho na brasa.',     'Praça Mauá, s/n - Centro',            2, -22.896800, -43.178000, 'Ter-Dom 17h-23h', '(21) 99999-0002'),
 ('Tapioca da Maria',     'Tapiocas doces e salgadas feitas na hora.',                   'Largo da Carioca, 20 - Centro',       4, -22.907900, -43.178500, 'Seg-Sáb 7h-15h',  '(21) 99999-0003'),
 ('Doces da Vovó Ana',    'Brigadeiros, beijinhos e bolos caseiros.',                    'Rua da Quitanda, 55 - Centro',        3, -22.902000, -43.176500, 'Seg-Sex 9h-18h',  '(21) 99999-0004'),
 ('Caldo de Cana do Seu João','Caldo de cana gelado com limão ou abacaxi.',              'Rua Uruguaiana, 200 - Centro',        5, -22.904500, -43.178800, 'Seg-Sáb 9h-19h',  '(21) 99999-0005'),
 ('Pastel do Chico',      'Pastéis grandes e crocantes com recheios variados.',          'Rua do Ouvidor, 80 - Centro',         4, -22.900800, -43.175000, 'Seg-Sex 10h-19h', '(21) 99999-0006'),
 ('Marmita da Tia Neide', 'Prato feito caseiro: arroz, feijão, bife e salada.',          'Av. Presidente Vargas, 300 - Centro', 6, -22.906000, -43.185000, 'Seg-Sex 11h-15h', '(21) 99999-0007'),
 ('X-Esquina Burger',     'Hambúrgueres artesanais direto do food truck.',               'Praça XV, s/n - Centro',              1, -22.897500, -43.174000, 'Qua-Dom 18h-00h', '(21) 99999-0008');

INSERT INTO produtos (vendedor_id, nome, descricao, preco, disponivel) VALUES
 (1, 'Hot Dog Simples',     'Salsicha, molho e batata palha',          8.00, TRUE),
 (1, 'Hot Dog Completo',    'Duas salsichas, purê, vinagrete e milho', 12.00, TRUE),
 (1, 'Refrigerante Lata',   '350 ml',                                   5.00, TRUE),
 (2, 'Espetinho de Carne',  'Acompanha farofa e vinagrete',             9.00, TRUE),
 (2, 'Espetinho de Frango', 'Acompanha farofa e vinagrete',             8.00, TRUE),
 (2, 'Queijo Coalho',       'Na brasa com orégano',                     7.00, TRUE),
 (3, 'Tapioca de Queijo',   'Queijo coalho',                           10.00, TRUE),
 (3, 'Tapioca de Coco',     'Coco ralado e leite condensado',          11.00, TRUE),
 (4, 'Brigadeiro',          'Unidade',                                  3.00, TRUE),
 (4, 'Fatia de Bolo',       'Cenoura com cobertura de chocolate',       8.00, TRUE),
 (5, 'Caldo de Cana 300ml', 'Gelado',                                   6.00, TRUE),
 (5, 'Caldo de Cana 500ml', 'Gelado',                                   9.00, TRUE),
 (6, 'Pastel de Carne',     'Grande',                                   9.00, TRUE),
 (6, 'Pastel de Queijo',    'Grande',                                   9.00, TRUE),
 (6, 'Pastel de Camarão',   'Grande',                                  14.00, FALSE),
 (7, 'Prato Feito',         'Arroz, feijão, bife acebolado e salada',  18.00, TRUE),
 (7, 'Feijoada (sábado)',   'Acompanha arroz, couve e laranja',        25.00, TRUE),
 (8, 'X-Burger',            'Pão brioche, blend 160g, queijo e molho', 22.00, TRUE),
 (8, 'X-Bacon',             'Blend 160g, bacon crocante e cheddar',    26.00, TRUE),
 (8, 'Batata Frita',        'Porção individual',                       12.00, TRUE);

INSERT INTO avaliacoes (vendedor_id, autor, nota, comentario) VALUES
 (1, 'Carlos',  5, 'Melhor cachorro-quente do centro!'),
 (1, 'Fernanda',4, 'Muito bom, mas a fila é grande no almoço.'),
 (2, 'Rafael',  5, 'Espetinho no ponto certo.'),
 (2, 'Juliana', 4, 'Gostei bastante, preço justo.'),
 (3, 'Paulo',   5, 'Tapioca fresquinha e recheio generoso.'),
 (4, 'Mariana', 5, 'O brigadeiro é perfeito.'),
 (4, 'Lucas',   4, 'Bolo muito gostoso.'),
 (5, 'Ana',     5, 'Caldo de cana geladinho, ótimo no calor.'),
 (6, 'Pedro',   4, 'Pastel crocante e bem recheado.'),
 (6, 'Camila',  3, 'Bom, mas demorou um pouco.'),
 (7, 'Roberto', 5, 'Comida de casa, tempero excelente.'),
 (8, 'Bruna',   5, 'Hambúrguer incrível, vale a pena.'),
 (8, 'Diego',   4, 'Ótimo sabor, atendimento rápido.');
