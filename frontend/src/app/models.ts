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
  autor: string;
  nota: number;
  comentario: string;
}

// Avaliação com o nome do vendedor (listagem geral, usada na administração).
export interface AvaliacaoAdmin extends Avaliacao {
  vendedor_id: number;
  vendedor: string;
}
