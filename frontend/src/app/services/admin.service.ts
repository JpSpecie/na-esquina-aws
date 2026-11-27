import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { AvaliacaoAdmin, Produto, Vendedor, VendedorDetalhe } from '../models';

export type DadosVendedor = Pick<Vendedor, 'nome' | 'descricao' | 'endereco' | 'latitude' | 'longitude' | 'horario' | 'telefone' | 'foto_url' | 'categoria_id'>;
export type DadosProduto = Pick<Produto, 'nome' | 'descricao' | 'preco' | 'disponivel'>;

// Chamadas da área administrativa. A chave fica só na aba do navegador (sessionStorage).
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly CHAVE = 'naesquina_admin_key';

  readonly logado = signal(false);
  private chave = '';

  constructor() {
    try {
      this.chave = sessionStorage.getItem(this.CHAVE) ?? '';
    } catch {
      this.chave = '';
    }
    this.logado.set(this.chave !== '');
  }

  private get opcoes() {
    return { headers: new HttpHeaders({ 'x-admin-key': this.chave }) };
  }

  // Confere a chave na API; só guarda se for válida.
  verificar(chave: string): Observable<{ ok: boolean }> {
    return this.http.get<{ ok: boolean }>(`${API_URL}/admin/verificar`, {
      headers: new HttpHeaders({ 'x-admin-key': chave }),
    });
  }

  entrar(chave: string): void {
    this.chave = chave;
    try {
      sessionStorage.setItem(this.CHAVE, chave);
    } catch {
      /* sem armazenamento: a sessão vale só até recarregar */
    }
    this.logado.set(true);
  }

  sair(): void {
    this.chave = '';
    try {
      sessionStorage.removeItem(this.CHAVE);
    } catch {
      /* ignora */
    }
    this.logado.set(false);
  }

  criarVendedor(d: DadosVendedor): Observable<Vendedor> {
    return this.http.post<Vendedor>(`${API_URL}/vendedores`, d, this.opcoes);
  }
  atualizarVendedor(id: number, d: DadosVendedor): Observable<Vendedor> {
    return this.http.put<Vendedor>(`${API_URL}/vendedores/${id}`, d, this.opcoes);
  }
  removerVendedor(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/vendedores/${id}`, this.opcoes);
  }
  criarProduto(vendedorId: number, d: DadosProduto): Observable<Produto> {
    return this.http.post<Produto>(`${API_URL}/vendedores/${vendedorId}/produtos`, d, this.opcoes);
  }
  atualizarProduto(id: number, d: DadosProduto): Observable<Produto> {
    return this.http.put<Produto>(`${API_URL}/produtos/${id}`, d, this.opcoes);
  }
  removerProduto(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/produtos/${id}`, this.opcoes);
  }
  avaliacoes(): Observable<AvaliacaoAdmin[]> {
    return this.http.get<AvaliacaoAdmin[]>(`${API_URL}/avaliacoes`);
  }
  removerAvaliacao(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/avaliacoes/${id}`, this.opcoes);
  }
  vendedor(id: number): Observable<VendedorDetalhe> {
    return this.http.get<VendedorDetalhe>(`${API_URL}/vendedores/${id}`);
  }
}
