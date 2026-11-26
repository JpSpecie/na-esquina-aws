import { Component, computed, input } from '@angular/core';
import { NotaBrPipe } from '../../pipes/format.pipes';

// Mostra a nota média em estrelas (preenchimento proporcional) e o total de avaliações.
@Component({
  selector: 'app-star-rating',
  imports: [NotaBrPipe],
  template: `
    @if (total() > 0) {
      <span class="nota-media" [attr.aria-label]="rotulo()">
        <span class="estrelas" aria-hidden="true">
          <span class="estrelas-cheias" [style.width.%]="percentual()">★★★★★</span>
        </span>
        <strong>{{ media() | notaBr }}</strong>
        <span class="suave">({{ total() }})</span>
      </span>
    } @else {
      <span class="suave">Sem avaliações</span>
    }
  `,
})
export class StarRating {
  readonly media = input.required<number>();
  readonly total = input.required<number>();

  protected readonly percentual = computed(() => Math.max(0, Math.min(100, (this.media() / 5) * 100)));
  protected readonly rotulo = computed(
    () => `Nota ${this.media().toString().replace('.', ',')} de 5, ${this.total()} ${this.total() === 1 ? 'avaliação' : 'avaliações'}`
  );
}
