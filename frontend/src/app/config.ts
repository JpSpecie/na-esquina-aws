import type { StyleSpecification } from 'maplibre-gl';

// Endereço da API.
// - Em desenvolvimento (localhost) a API roda na porta 3000.
// - Na AWS o Express serve o site e a API na mesma origem, então basta '/api'.
export const API_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? 'http://localhost:3000/api'
  : '/api';

// Mapa (MapLibre GL JS).
// Por enquanto usa tiles abertos do OpenStreetMap, para o mapa funcionar sem
// conta na AWS. Na etapa de infraestrutura trocamos por um estilo do
// Amazon Location Service: basta substituir MAP_STYLE pela URL do estilo.
export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

// Centro inicial do mapa (Centro do Rio de Janeiro: [longitude, latitude]).
export const MAP_CENTRO: [number, number] = [-43.1768, -22.9035];
