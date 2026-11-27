import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mensagemDeErro } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  protected readonly email = signal('');
  protected readonly senha = signal('');
  protected readonly erro = signal('');
  protected readonly ocupado = signal(false);

  protected async entrar(evento: Event): Promise<void> {
    evento.preventDefault();
    if (!this.email().trim() || !this.senha()) return this.erro.set('Informe e-mail e senha.');
    this.erro.set('');
    this.ocupado.set(true);
    try {
      const r = await firstValueFrom(this.auth.entrar(this.email().trim(), this.senha()));
      // Volta para a página que a pessoa queria (só caminhos internos do site).
      const voltar = this.rota.snapshot.queryParamMap.get('voltar');
      const destino = voltar && voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : r.usuario.papel === 'vendedor' ? '/painel' : '/';
      await this.router.navigateByUrl(destino);
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível entrar. Verifique se a API está rodando.'));
    } finally {
      this.ocupado.set(false);
    }
  }
}
