import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Vendedor } from '../../models';
import { CategoriaFoto } from '../categoria-foto/categoria-foto';
import { StarRating } from '../star-rating/star-rating';

// Card de um vendedor na listagem. O card inteiro é um link para a página de detalhes.
@Component({
  selector: 'app-vendor-card',
  imports: [RouterLink, StarRating, CategoriaFoto],
  template: `
    <a class="card" [routerLink]="['/vendedor', vendedor().id]">
      <span class="card-icone" aria-hidden="true">
        <app-categoria-foto [nome]="vendedor().categoria" [icone]="vendedor().categoria_icone" [foto]="vendedor().foto_url" />
      </span>
      <span class="card-corpo">
        <h3>{{ vendedor().nome }}</h3>
        <span class="card-eyebrow">
          {{ vendedor().categoria }}@if (bairro()) { · {{ bairro() }} }
        </span>
        @if (vendedor().descricao) {
          <span class="card-desc">{{ vendedor().descricao }}</span>
        }
        <span class="card-rodape">
          <app-star-rating [media]="vendedor().media" [total]="vendedor().total_avaliacoes" />
          @if (vendedor().horario) {
            <span class="meta">{{ vendedor().horario }}</span>
          }
        </span>
      </span>
    </a>
  `,
})
export class VendorCard {
  readonly vendedor = input.required<Vendedor>();

  // "Rua Uruguaiana, 200 - Centro" -> "Centro"
  protected readonly bairro = computed(() => {
    const e = this.vendedor().endereco ?? '';
    const i = e.lastIndexOf(' - ');
    return i >= 0 ? e.slice(i + 3).trim() : '';
  });
}
