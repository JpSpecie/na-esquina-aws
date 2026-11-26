import { AfterViewInit, Component, ElementRef, OnDestroy, effect, input, output, signal, viewChild } from '@angular/core';
import type { Map as MapaMl, Marker } from 'maplibre-gl';
import { MAP_CENTRO, MAP_STYLE } from '../../config';
import { corCategoria } from '../../cores';
import { Vendedor } from '../../models';

// Mapa com um pino por vendedor (MapLibre GL JS).
// A biblioteca é carregada sob demanda, para não pesar na primeira tela.
// Se o mapa falhar (sem WebGL, sem internet), o resto do site continua funcionando.
@Component({
  selector: 'app-vendor-map',
  template: `
    <div class="mapa" #mapa role="region" aria-label="Mapa com a localização dos vendedores"></div>
    @if (falhou()) {
      <p class="mapa-erro" role="status">Não foi possível carregar o mapa. A lista continua disponível.</p>
    }
  `,
})
export class VendorMap implements AfterViewInit, OnDestroy {
  readonly vendedores = input<Vendedor[]>([]);
  readonly selecionar = output<Vendedor>();

  protected readonly falhou = signal(false);

  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('mapa');
  private readonly pronto = signal(false);
  private mapa?: MapaMl;
  private lib?: typeof import('maplibre-gl');
  private pinos: Marker[] = [];
  private destruido = false;

  constructor() {
    effect(() => {
      const lista = this.vendedores();
      if (this.pronto()) this.desenhar(lista);
    });
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      const lib = await import('maplibre-gl');
      if (this.destruido) return;
      // O worker do MapLibre é copiado para a raiz do site (veja "assets" no angular.json).
      lib.setWorkerUrl(new URL('maplibre-gl-worker.mjs', document.baseURI).href);
      this.lib = lib;
      this.mapa = new lib.Map({
        container: this.container().nativeElement,
        style: MAP_STYLE,
        center: MAP_CENTRO,
        zoom: 14,
      });
      this.mapa.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      this.pronto.set(true);
    } catch (erro) {
      console.error('Mapa indisponível:', erro);
      this.falhou.set(true);
    }
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.mapa?.remove();
  }

  private desenhar(lista: Vendedor[]): void {
    const { lib, mapa } = this;
    if (!lib || !mapa) return;

    this.pinos.forEach((p) => p.remove());
    this.pinos = [];

    for (const v of lista) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'pino';
      el.style.background = corCategoria(v.categoria_id);
      el.title = v.nome;
      el.setAttribute('aria-label', `Abrir ${v.nome}`);
      el.addEventListener('click', () => this.selecionar.emit(v));
      this.pinos.push(new lib.Marker({ element: el }).setLngLat([v.longitude, v.latitude]).addTo(mapa));
    }

    if (lista.length === 1) {
      mapa.jumpTo({ center: [lista[0].longitude, lista[0].latitude], zoom: 16 });
    } else if (lista.length > 1) {
      const limites = new lib.LngLatBounds();
      lista.forEach((v) => limites.extend([v.longitude, v.latitude]));
      mapa.fitBounds(limites, { padding: 56, maxZoom: 16, duration: 0 });
    }
  }
}
