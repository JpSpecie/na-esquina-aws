import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Pedido, ROTULO_STATUS } from '../../models';
import { BrlPipe, DataHoraBrPipe } from '../../pipes/format.pipes';
import { mensagemDeErro } from '../../services/api.service';
import { LojaService } from '../../services/loja.service';

// "Meus pedidos": histórico de compras e cancelamento enquanto o vendedor não começou a preparar.
@Component({
  selector: 'app-pedidos',
  imports: [RouterLink, BrlPipe, DataHoraBrPipe],
  templateUrl: './pedidos.html',
})
export class Pedidos {
  private readonly loja = inject(LojaService);

  protected readonly rotulo = ROTULO_STATUS;
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');
  protected readonly novo = inject(ActivatedRoute).snapshot.queryParamMap.has('novo');

  constructor() {
    this.carregar();
  }

  protected async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set('');
    try {
      this.pedidos.set(await firstValueFrom(this.loja.meusPedidos()));
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível carregar seus pedidos.'));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async cancelar(p: Pedido): Promise<void> {
    if (!confirm(`Cancelar o pedido #${p.id} em ${p.vendedor}?`)) return;
    try {
      const novo = await firstValueFrom(this.loja.cancelarPedido(p.id));
      this.pedidos.update((l) => l.map((x) => (x.id === novo.id ? novo : x)));
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível cancelar o pedido.'));
      await this.carregar();
    }
  }
}
