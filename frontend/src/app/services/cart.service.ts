import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ItemCarrinho, Produto } from '../models';
import { AuthService } from './auth.service';

const MAX_POR_ITEM = 20;

// Carrinho de compras. Fica salvo no navegador, separado por conta.
// Os preços aqui são só para exibir: o servidor recalcula tudo ao finalizar o pedido.
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly auth = inject(AuthService);
  readonly itens = signal<ItemCarrinho[]>([]);

  readonly quantidade = computed(() => this.itens().reduce((s, i) => s + i.quantidade, 0));
  readonly total = computed(() => this.itens().reduce((s, i) => s + Math.round(i.preco * 100) * i.quantidade, 0) / 100);

  // Itens agrupados por vendedor (cada vendedor recebe um pedido).
  readonly grupos = computed(() => {
    const mapa = new Map<number, { vendedor_id: number; vendedor: string; itens: ItemCarrinho[]; subtotal: number }>();
    for (const i of this.itens()) {
      const g = mapa.get(i.vendedor_id) ?? { vendedor_id: i.vendedor_id, vendedor: i.vendedor, itens: [], subtotal: 0 };
      g.itens.push(i);
      g.subtotal += (Math.round(i.preco * 100) * i.quantidade) / 100;
      mapa.set(i.vendedor_id, g);
    }
    return [...mapa.values()];
  });

  constructor() {
    // Trocou de conta (login/logout): carrega o carrinho daquela conta.
    effect(() => {
      const u = this.auth.usuario();
      this.itens.set(u ? this.ler(u.id) : []);
    });
  }

  qtd(produtoId: number): number {
    return this.itens().find((i) => i.produto_id === produtoId)?.quantidade ?? 0;
  }

  adicionar(p: Produto, vendedorId: number, vendedor: string): void {
    const atual = this.itens();
    const existente = atual.find((i) => i.produto_id === p.id);
    if (existente) {
      this.definir(atual.map((i) => (i.produto_id === p.id ? { ...i, quantidade: Math.min(MAX_POR_ITEM, i.quantidade + 1) } : i)));
    } else {
      this.definir([...atual, { produto_id: p.id, nome: p.nome, preco: p.preco, quantidade: 1, vendedor_id: vendedorId, vendedor }]);
    }
  }

  alterar(produtoId: number, delta: number): void {
    this.definir(
      this.itens()
        .map((i) => (i.produto_id === produtoId ? { ...i, quantidade: Math.min(MAX_POR_ITEM, i.quantidade + delta) } : i))
        .filter((i) => i.quantidade > 0)
    );
  }

  remover(produtoId: number): void {
    this.definir(this.itens().filter((i) => i.produto_id !== produtoId));
  }

  limpar(): void {
    this.definir([]);
  }

  private chave(usuarioId: number): string {
    return `naesquina_carrinho_${usuarioId}`;
  }

  private definir(itens: ItemCarrinho[]): void {
    this.itens.set(itens);
    const u = this.auth.usuario();
    if (!u) return;
    try {
      localStorage.setItem(this.chave(u.id), JSON.stringify(itens));
    } catch {
      /* sem armazenamento: o carrinho vale até recarregar */
    }
  }

  private ler(usuarioId: number): ItemCarrinho[] {
    try {
      const lista = JSON.parse(localStorage.getItem(this.chave(usuarioId)) ?? '[]');
      return Array.isArray(lista)
        ? lista.filter(
            (i): i is ItemCarrinho =>
              Number.isInteger(i?.produto_id) && typeof i?.nome === 'string' && typeof i?.preco === 'number' && Number.isInteger(i?.quantidade) && i.quantidade > 0
          )
        : [];
    } catch {
      return [];
    }
  }
}
