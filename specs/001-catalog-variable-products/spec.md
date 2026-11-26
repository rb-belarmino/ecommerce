# Feature Specification: Catálogo & Produtos Variáveis

**Feature Branch**: `001-catalog-variable-products`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Sistema de e-commerce que irá vender produtos variáveis — Spec 001: Catálogo de Produtos Variáveis, Categorias, Atributos, Variantes/SKUs e Página de Produto."

## Clarifications

### Session 2026-11-26

- Q: Como a vitrine deve exibir um Produto Pai publicado quando todas as suas variantes (SKUs) estiverem inativas ou indisponíveis? → A: Exibir na vitrine com badge "Indisponível" e botão de compra desabilitado na PDP.
- Q: Ao abrir a página de um produto variável, qual deve ser o estado inicial de seleção dos atributos? → A: Nenhuma opção pré-selecionada em produtos variáveis (exige escolha explícita); auto-seleciona apenas se houver 1 variante padrão.
- Q: Quando as variantes ativas de um mesmo produto possuem preços diferentes, como o preço deve ser exibido nos cards da vitrine e antes da seleção completa na página do produto? → A: Exibir "A partir de R$ X" pelo menor preço efetivo ativo (promocional se houver, senão regular), ou "R$ X" quando todas tiverem o mesmo preço.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visualizar Produto Variável e Selecionar Variações (Priority: P1)

Um comprador acessa a vitrine da loja, navega até a página de detalhes de um produto variável (por exemplo, uma camiseta disponível em diferentes cores e tamanhos) e seleciona os atributos desejados para visualizar o preço exato, imagens correspondentes, código SKU e disponibilidade da combinação escolhida.

**Why this priority**: A seleção dinâmica de variações é o núcleo do negócio de um e-commerce de produtos variáveis; sem ela o cliente não consegue identificar ou escolher o item exato que deseja comprar.

**Independent Test**: Pode ser testada acessando diretamente a página de um produto variável previamente cadastrado com ao menos dois atributos (ex.: Cor e Tamanho) e alternando as combinações, verificando a atualização de preço, imagem, SKU e disponibilidade.

**Acceptance Scenarios**:

1. **Given** um produto ativo com os atributos Cor (Azul, Preto) e Tamanho (P, M) e variantes distintas cadastradas, **When** o comprador acessa a página do produto e seleciona "Azul" e "M", **Then** o sistema exibe o preço, a galeria de imagens, o código SKU e a disponibilidade específicos da variante "Azul / M".
2. **Given** um produto onde a combinação "Preto / P" está inativa ou indisponível, **When** o comprador seleciona "Preto", **Then** a opção "P" é indicada visualmente como indisponível para aquela cor, impedindo a seleção de uma combinação inexistente ou desativada.
3. **Given** um produto variável com múltiplos atributos sem nenhuma opção pré-selecionada, **When** a página é carregada, **Then** o sistema exibe o preço inicial do produto, as imagens principais do produto pai, mantém o botão de compra desabilitado e orienta o comprador a selecionar as opções obrigatórias (enquanto produtos de variante única já carregam com essa variante selecionada).

---

### User Story 2 - Navegar por Categorias e Filtrar Produtos por Atributos (Priority: P2)

Um comprador navega pela listagem principal da loja ou por uma categoria específica e aplica filtros baseados em atributos das variantes (como Cor, Tamanho ou Faixa de Preço) para encontrar rapidamente produtos que possuam variantes compatíveis com sua preferência.

**Why this priority**: Facilita a descoberta de produtos em um catálogo com múltiplas variações, evitando que o comprador abra dezenas de páginas para descobrir se há seu tamanho ou cor.

**Independent Test**: Pode ser testada acessando a vitrine com múltiplos produtos e categorias cadastrados, selecionando uma categoria e aplicando um filtro de atributo (ex.: Tamanho = "G"), verificando que apenas produtos com ao menos uma variante ativa correspondente permanecem listados.

**Acceptance Scenarios**:

1. **Given** categorias ativas e produtos variáveis vinculados a elas, **When** o comprador acessa uma categoria, **Then** o sistema lista os produtos ativos pertencentes àquela categoria (ou suas subcategorias) com nome, imagem principal e preço resumido ("A partir de R$ X" pelo menor preço efetivo ativo quando houver preços distintos, ou "R$ X" quando único).
2. **Given** uma listagem de produtos com filtros de atributos disponíveis, **When** o comprador filtra por "Cor = Azul", **Then** o sistema exibe apenas produtos que possuem ao menos uma variante ativa com o valor "Azul".

---

### User Story 3 - Estruturar Produto Pai, Atributos e Matriz de Variantes no Catálogo (Priority: P3)

Um operador do catálogo define atributos globais reutilizáveis (ex.: Cor, Tamanho, Voltagem) com seus respectivos valores, cria um produto pai com informações gerais (título, descrição, categoria, imagens base) e associa variantes (SKUs) com combinações únicas de atributos, preço próprio, preço promocional opcional, peso e dimensões para futuro cálculo de frete.

**Why this priority**: Garante que o catálogo suporte a modelagem estruturada de produtos variáveis desde a fundação, permitindo que todas as specs futuras (estoque, carrinho, frete, checkout e painel admin) operem sobre SKUs reais e consistentes.

**Independent Test**: Pode ser testada criando um atributo, um produto pai e suas variantes via interface de catálogo ou API, garantindo que combinações duplicadas de atributos e SKUs duplicados sejam rejeitados.

**Acceptance Scenarios**:

1. **Given** um produto pai vinculado aos atributos "Cor" e "Tamanho", **When** tenta-se cadastrar duas variantes com a mesma combinação ("Azul" + "M") no mesmo produto, **Then** o sistema rejeita a duplicidade com mensagem clara de erro.
2. **Given** um código SKU já existente em outro produto ou variante, **When** tenta-se cadastrar uma nova variante com o mesmo SKU, **Then** o sistema bloqueia o cadastro garantindo unicidade global do SKU.

---

### Edge Cases

- **Combinação parcial selecionada**: Quando o comprador seleciona apenas 1 de 2 atributos (ex.: selecionou "Cor", mas ainda não selecionou "Tamanho"), o sistema deve atualizar os valores compatíveis do segundo atributo sem tentar resolver uma variante final antes de todos os atributos estarem preenchidos.
- **Produto sem variantes ativas**: Se um produto pai estiver publicado mas todas as suas variantes estiverem inativas, ele MUST permanecer visível na listagem marcado com o badge "Indisponível" e ter o botão de compra desabilitado na página do produto.
- **Variante sem imagem própria**: Quando uma variante específica não possuir imagens próprias cadastradas, o sistema deve exibir automaticamente a galeria de imagens padrão do produto pai.
- **Preço promocional inválido**: Se o preço promocional for maior ou igual ao preço regular da variante, o sistema deve rejeitar o cadastro/edição.
- **Atributo em uso**: Não deve ser permitido excluir um valor de atributo que esteja vinculado a uma variante existente sem desvinculá-lo antes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir organizar produtos em categorias hierárquicas (categoria pai e subcategorias) com identificador amigável (slug) único.
- **FR-002**: O sistema MUST suportar a definição de Atributos reutilizáveis (ex.: Cor, Tamanho, Voltagem) e seus respectivos Valores (ex.: Azul, Preto, P, M, 110V, 220V).
- **FR-003**: O sistema MUST modelar todo item vendável como uma Variante (SKU) vinculada a um Produto Pai, permitindo produtos com 1 variante padrão (simples) ou N variantes combinadas por atributos.
- **FR-004**: Cada Variante (SKU) MUST possuir código SKU globalmente único, preço regular positivo, preço promocional opcional (menor que o preço regular), status (ativa/inativa) e atributos físicos básicos (peso em gramas, altura, largura e comprimento em centímetros) para suportar cálculo de frete futuro.
- **FR-005**: O sistema MUST impedir que duas variantes do mesmo Produto Pai compartilhem exatamente a mesma combinação de valores de atributos.
- **FR-006**: O sistema MUST permitir associar múltiplas imagens ao Produto Pai e imagens específicas por Variante, utilizando as imagens do Produto Pai como fallback quando a variante não possuir imagens próprias.
- **FR-007**: A vitrine MUST exibir listagem de produtos ativos com paginação, filtragem por categoria e filtragem por atributos de suas variantes ativas, exibindo o preço resumido pelo menor preço efetivo ativo ("A partir de R$ X" quando houver variação de preço, ou "R$ X" quando uniforme).
- **FR-008**: A página do produto MUST iniciar sem atributos pré-selecionados quando houver múltiplas combinações (pré-selecionando automaticamente apenas produtos de variante única) e atualizar dinamicamente preço, preço promocional, imagens, código SKU e estado de disponibilidade à medida que o comprador seleciona os valores de cada atributo.
- **FR-009**: A página do produto MUST indicar visualmente combinações de atributos que não existem ou pertencem a variantes inativas.
- **FR-010**: Todos os slugs de produtos e categorias MUST ser únicos e validados para composição de URLs amigáveis.
- **FR-011**: Os seletores de atributos e amostras de cor na página do produto MUST ser operáveis via teclado, possuir rótulos textuais acessíveis (especialmente quando exibidos apenas como amostra visual de cor) e expor semanticamente os estados de selecionado e indisponível para tecnologias assistivas.

### Key Entities *(include if feature involves data)*

- **Category**: Agrupamento hierárquico de produtos (nome, slug único, descrição opcional, referência opcional para categoria pai, status ativo/inativo).
- **Attribute**: Característica variável de um produto (nome, slug único, tipo de exibição como texto ou amostra de cor).
- **AttributeValue**: Opção concreta de um atributo (valor exibido, código opcional como hexadecimal de cor, vínculo com Attribute).
- **Product**: Entidade pai do catálogo (título, slug único, descrição, status rascunho/ativo/arquivado, vínculo com categoria, imagens padrão).
- **ProductVariant**: Unidade vendável concreta / SKU (código SKU único, preço regular, preço promocional opcional, peso, altura, largura, comprimento, status ativo/inativo, imagens específicas opcionais, conjunto de AttributeValues que a definem).
- **ProductImage**: Mídia associada ao produto pai ou a uma variante específica (URL, texto alternativo, ordem de exibição, flag de imagem principal).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Compradores conseguem localizar um produto por categoria ou filtro de atributo e selecionar a variante exata desejada em menos de 30 segundos na vitrine.
- **SC-002**: 100% das combinações inválidas ou inativas de atributos são sinalizadas antes da tentativa de compra, eliminando seleções ambíguas de SKU.
- **SC-003**: A troca de seleção de variante na página do produto reflete preço, imagem e disponibilidade em menos de 200ms após o clique do usuário.
- **SC-004**: O catálogo rejeita 100% das tentativas de criar SKUs duplicados, combinações de atributos duplicadas no mesmo produto ou preços promocionais inválidos.

## Assumptions

- **Produto simples vs. variável**: Todo produto possui ao menos uma variante (SKU). Um "produto simples" é tratado uniformemente como um Produto Pai com uma única `ProductVariant` padrão sem atributos obrigatórios, evitando lógica duplicada no carrinho, estoque e checkout.
- **Moeda padrão**: Todos os valores monetários são expressos em Real Brasileiro (BRL) e armazenados com precisão exata (centavos) para evitar erros de arredondamento.
- **Escopo de estoque nesta spec**: O controle quantitativo de saldo em estoque, reserva e baixa transacional será tratado na **Spec 002 (Estoque & Movimentações)**; na Spec 001 a disponibilidade na página do produto baseia-se no status ativo/inativo da variante (com ponto de extensão pronto para acoplar o saldo da Spec 002).
- **Escopo de interface administrativa**: A gestão visual completa de produtos no `/admin` será entregue na **Spec 008**; na Spec 001 o catálogo contará com camada de domínio/serviços, endpoints/ações validados e seed inicial de produtos variáveis para uso imediato na vitrine.
