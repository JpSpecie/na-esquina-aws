import { Component, computed, input, signal } from '@angular/core';

// Foto da categoria do vendedor (ex.: /img/categorias/lanches.jpg).
// Se o arquivo não existir ou falhar ao carregar, mostra o emoji da categoria.
@Component({
  selector: 'app-categoria-foto',
  template: `
    @if (!semFoto()) {
      <img [src]="caminho()" alt="" loading="lazy" (error)="semFoto.set(true)" />
    } @else {
      <span class="foto-emoji">{{ icone() ?? '📍' }}</span>
    }
  `,
})
export class CategoriaFoto {
  readonly nome = input.required<string>();
  readonly icone = input<string | null>(null);

  protected readonly semFoto = signal(false);

  // "Pratos Típicos" -> "/img/categorias/pratos-tipicos.jpg"
  protected readonly caminho = computed(() => {
    const slug = this.nome()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `/img/categorias/${slug}.jpg`;
  });
}
