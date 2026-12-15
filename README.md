# Seu Nome Cartográfico

Escreva qualquer palavra com ruas de verdade.

Cada letra deste alfabeto é um percurso feito **apenas por ruas reais** de uma capital brasileira — 26 letras, 26 capitais. Digite uma palavra, escolha o estilo e baixe a imagem.

**Acesse:** https://henmelorique.github.io/seu-nome-cartografico/

Também dá para abrir com uma palavra já preenchida: `?palavra=CARTO/GRAFIA` (e escolher o estilo com `&estilo=colorido`, `traco` ou `monocromo`). Para abrir direto no alfabeto, use `#alfabeto`.

## O alfabeto

| Letra | Capital | Letra | Capital |
|---|---|---|---|
| A | Campo Grande | N | Cuiabá |
| B | Teresina | O | Boa Vista |
| C | Manaus | P | Goiânia |
| D | Maceió | Q | São Luís |
| E | Macapá | R | Salvador |
| F | Aracaju | S | Rio de Janeiro |
| G | São Paulo | T | Porto Alegre |
| H | Porto Velho | U | Belo Horizonte |
| I | Palmas | V | Florianópolis |
| J | Rio Branco | W | Recife |
| K | Belém | X | Natal |
| L | João Pessoa | Y | Vitória |
| M | Fortaleza | Z | Curitiba |

Brasília ficou de fora: as superquadras e as vias curvas do Plano Piloto não formaram bem nenhuma letra.

## Como as letras foram feitas

1. Para cada capital, a malha viária de um recorte de cerca de 2,4 km × 2,4 km foi baixada do OpenStreetMap.
2. Cada letra foi desenhada como um esqueleto de traços (por exemplo, o **A** são duas diagonais e uma barra).
3. Para várias posições, tamanhos e rotações, o esqueleto foi sobreposto ao mapa e cada traço foi percorrido pelo caminho mais curto **pela rede de ruas**, com penalidade para quem se afasta do traço ideal.
4. A qualidade de cada tentativa foi medida pela distância entre o percurso e a letra ideal. Todas as letras foram testadas em todas as capitais e a combinação final (uma capital por letra) foi escolhida pelo algoritmo húngaro, minimizando o erro total.

Nada foi desenhado à mão: o traço é a rua. Por isso algumas letras saem mais tremidas que outras — é o charme.

Vários mapas foram girados para a letra ficar em pé; a página mostra quanto cada um foi girado.

## Estilos

A paleta é inspirada no folclore brasileiro.

- **Colorido** — cada quadro ganha uma cor; a letra fica em creme ou marinho para manter o contraste.
- **Traço Colorido** — papel creme, cada letra numa cor, em sequência.
- **Monocromo** — escolha uma das nove cores.

## Quebrando a linha

Você decide onde a palavra quebra: digite `/` (ou aperte Enter) no campo, ou toque numa letra da imagem para quebrar — ou juntar — a linha logo depois dela. Assim `CARTO/GRAFIA` fica em duas linhas do jeito que você quiser.

## Aba Alfabeto

Mostra as 26 letras. Cada uma abre uma ficha com a capital, as coordenadas do centro do recorte, o tamanho do recorte e quanto o mapa foi girado.

Cada letra também tem um arquivo **GPX** (XML) com o percurso em coordenadas reais (WGS84), em `dados/gpx/`. Pela ficha, dá para:

- **Ver a letra no mapa** — abre o [uMap](https://umap.openstreetmap.fr/) com o percurso destacado sobre o OpenStreetMap, sem login;
- **Abrir no editor do OSM** — abre o editor do openstreetmap.org com o percurso como trilha GPX (pede login no OSM);
- **Ver, copiar ou baixar o XML** do GPX.

## Estrutura

```
index.html            página
assets/app.js         decodificação dos traçados, desenho no canvas e controles
assets/style.css      estilos
assets/Ultra-*.ttf    fonte Ultra (Apache 2.0)
dados/alfabeto.json   ruas e percurso de cada letra
dados/gpx/*.gpx       percurso de cada letra em coordenadas reais (GPX)
dados/geojson/*.geojson  o mesmo percurso em GeoJSON, com estilo para o uMap
```

Em `dados/alfabeto.json`, cada letra tem a capital, as coordenadas do centro do recorte, a rotação aplicada, o lado do recorte em metros e dois traçados codificados (`ruas` e `letra`). As coordenadas estão em metros dentro do recorte, quantizadas (10 m para as ruas, 2 m para a letra) e codificadas como deltas em base 26 — a função `decodificar` em `assets/app.js` faz o caminho inverso.

## Créditos e licenças

- Dados de ruas © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), disponíveis sob a [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). O arquivo `dados/alfabeto.json` é um banco de dados derivado e segue a mesma licença.
- Fonte [Ultra](https://fonts.google.com/specimen/Ultra), de Astigmatic, sob Apache License 2.0 (`assets/Ultra-LICENSE.txt`).
- Inspirado na *Igaratipo*, a tipografia feita a partir de rios reais criada para a marca Amazônia.
- Código sob licença MIT (`LICENSE`).

Um projeto de [Henrique Melo](https://www.linkedin.com/in/henrique-melo-gis) · [LinkedIn](https://www.linkedin.com/in/henrique-melo-gis).
