import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { BrlPipe } from '../../pipes/format.pipes';
import { mensagemDeErro } from '../../services/api.service';
import { CartService } from '../../services/cart.service';
import { LojaService } from '../../services/loja.service';

@Component({
  selector: 'app-carrinho',
  imports: [RouterLink, BrlPipe],
  templateUrl: './carrinho.html',
})
export class Carrinho {
  protected readonly carrinho = inject(CartService);
  private readonly loja = inject(LojaService);
  private readonly router = inject(Router);

  protected readonly observacao = signal('');
  protected readonly enviando = signal(false);
  protected readonly erro = signal('');

  protected async finalizar(): Promise<void> {
    if (this.carrinho.itens().length === 0) return;
    this.erro.set('');
    this.enviando.set(true);
    try {
      await firstValueFrom(this.loja.finalizarPedido(this.carrinho.itens(), this.observacao().trim()));
      this.carrinho.limpar();
      await this.router.navigate(['/pedidos'], { queryParams: { novo: 1 } });
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível finalizar o pedido. Tente novamente.'));
    } finally {
      this.enviando.set(false);
    }
  }
}
