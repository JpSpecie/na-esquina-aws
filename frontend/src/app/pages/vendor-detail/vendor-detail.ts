import { Component, effect, inject, signal, untracked, input, computed } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CategoriaFoto } from '../../components/categoria-foto/categoria-foto';
import { StarRating } from '../../components/star-rating/star-rating';
import { VendorMap } from '../../components/vendor-map/vendor-map';
import { VendedorDetalhe } from '../../models';
import { BrlPipe, DataBrPipe } from '../../pipes/format.pipes';
import { ApiService, mensagemDeErro } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { Produto } from '../../models';

// Página do vendedor: dados, localização, cardápio e últimas avaliações.
@Component({
  selector: 'app-vendor-detail',
  imports: [RouterLink, StarRating, CategoriaFoto, VendorMap, BrlPipe, DataBrPipe],
  templateUrl: './vendor-detail.html',
})
export class VendorDetail {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly titulo = inject(Title);
  protected readonly auth = inject(AuthService);
  protected readonly carrinho = inject(CartService);

  // O :id da rota chega aqui automaticamente (withComponentInputBinding).
  readonly id = input.required<string>();

  protected readonly vendedor = signal<VendedorDetalhe | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');
  protected readonly noMapa = computed(() => {
    const v = this.vendedor();
    return v ? [v] : [];
  });
  protected readonly ultimas = computed(() => this.vendedor()?.avaliacoes.slice(0, 3) ?? []);

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.carregar(id));
    });
  }

  protected linkOpenStreetMap(v: VendedorDetalhe): string {
    return `https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=18/${v.latitude}/${v.longitude}`;
  }

  protected ehMeuNegocio(v: VendedorDetalhe): boolean {
    return this.auth.usuario()?.vendedor_id === v.id;
  }

  protected adicionar(v: VendedorDetalhe, p: Produto): void {
    this.carrinho.adicionar(p, v.id, v.nome);
  }

  protected irParaHome(): void {
    this.router.navigate(['/']);
  }

  protected async carregar(id: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set('');
    try {
      const v = await firstValueFrom(this.api.vendedor(id));
      this.vendedor.set(v);
      this.titulo.setTitle(`${v.nome} | NaEsquina`);
    } catch (e) {
      this.vendedor.set(null);
      this.erro.set(mensagemDeErro(e, 'Não foi possível carregar este vendedor. Verifique se a API está rodando.'));
    } finally {
      this.carregando.set(false);
    }
  }
}
