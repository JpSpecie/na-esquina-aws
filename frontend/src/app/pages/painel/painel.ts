import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Categoria, NegocioDetalhe, Pedido, Produto, ROTULO_STATUS, StatusPedido } from '../../models';
import { BrlPipe, DataHoraBrPipe } from '../../pipes/format.pipes';
import { ApiService, mensagemDeErro } from '../../services/api.service';
import { LojaService } from '../../services/loja.service';

type Aba = 'cardapio' | 'pedidos' | 'negocio';

interface FormItem {
  nome: string;
  descricao: string;
  preco: string;
  disponivel: boolean;
}
const ITEM_VAZIO: FormItem = { nome: '', descricao: '', preco: '', disponivel: true };

interface FormNegocio {
  nome: string;
  descricao: string;
  endereco: string;
  categoria_id: number;
  latitude: string;
  longitude: string;
  horario: string;
  telefone: string;
  foto_url: string;
}

// Painel do vendedor: cria/exclui itens do cardápio, atende pedidos e edita os dados do negócio.
@Component({
  selector: 'app-painel',
  imports: [RouterLink, BrlPipe, DataHoraBrPipe],
  templateUrl: './painel.html',
})
export class Painel {
  private readonly loja = inject(LojaService);
  private readonly api = inject(ApiService);

  protected readonly rotulo = ROTULO_STATUS;
  protected readonly aba = signal<Aba>('cardapio');
  protected readonly negocio = signal<NegocioDetalhe | null>(null);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');
  protected readonly mensagem = signal('');
  protected readonly ocupado = signal(false);

  // Cardápio
  protected readonly formItem = signal<FormItem>({ ...ITEM_VAZIO });
  protected readonly editandoId = signal<number | null>(null);

  // Dados do negócio
  protected readonly formNegocio = signal<FormNegocio | null>(null);

  protected readonly pendentes = computed(() => this.pedidos().filter((p) => p.status === 'recebido' || p.status === 'preparando').length);

  constructor() {
    this.carregarTudo();
  }

  protected trocarAba(a: Aba): void {
    this.aba.set(a);
    this.mensagem.set('');
    this.erro.set('');
    if (a === 'pedidos') this.carregarPedidos();
  }

  private async carregarTudo(): Promise<void> {
    this.carregando.set(true);
    try {
      const [n, c, p] = await Promise.all([
        firstValueFrom(this.loja.meuNegocio()),
        firstValueFrom(this.api.categorias()),
        firstValueFrom(this.loja.pedidosRecebidos()),
      ]);
      this.negocio.set(n);
      this.categorias.set(c);
      this.pedidos.set(p);
      this.formNegocio.set(this.paraForm(n));
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível carregar o painel. Verifique se a API está rodando.'));
    } finally {
      this.carregando.set(false);
    }
  }

  private paraForm(n: NegocioDetalhe): FormNegocio {
    return {
      nome: n.nome,
      descricao: n.descricao ?? '',
      endereco: n.endereco ?? '',
      categoria_id: n.categoria_id,
      latitude: String(n.latitude),
      longitude: String(n.longitude),
      horario: n.horario ?? '',
      telefone: n.telefone ?? '',
      foto_url: n.foto_url ?? '',
    };
  }

  private falha(e: unknown, padrao: string): void {
    this.mensagem.set('');
    this.erro.set(mensagemDeErro(e, padrao));
  }

  // ---------- Cardápio ----------
  protected campoItem(campo: keyof FormItem, valor: string | boolean): void {
    this.formItem.update((f) => ({ ...f, [campo]: valor }));
  }

  protected editarItem(p: Produto): void {
    this.editandoId.set(p.id);
    this.formItem.set({ nome: p.nome, descricao: p.descricao ?? '', preco: String(p.preco).replace('.', ','), disponivel: p.disponivel });
    this.mensagem.set('');
    this.erro.set('');
  }

  protected cancelarItem(): void {
    this.editandoId.set(null);
    this.formItem.set({ ...ITEM_VAZIO });
  }

  protected async salvarItem(evento: Event): Promise<void> {
    evento.preventDefault();
    const f = this.formItem();
    const preco = Number(f.preco.replace(',', '.'));
    if (f.nome.trim().length < 2) return this.erro.set('Informe o nome do item (mínimo de 2 letras).');
    if (f.preco.trim() === '' || !Number.isFinite(preco) || preco < 0 || preco > 99999.99) return this.erro.set('Informe um preço válido, por exemplo 8,50.');

    const dados = { nome: f.nome.trim(), descricao: f.descricao.trim() || null, preco, disponivel: f.disponivel };
    this.erro.set('');
    this.ocupado.set(true);
    try {
      const id = this.editandoId();
      if (id === null) await firstValueFrom(this.loja.criarItem(dados));
      else await firstValueFrom(this.loja.atualizarItem(id, dados));
      this.mensagem.set(id === null ? `"${dados.nome}" foi adicionado ao cardápio.` : `"${dados.nome}" foi atualizado.`);
      this.cancelarItem();
      await this.recarregarNegocio();
    } catch (e) {
      this.falha(e, 'Não foi possível salvar o item.');
    } finally {
      this.ocupado.set(false);
    }
  }

  protected async alternarDisponivel(p: Produto): Promise<void> {
    try {
      await firstValueFrom(this.loja.atualizarItem(p.id, { nome: p.nome, descricao: p.descricao, preco: p.preco, disponivel: !p.disponivel }));
      await this.recarregarNegocio();
    } catch (e) {
      this.falha(e, 'Não foi possível alterar a disponibilidade.');
    }
  }

  protected async excluirItem(p: Produto): Promise<void> {
    if (!confirm(`Excluir "${p.nome}" do cardápio?`)) return;
    this.erro.set('');
    try {
      await firstValueFrom(this.loja.excluirItem(p.id));
      if (this.editandoId() === p.id) this.cancelarItem();
      this.mensagem.set(`"${p.nome}" foi excluído do cardápio.`);
      await this.recarregarNegocio();
    } catch (e) {
      this.falha(e, 'Não foi possível excluir o item.');
    }
  }

  private async recarregarNegocio(): Promise<void> {
    const n = await firstValueFrom(this.loja.meuNegocio());
    this.negocio.set(n);
    this.formNegocio.set(this.paraForm(n));
  }

  // ---------- Pedidos ----------
  protected async carregarPedidos(): Promise<void> {
    try {
      this.pedidos.set(await firstValueFrom(this.loja.pedidosRecebidos()));
    } catch (e) {
      this.falha(e, 'Não foi possível carregar os pedidos.');
    }
  }

  protected async mudarStatus(p: Pedido, status: StatusPedido): Promise<void> {
    this.erro.set('');
    try {
      const novo = await firstValueFrom(this.loja.mudarStatus(p.id, status));
      this.pedidos.update((l) => l.map((x) => (x.id === novo.id ? novo : x)));
    } catch (e) {
      this.falha(e, 'Não foi possível atualizar o pedido.');
    }
  }

  // ---------- Dados do negócio ----------
  protected campoNegocio(campo: keyof FormNegocio, valor: string): void {
    this.formNegocio.update((f) => (f ? { ...f, [campo]: campo === 'categoria_id' ? Number(valor) : valor } : f));
  }

  protected usarMinhaLocalizacao(): void {
    if (!('geolocation' in navigator)) return this.erro.set('Seu navegador não permite obter a localização.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.campoNegocio('latitude', pos.coords.latitude.toFixed(6));
        this.campoNegocio('longitude', pos.coords.longitude.toFixed(6));
        this.erro.set('');
        this.mensagem.set('Localização preenchida. Clique em Salvar para confirmar.');
      },
      () => this.erro.set('Não foi possível obter a localização. Preencha latitude e longitude manualmente.'),
      { timeout: 10000 }
    );
  }

  protected async salvarNegocio(evento: Event): Promise<void> {
    evento.preventDefault();
    const f = this.formNegocio();
    if (!f) return;
    const lat = Number(f.latitude.replace(',', '.'));
    const lng = Number(f.longitude.replace(',', '.'));
    if (f.nome.trim().length < 2) return this.erro.set('Informe o nome do negócio.');
    if (f.latitude.trim() === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) return this.erro.set('Latitude deve estar entre -90 e 90.');
    if (f.longitude.trim() === '' || !Number.isFinite(lng) || lng < -180 || lng > 180) return this.erro.set('Longitude deve estar entre -180 e 180.');

    this.erro.set('');
    this.ocupado.set(true);
    try {
      await firstValueFrom(
        this.loja.salvarNegocio({
          nome: f.nome.trim(),
          descricao: f.descricao.trim() || null,
          endereco: f.endereco.trim() || null,
          categoria_id: f.categoria_id,
          latitude: lat,
          longitude: lng,
          horario: f.horario.trim() || null,
          telefone: f.telefone.trim() || null,
          foto_url: f.foto_url.trim() || null,
        })
      );
      this.mensagem.set('Dados do negócio salvos.');
      await this.recarregarNegocio();
    } catch (e) {
      this.falha(e, 'Não foi possível salvar os dados.');
    } finally {
      this.ocupado.set(false);
    }
  }
}
