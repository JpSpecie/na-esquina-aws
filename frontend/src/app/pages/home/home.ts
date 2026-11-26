import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { VendorCard } from '../../components/vendor-card/vendor-card';
import { VendorMap } from '../../components/vendor-map/vendor-map';
import { corCategoria } from '../../cores';
import { Categoria, Vendedor } from '../../models';
import { ApiService, mensagemDeErro } from '../../services/api.service';

// Página inicial: busca por nome, filtro por categoria, lista e mapa.
@Component({
  selector: 'app-home',
  imports: [VendorCard, VendorMap],
  templateUrl: './home.html',
})
export class Home implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly vendedores = signal<Vendedor[]>([]);
  protected readonly busca = signal('');
  protected readonly categoria = signal<number | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');

  private temporizador?: ReturnType<typeof setTimeout>;
  private ultimaRequisicao = 0;

  ngOnInit(): void {
    this.carregarCategorias();
    this.carregar();
  }

  ngOnDestroy(): void {
    clearTimeout(this.temporizador);
  }

  // Espera o usuário parar de digitar (250 ms) antes de consultar a API.
  protected aoDigitar(texto: string): void {
    this.busca.set(texto);
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.carregar(), 250);
  }

  // Botão da lupa / Enter: busca na hora, sem esperar o tempo de digitação.
  protected buscarAgora(evento: Event): void {
    evento.preventDefault();
    clearTimeout(this.temporizador);
    this.carregar();
  }

  protected cor(id: number): string {
    return corCategoria(id);
  }

  protected escolherCategoria(id: number | null): void {
    this.categoria.set(id);
    this.carregar();
  }

  protected limparFiltros(): void {
    this.busca.set('');
    this.categoria.set(null);
    this.carregar();
  }

  protected abrir(vendedor: Vendedor): void {
    this.router.navigate(['/vendedor', vendedor.id]);
  }

  protected async carregar(): Promise<void> {
    const requisicao = ++this.ultimaRequisicao;
    this.carregando.set(true);
    this.erro.set('');
    try {
      const lista = await firstValueFrom(this.api.vendedores(this.busca(), this.categoria()));
      if (requisicao !== this.ultimaRequisicao) return; // chegou uma resposta mais nova
      this.vendedores.set(lista);
    } catch (e) {
      if (requisicao !== this.ultimaRequisicao) return;
      this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os vendedores. Verifique se a API está rodando.'));
    } finally {
      if (requisicao === this.ultimaRequisicao) this.carregando.set(false);
    }
  }

  private async carregarCategorias(): Promise<void> {
    try {
      this.categorias.set(await firstValueFrom(this.api.categorias()));
    } catch {
      // Sem categorias o site continua funcionando; só some a linha de filtros.
    }
  }
}
