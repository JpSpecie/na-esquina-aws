import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../config';
import { RespostaAuth, Usuario } from '../models';
import { DadosVendedor } from './admin.service';

export interface DadosCadastro {
  nome: string;
  email: string;
  senha: string;
  papel: 'cliente' | 'vendedor';
  negocio?: Partial<DadosVendedor>;
}

// Sessão do usuário: guarda o token de login no navegador e informa quem está logado.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly CHAVE = 'naesquina_sessao';

  private readonly _token = signal('');
  readonly usuario = signal<Usuario | null>(null);
  readonly logado = computed(() => this.usuario() !== null);
  readonly ehVendedor = computed(() => this.usuario()?.papel === 'vendedor');

  constructor() {
    try {
      const salvo = JSON.parse(localStorage.getItem(this.CHAVE) ?? 'null') as { token: string; usuario: Usuario } | null;
      if (salvo?.token && salvo.usuario) {
        this._token.set(salvo.token);
        this.usuario.set(salvo.usuario);
        // Confere em segundo plano se a sessão ainda vale (adiado para o AuthService terminar de nascer,
        // pois o interceptor também usa o AuthService).
        setTimeout(() => this.atualizar());
      }
    } catch {
      /* armazenamento indisponível: começa deslogado */
    }
  }

  get token(): string {
    return this._token();
  }

  registrar(dados: DadosCadastro): Observable<RespostaAuth> {
    return this.http.post<RespostaAuth>(`${API_URL}/auth/registro`, dados).pipe(tap((r) => this.iniciar(r)));
  }

  entrar(email: string, senha: string): Observable<RespostaAuth> {
    return this.http.post<RespostaAuth>(`${API_URL}/auth/login`, { email, senha }).pipe(tap((r) => this.iniciar(r)));
  }

  // Sai da conta e volta para a tela de login.
  sair(voltar?: string): void {
    this._token.set('');
    this.usuario.set(null);
    try {
      localStorage.removeItem(this.CHAVE);
    } catch {
      /* ignora */
    }
    this.router.navigate(['/entrar'], voltar ? { queryParams: { voltar } } : {});
  }

  private iniciar(r: RespostaAuth): void {
    this._token.set(r.token);
    this.usuario.set(r.usuario);
    try {
      localStorage.setItem(this.CHAVE, JSON.stringify(r));
    } catch {
      /* sem armazenamento: a sessão vale até recarregar a página */
    }
  }

  private atualizar(): void {
    this.http.get<{ usuario: Usuario }>(`${API_URL}/auth/eu`).subscribe({
      next: ({ usuario }) => {
        this.usuario.set(usuario);
        try {
          localStorage.setItem(this.CHAVE, JSON.stringify({ token: this._token(), usuario }));
        } catch {
          /* ignora */
        }
      },
      error: () => {
        /* 401 é tratado pelo interceptor; outros erros (API fora do ar) não deslogam */
      },
    });
  }
}
