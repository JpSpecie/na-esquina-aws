import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { Avaliacao, Categoria, NovaAvaliacao, Vendedor, VendedorDetalhe } from '../models';

// Centraliza todas as chamadas HTTP para a API REST.
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${API_URL}/categorias`);
  }

  vendedores(busca: string, categoria: number | null): Observable<Vendedor[]> {
    let params = new HttpParams();
    if (busca.trim()) params = params.set('q', busca.trim());
    if (categoria !== null) params = params.set('categoria', categoria);
    return this.http.get<Vendedor[]>(`${API_URL}/vendedores`, { params });
  }

  vendedor(id: number): Observable<VendedorDetalhe> {
    return this.http.get<VendedorDetalhe>(`${API_URL}/vendedores/${id}`);
  }

  avaliacoes(vendedorId: number): Observable<Avaliacao[]> {
    return this.http.get<Avaliacao[]>(`${API_URL}/vendedores/${vendedorId}/avaliacoes`);
  }

  criarAvaliacao(vendedorId: number, dados: NovaAvaliacao): Observable<Avaliacao> {
    return this.http.post<Avaliacao>(`${API_URL}/vendedores/${vendedorId}/avaliacoes`, dados);
  }
}

// Extrai a mensagem de erro enviada pela API (campo "erro"), ou usa um texto padrão.
export function mensagemDeErro(err: unknown, padrao: string): string {
  const corpo = (err as { error?: { erro?: unknown } })?.error;
  return typeof corpo?.erro === 'string' ? corpo.erro : padrao;
}
