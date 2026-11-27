import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { ItemCarrinho, NegocioDetalhe, Pedido, Produto, StatusPedido } from '../models';
import { DadosProduto, DadosVendedor } from './admin.service';

// Pedidos do cliente e painel do vendedor (tudo exige login).
@Injectable({ providedIn: 'root' })
export class LojaService {
  private readonly http = inject(HttpClient);

  // ----- cliente -----
  finalizarPedido(itens: ItemCarrinho[], observacao: string): Observable<Pedido[]> {
    return this.http.post<Pedido[]>(`${API_URL}/pedidos`, {
      itens: itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade })),
      observacao,
    });
  }
  meusPedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${API_URL}/pedidos`);
  }
  cancelarPedido(id: number): Observable<Pedido> {
    return this.http.patch<Pedido>(`${API_URL}/pedidos/${id}/cancelar`, {});
  }

  // ----- vendedor -----
  meuNegocio(): Observable<NegocioDetalhe> {
    return this.http.get<NegocioDetalhe>(`${API_URL}/meu-negocio`);
  }
  salvarNegocio(d: DadosVendedor): Observable<NegocioDetalhe> {
    return this.http.put<NegocioDetalhe>(`${API_URL}/meu-negocio`, d);
  }
  criarItem(d: DadosProduto): Observable<Produto> {
    return this.http.post<Produto>(`${API_URL}/meu-negocio/produtos`, d);
  }
  atualizarItem(id: number, d: DadosProduto): Observable<Produto> {
    return this.http.put<Produto>(`${API_URL}/meu-negocio/produtos/${id}`, d);
  }
  excluirItem(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/meu-negocio/produtos/${id}`);
  }
  pedidosRecebidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${API_URL}/meu-negocio/pedidos`);
  }
  mudarStatus(id: number, status: StatusPedido): Observable<Pedido> {
    return this.http.patch<Pedido>(`${API_URL}/meu-negocio/pedidos/${id}`, { status });
  }
}
