import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Categoria, AvaliacaoAdmin, Vendedor, VendedorDetalhe } from '../../models';
import { BrlPipe, DataBrPipe } from '../../pipes/format.pipes';
import { AdminService } from '../../services/admin.service';
import { ApiService, mensagemDeErro } from '../../services/api.service';

type Aba = 'vendedores' | 'avaliacoes';

interface FormVendedor {
  nome: string;
  descricao: string;
  endereco: string;
  categoria_id: number | null;
  latitude: string;
  longitude: string;
  horario: string;
  telefone: string;
  foto_url: string;
}
interface FormProduto {
  nome: string;
  descricao: string;
  preco: string;
  disponivel: boolean;
}

const VENDEDOR_VAZIO: FormVendedor = { nome: '', descricao: '', endereco: '', categoria_id: null, latitude: '', longitude: '', horario: '', telefone: '', foto_url: '' };
const PRODUTO_VAZIO: FormProduto = { nome: '', descricao: '', preco: '', disponivel: true };

// Área administrativa simples: protegida por uma chave (sem login complexo).
@Component({
  selector: 'app-admin',
  imports: [RouterLink, BrlPipe, DataBrPipe],
  templateUrl: './admin.html',
})
export class Admin implements OnInit {
  protected readonly admin = inject(AdminService);
  private readonly api = inject(ApiService);

  protected readonly aba = signal<Aba>('vendedores');
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly vendedores = signal<Vendedor[]>([]);
  protected readonly avaliacoes = signal<AvaliacaoAdmin[]>([]);
  protected readonly mensagem = signal('');
  protected readonly erro = signal('');
  protected readonly ocupado = signal(false);

  // Login
  protected readonly chaveDigitada = signal('');

  // Formulário de vendedor (editandoId = null significa "novo")
  protected readonly formVendedor = signal<FormVendedor | null>(null);
  protected readonly editandoId = signal<number | null>(null);

  // Cardápio do vendedor selecionado
  protected readonly selecionado = signal<VendedorDetalhe | null>(null);
  protected readonly formProduto = signal<FormProduto>({ ...PRODUTO_VAZIO });
  protected readonly produtoEditandoId = signal<number | null>(null);

  ngOnInit(): void {
    if (this.admin.logado()) this.carregarTudo();
  }

  // ---------- Login ----------
  protected async entrar(e: Event): Promise<void> {
    e.preventDefault();
    this.erro.set('');
    const chave = this.chaveDigitada().trim();
    if (!chave) return this.erro.set('Digite a chave de administrador.');
    this.ocupado.set(true);
    try {
      await firstValueFrom(this.admin.verificar(chave));
      this.admin.entrar(chave);
      this.chaveDigitada.set('');
      await this.carregarTudo();
    } catch (err) {
      this.erro.set(mensagemDeErro(err, 'Não foi possível validar a chave. Verifique se a API está rodando.'));
    } finally {
      this.ocupado.set(false);
    }
  }

  protected sair(): void {
    this.admin.sair();
    this.selecionado.set(null);
    this.formVendedor.set(null);
    this.mensagem.set('');
    this.erro.set('');
  }

  // ---------- Carregamento ----------
  private async carregarTudo(): Promise<void> {
    try {
      const [cats] = await Promise.all([firstValueFrom(this.api.categorias()), this.recarregarVendedores(), this.recarregarAvaliacoes()]);
      this.categorias.set(cats);
    } catch (err) {
      this.tratarErro(err, 'Não foi possível carregar os dados.');
    }
  }

  private async recarregarVendedores(): Promise<void> {
    this.vendedores.set(await firstValueFrom(this.api.vendedores('', null)));
  }

  private async recarregarAvaliacoes(): Promise<void> {
    this.avaliacoes.set(await firstValueFrom(this.admin.avaliacoes()));
  }

  // 401 = chave inválida/expirada: volta para a tela de login.
  private tratarErro(err: unknown, padrao: string): void {
    if ((err as { status?: number })?.status === 401) {
      this.admin.sair();
      this.erro.set('Chave de administrador inválida. Entre novamente.');
      return;
    }
    this.erro.set(mensagemDeErro(err, padrao));
  }

  private limparAvisos(): void {
    this.erro.set('');
    this.mensagem.set('');
  }

  protected trocarAba(a: Aba): void {
    this.aba.set(a);
    this.limparAvisos();
    if (a === 'avaliacoes') this.recarregarAvaliacoes().catch((e) => this.tratarErro(e, 'Erro ao carregar avaliações.'));
  }

  // ---------- Vendedores ----------
  protected novoVendedor(): void {
    this.limparAvisos();
    this.editandoId.set(null);
    this.formVendedor.set({ ...VENDEDOR_VAZIO, categoria_id: this.categorias()[0]?.id ?? null });
  }

  protected editarVendedor(v: Vendedor): void {
    this.limparAvisos();
    this.editandoId.set(v.id);
    this.formVendedor.set({
      nome: v.nome,
      descricao: v.descricao ?? '',
      endereco: v.endereco ?? '',
      categoria_id: v.categoria_id,
      latitude: String(v.latitude),
      longitude: String(v.longitude),
      horario: v.horario ?? '',
      telefone: v.telefone ?? '',
      foto_url: v.foto_url ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected cancelarVendedor(): void {
    this.formVendedor.set(null);
    this.editandoId.set(null);
  }

  protected campoVendedor(campo: keyof FormVendedor, valor: string): void {
    const f = this.formVendedor();
    if (!f) return;
    this.formVendedor.set({ ...f, [campo]: campo === 'categoria_id' ? Number(valor) : valor });
  }

  protected async salvarVendedor(e: Event): Promise<void> {
    e.preventDefault();
    const f = this.formVendedor();
    if (!f) return;
    this.limparAvisos();

    // Validação no navegador (a API valida de novo).
    const lat = Number(f.latitude.replace(',', '.'));
    const lng = Number(f.longitude.replace(',', '.'));
    if (f.nome.trim().length < 2) return this.erro.set('Informe o nome (mínimo de 2 letras).');
    if (f.categoria_id === null) return this.erro.set('Escolha uma categoria.');
    if (f.latitude.trim() === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) return this.erro.set('Latitude deve estar entre -90 e 90.');
    const foto = f.foto_url.trim();
    if (foto && !/^(https:\/\/\S+|\/img\/\S+)$/.test(foto)) return this.erro.set('A URL da foto deve começar com https:// ou /img/.');
    if (f.longitude.trim() === '' || !Number.isFinite(lng) || lng < -180 || lng > 180) return this.erro.set('Longitude deve estar entre -180 e 180.');

    const dados = {
      nome: f.nome.trim(),
      descricao: f.descricao.trim() || null,
      endereco: f.endereco.trim() || null,
      categoria_id: f.categoria_id,
      latitude: lat,
      longitude: lng,
      horario: f.horario.trim() || null,
      telefone: f.telefone.trim() || null,
      foto_url: f.foto_url.trim() || null,
    };

    this.ocupado.set(true);
    try {
      const id = this.editandoId();
      if (id === null) await firstValueFrom(this.admin.criarVendedor(dados));
      else await firstValueFrom(this.admin.atualizarVendedor(id, dados));
      this.mensagem.set(id === null ? 'Vendedor cadastrado.' : 'Vendedor atualizado.');
      this.cancelarVendedor();
      await this.recarregarVendedores();
      if (id !== null && this.selecionado()?.id === id) await this.abrirCardapio(id);
    } catch (err) {
      this.tratarErro(err, 'Não foi possível salvar o vendedor.');
    } finally {
      this.ocupado.set(false);
    }
  }

  protected async excluirVendedor(v: Vendedor): Promise<void> {
    if (!confirm(`Excluir "${v.nome}"? Produtos e avaliações dele também serão apagados.`)) return;
    this.limparAvisos();
    try {
      await firstValueFrom(this.admin.removerVendedor(v.id));
      if (this.selecionado()?.id === v.id) this.selecionado.set(null);
      this.mensagem.set('Vendedor excluído.');
      await this.recarregarVendedores();
    } catch (err) {
      this.tratarErro(err, 'Não foi possível excluir o vendedor.');
    }
  }

  // ---------- Cardápio ----------
  protected async abrirCardapio(id: number): Promise<void> {
    this.limparAvisos();
    this.cancelarProduto();
    try {
      this.selecionado.set(await firstValueFrom(this.admin.vendedor(id)));
    } catch (err) {
      this.tratarErro(err, 'Não foi possível carregar o cardápio.');
    }
  }

  protected fecharCardapio(): void {
    this.selecionado.set(null);
    this.cancelarProduto();
  }

  protected editarProduto(p: VendedorDetalhe['produtos'][number]): void {
    this.produtoEditandoId.set(p.id);
    this.formProduto.set({ nome: p.nome, descricao: p.descricao ?? '', preco: String(p.preco), disponivel: p.disponivel });
  }

  protected cancelarProduto(): void {
    this.produtoEditandoId.set(null);
    this.formProduto.set({ ...PRODUTO_VAZIO });
  }

  protected campoProduto(campo: keyof FormProduto, valor: string | boolean): void {
    this.formProduto.set({ ...this.formProduto(), [campo]: valor });
  }

  protected async salvarProduto(e: Event): Promise<void> {
    e.preventDefault();
    const v = this.selecionado();
    if (!v) return;
    this.limparAvisos();
    const f = this.formProduto();
    const preco = Number(f.preco.replace(',', '.'));
    if (f.nome.trim().length < 2) return this.erro.set('Informe o nome do produto (mínimo de 2 letras).');
    if (f.preco.trim() === '' || !Number.isFinite(preco) || preco < 0) return this.erro.set('Informe um preço válido (0 ou mais).');

    const dados = { nome: f.nome.trim(), descricao: f.descricao.trim() || null, preco, disponivel: f.disponivel };
    this.ocupado.set(true);
    try {
      const id = this.produtoEditandoId();
      if (id === null) await firstValueFrom(this.admin.criarProduto(v.id, dados));
      else await firstValueFrom(this.admin.atualizarProduto(id, dados));
      this.mensagem.set(id === null ? 'Produto cadastrado.' : 'Produto atualizado.');
      this.cancelarProduto();
      await this.abrirCardapioSemLimpar(v.id);
    } catch (err) {
      this.tratarErro(err, 'Não foi possível salvar o produto.');
    } finally {
      this.ocupado.set(false);
    }
  }

  private async abrirCardapioSemLimpar(id: number): Promise<void> {
    this.selecionado.set(await firstValueFrom(this.admin.vendedor(id)));
  }

  protected async excluirProduto(id: number, nome: string): Promise<void> {
    if (!confirm(`Excluir o produto "${nome}"?`)) return;
    this.limparAvisos();
    try {
      await firstValueFrom(this.admin.removerProduto(id));
      this.mensagem.set('Produto excluído.');
      const v = this.selecionado();
      if (v) await this.abrirCardapioSemLimpar(v.id);
    } catch (err) {
      this.tratarErro(err, 'Não foi possível excluir o produto.');
    }
  }

  // ---------- Avaliações ----------
  protected async excluirAvaliacao(a: AvaliacaoAdmin): Promise<void> {
    if (!confirm(`Excluir a avaliação de ${a.autor}?`)) return;
    this.limparAvisos();
    try {
      await firstValueFrom(this.admin.removerAvaliacao(a.id));
      this.mensagem.set('Avaliação excluída.');
      await Promise.all([this.recarregarAvaliacoes(), this.recarregarVendedores()]);
    } catch (err) {
      this.tratarErro(err, 'Não foi possível excluir a avaliação.');
    }
  }
}
