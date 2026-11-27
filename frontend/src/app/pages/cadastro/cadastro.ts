import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Categoria } from '../../models';
import { ApiService, mensagemDeErro } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cadastro',
  imports: [RouterLink],
  templateUrl: './cadastro.html',
})
export class Cadastro {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly papel = signal<'cliente' | 'vendedor'>('cliente');
  protected readonly nome = signal('');
  protected readonly email = signal('');
  protected readonly senha = signal('');
  // Dados do negócio (só para vendedor)
  protected readonly negocio = signal('');
  protected readonly categoriaId = signal<number | null>(null);
  protected readonly endereco = signal('');
  protected readonly telefone = signal('');
  protected readonly horario = signal('');

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly erro = signal('');
  protected readonly ocupado = signal(false);

  constructor() {
    this.api.categorias().subscribe({
      next: (c) => {
        this.categorias.set(c);
        if (c.length) this.categoriaId.set(c[0].id);
      },
      error: () => this.categorias.set([]),
    });
  }

  protected async cadastrar(evento: Event): Promise<void> {
    evento.preventDefault();
    const vendedor = this.papel() === 'vendedor';
    if (this.nome().trim().length < 2) return this.erro.set('Informe seu nome (mínimo de 2 letras).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email().trim())) return this.erro.set('Informe um e-mail válido.');
    if (this.senha().length < 8) return this.erro.set('A senha deve ter pelo menos 8 caracteres.');
    if (vendedor && this.negocio().trim().length < 2) return this.erro.set('Informe o nome do seu negócio.');
    if (vendedor && this.categoriaId() === null) return this.erro.set('Escolha uma categoria para o seu negócio.');

    this.erro.set('');
    this.ocupado.set(true);
    try {
      const r = await firstValueFrom(
        this.auth.registrar({
          nome: this.nome().trim(),
          email: this.email().trim(),
          senha: this.senha(),
          papel: this.papel(),
          negocio: vendedor
            ? {
                nome: this.negocio().trim(),
                categoria_id: this.categoriaId()!,
                endereco: this.endereco().trim() || null,
                telefone: this.telefone().trim() || null,
                horario: this.horario().trim() || null,
              }
            : undefined,
        })
      );
      await this.router.navigateByUrl(r.usuario.papel === 'vendedor' ? '/painel' : '/');
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível criar a conta. Verifique se a API está rodando.'));
    } finally {
      this.ocupado.set(false);
    }
  }
}
