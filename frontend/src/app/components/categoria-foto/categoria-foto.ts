import { Component, computed, effect, input, signal, untracked } from '@angular/core';

// Foto do card. Tenta, em ordem: foto do vendedor -> foto da categoria -> emoji.
// Se uma imagem não existir ou falhar ao carregar, passa para a próxima.
@Component({
  selector: 'app-categoria-foto',
  template: `
    @if (fonte(); as src) {
      <img [src]="src" alt="" loading="lazy" (error)="indice.update((i) => i + 1)" />
    } @else {
      <span class="foto-emoji">{{ icone() ?? '📍' }}</span>
    }
  `,
})
export class CategoriaFoto {
  readonly nome = input.required<string>();
  readonly icone = input<string | null>(null);
  readonly foto = input<string | null>(null);

  protected readonly indice = signal(0);

  // "Pratos Típicos" -> "/img/categorias/pratos-tipicos.jpg"
  private readonly daCategoria = computed(() => {
    const slug = this.nome()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `/img/categorias/${slug}.jpg`;
  });

  private readonly opcoes = computed(() => [this.foto(), this.daCategoria()].filter((x): x is string => !!x));
  protected readonly fonte = computed(() => this.opcoes()[this.indice()] ?? null);

  constructor() {
    // Mudou o vendedor ou a categoria: recomeça pela primeira opção.
    effect(() => {
      this.opcoes();
      untracked(() => this.indice.set(0));
    });
  }
}
