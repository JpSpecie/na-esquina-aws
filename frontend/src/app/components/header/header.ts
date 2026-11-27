import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

// Cabeçalho: logotipo (ícone + nome) e menu principal.
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="topo">
      <div class="container topo-linha">
        <a routerLink="/" class="marca" aria-label="NaEsquina, página inicial">
          <span class="marca-icone" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
              <path d="M7 2v20" />
              <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
            </svg>
          </span>
          <span class="marca-nome">naesquina<span>.</span></span>
        </a>
        <nav class="menu" aria-label="Principal">
          @if (auth.usuario(); as u) {
            <a routerLink="/" routerLinkActive="ativo" [routerLinkActiveOptions]="{ exact: true }">Onde comer</a>
            @if (auth.ehVendedor()) {
              <a routerLink="/painel" routerLinkActive="ativo">Meu negócio</a>
            }
            <a routerLink="/pedidos" routerLinkActive="ativo">Pedidos</a>
            <a routerLink="/carrinho" routerLinkActive="ativo" class="menu-carrinho" [attr.aria-label]="'Carrinho, ' + carrinho.quantidade() + ' itens'">
              Carrinho
              @if (carrinho.quantidade() > 0) {
                <span class="selo" aria-hidden="true">{{ carrinho.quantidade() }}</span>
              }
            </a>
            <span class="menu-usuario">
              <span class="menu-nome" [title]="u.email">Olá, {{ primeiroNome(u.nome) }}</span>
              <button type="button" class="link" (click)="auth.sair()">Sair</button>
            </span>
          } @else {
            <a routerLink="/entrar" routerLinkActive="ativo">Entrar</a>
            <a routerLink="/cadastro" routerLinkActive="ativo">Criar conta</a>
          }
        </nav>
      </div>
    </header>
  `,
})
export class Header {
  protected readonly auth = inject(AuthService);
  protected readonly carrinho = inject(CartService);

  protected primeiroNome(nome: string): string {
    return nome.trim().split(/\s+/)[0];
  }
}
