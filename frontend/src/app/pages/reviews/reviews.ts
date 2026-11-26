import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { StarRating } from '../../components/star-rating/star-rating';
import { Avaliacao, VendedorDetalhe } from '../../models';
import { DataBrPipe } from '../../pipes/format.pipes';
import { ApiService, mensagemDeErro } from '../../services/api.service';

// Página de avaliações: formulário (1 a 5 estrelas + comentário) e lista existente.
@Component({
  selector: 'app-reviews',
  imports: [RouterLink, StarRating, DataBrPipe],
  templateUrl: './reviews.html',
})
export class Reviews {
  private readonly api = inject(ApiService);
  private readonly titulo = inject(Title);

  readonly id = input.required<string>();

  protected readonly estrelas = [1, 2, 3, 4, 5];
  protected readonly vendedor = signal<VendedorDetalhe | null>(null);
  protected readonly avaliacoes = signal<Avaliacao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erroPagina = signal('');

  // Campos do formulário
  protected readonly nota = signal(0);
  protected readonly autor = signal('');
  protected readonly comentario = signal('');
  protected readonly enviando = signal(false);
  protected readonly erroForm = signal('');
  protected readonly enviado = signal(false);

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.carregar(id));
    });
  }

  protected async enviar(evento: Event): Promise<void> {
    evento.preventDefault();
    this.enviado.set(false);

    // Validação no navegador (a API valida de novo: nunca confie só no front-end).
    if (this.nota() < 1) return this.erroForm.set('Escolha uma nota de 1 a 5 estrelas.');
    const autor = this.autor().trim();
    if (autor.length < 2) return this.erroForm.set('Informe seu nome (mínimo de 2 letras).');
    if (this.comentario().length > 500) return this.erroForm.set('O comentário pode ter no máximo 500 caracteres.');

    this.erroForm.set('');
    this.enviando.set(true);
    try {
      await firstValueFrom(
        this.api.criarAvaliacao(Number(this.id()), { autor, nota: this.nota(), comentario: this.comentario().trim() })
      );
      this.nota.set(0);
      this.autor.set('');
      this.comentario.set('');
      this.enviado.set(true);
      await this.carregar(Number(this.id()), false);
    } catch (e) {
      this.erroForm.set(mensagemDeErro(e, 'Não foi possível enviar a avaliação. Tente novamente.'));
    } finally {
      this.enviando.set(false);
    }
  }

  private async carregar(id: number, mostrarCarregando = true): Promise<void> {
    if (mostrarCarregando) this.carregando.set(true);
    this.erroPagina.set('');
    try {
      const v = await firstValueFrom(this.api.vendedor(id));
      this.vendedor.set(v);
      this.avaliacoes.set(v.avaliacoes);
      this.titulo.setTitle(`Avaliações de ${v.nome} | NaEsquina`);
    } catch (e) {
      this.vendedor.set(null);
      this.erroPagina.set(mensagemDeErro(e, 'Não foi possível carregar as avaliações. Verifique se a API está rodando.'));
    } finally {
      this.carregando.set(false);
    }
  }
}
