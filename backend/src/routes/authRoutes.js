const express = require('express');
const { registrar, entrar, eu } = require('../controllers/authController');
const { autenticar } = require('../middlewares/auth');
const { limitar } = require('../middlewares/limitador');
const { validarRegistro, validarLogin } = require('../middlewares/validate');

const router = express.Router();

// Login: 20 erros de senha em 15 min bloqueiam aquele IP por um tempo (acertos não contam).
const limiteLogin = limitar({
  janelaMs: 15 * 60_000,
  maximo: Number(process.env.LIMITE_LOGIN_FALHAS) || 20,
  apenasFalhas: true,
  mensagem: 'Muitas tentativas. Aguarde alguns minutos.',
});
const limiteRegistro = limitar({
  janelaMs: 60 * 60_000,
  maximo: Number(process.env.LIMITE_CADASTROS) || 60,
  mensagem: 'Muitos cadastros deste endereço. Tente mais tarde.',
});

router.post('/registro', limiteRegistro, validarRegistro, registrar);
router.post('/login', limiteLogin, validarLogin, entrar);
router.get('/eu', autenticar, eu);

module.exports = router;
