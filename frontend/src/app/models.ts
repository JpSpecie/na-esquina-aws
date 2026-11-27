// Tipos que representam os dados devolvidos pela API.

export interface Categoria {
  id: number;
  nome: string;
  icone: string | null;
}

export interface Vendedor {
  id: number;
  nome: string;
  descricao: string | null;
  endereco: string | null;
  latitude: number;
  longitude: number;
  horario: string | null;
  telefone: string | null;
  foto_url: string | null;
  categoria_id: number;
  categoria: string;
  categoria_icone: string | null;
  media: number;
  total_avaliacoes: number;
}

export interface Produto {
  id: number;
  nome: string;
  descricao: string | null;
  preco: number;
  disponivel: boolean;
}

export interface Avaliacao {
  id: number;
  autor: string;
  nota: number;
  comentario: string | null;
  criado_em: string;
}

export interface VendedorDetalhe extends Vendedor {
  produtos: Produto[];
  avaliacoes: Avaliacao[];
}

export interface NovaAvaliacao {
  autor?: string; // o servidor usa o nome da conta logada
  nota: number;
  comentario: string;
}

// Avaliação com o nome do vendedor (listagem geral, usada na administração).
export interface AvaliacaoAdmin extends Avaliacao {
  vendedor_id: number;
  vendedor: string;
}

// ---------- Login, carrinho e pedidos ----------
export type Papel = 'cliente' | 'vendedor';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  vendedor_id: number | null;
}

export interface RespostaAuth {
  token: string;
  usuario: Usuario;
}

export interface ItemCarrinho {
  produto_id: number;
  nome: string;
  preco: number;
  quantidade: number;
  vendedor_id: number;
  vendedor: string;
}

export type StatusPedido = 'recebido' | 'preparando' | 'pronto' | 'entregue' | 'cancelado';

export interface ItemPedido {
  nome: string;
  preco_unit: number;
  quantidade: number;
}

export interface Pedido {
  id: number;
  vendedor_id: number;
  vendedor: string;
  cliente: string;
  total: number;
  status: StatusPedido;
  observacao: string | null;
  criado_em: string;
  itens: ItemPedido[];
}

export interface NegocioDetalhe extends Vendedor {
  produtos: Produto[];
}

export const ROTULO_STATUS: Record<StatusPedido, string> = {
  recebido: 'Recebido',
  preparando: 'Em preparo',
  pronto: 'Pronto para retirar',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
