// Cor de cada categoria (bolinha dos filtros e pinos do mapa).
// Todas têm contraste suficiente contra o fundo creme.
const CORES = ['#b4492c', '#d49a1a', '#a34f7c', '#2f5d4a', '#3f6a9b', '#c2692a', '#6b7a2f', '#7a5230'];

export function corCategoria(id: number): string {
  return CORES[Math.abs(id) % CORES.length];
}
