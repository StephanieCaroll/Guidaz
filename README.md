# 🚗 Guidaz (Front-end Mobile App)

![GitHub repo size](https://img.shields.io/github/repo-size/StephanieCaroll/Guidaz?style=for-the-badge)
![GitHub forks](https://img.shields.io/github/forks/StephanieCaroll/Guidaz?style=for-the-badge)
![GitHub issues](https://img.shields.io/github/issues/StephanieCaroll/Guidaz?style=for-the-badge)
![GitHub pull requests](https://img.shields.io/github/issues-pr/StephanieCaroll/Guidaz?style=for-the-badge)
![Ionic](https://img.shields.io/badge/Ionic-3880FF?style=for-the-badge&logo=ionic&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)

<img src="src/assets/homeGuidaz.png" alt="Guidaz" width="1200">

> **A Plataforma Guidaz** é um aplicativo mobile focado na centralização da gestão de instrutores autônomos de direção e na jornada de aprendizagem de alunos. Desenvolvido com arquitetura moderna em **Angular** e **Ionic** (Standalone Components) e foco em usabilidade *mobile-first*, opera integrado à API REST em **Spring Boot**[cite: 1].

---

## 📂 Repositórios do Projeto

O ecossistema da Guidaz é dividido em dois repositórios integrados:

- 📱 **Front-end (Mobile App):** [StephanieCaroll/Guidaz](https://github.com/StephanieCaroll/Guidaz)
- ⚙️ **Back-end (API REST Spring Boot):** [StephanieCaroll/guidaz-backend](https://github.com/StephanieCaroll/guidaz-backend)

---

## ✨ Sobre o Projeto

O projeto resolve a fragmentação na rotina dos instrutores autônomos — que costumam depender de planilhas, anotações manuais e mensagens desconectadas — e oferece aos alunos autonomia total para encontrar instrutores, contratar pacotes e gerenciar suas aulas. A Guidaz integra toda a jornada (**busca → contratação via Pix → agendamento → execução da aula → avaliação**) em um único hub[cite: 1].

### Principais Tecnologias e Arquitetura
- **Frameworks:** Angular + Ionic Framework.
- **Arquitetura:** Modularizada por domínio e perfil de acesso (`auth`, `aluno`, `instrutor`, `perfil`, `notificacoes`), com componentes reutilizáveis (`shared`), `guards` de autenticação e `interceptors` HTTP (token JWT, tratamento global de erros e estado de carregamento).
- **Estilização:** SCSS customizado por página/componente com suporte a temas (`variables.scss`, `auth.scss` e `dark-overrides.scss`).
- **Recursos Inteligentes:** Leitura e parser de documentos/comprovantes (`OcrService` e `DocumentoParserService`), máscaras de entrada e geração/validação de fluxo Pix[cite: 1].

---

## 🚀 Funcionalidades Implementadas

### 🔐 Autenticação & Conta
- ✅ **Splash, Login e Recuperação de Senha** (`pages/auth`).
- ✅ **Cadastro Segmentado:** Fluxos dedicados para **Aluno** e **Instrutor** (incluindo envio/validação de documentos como CNH e credenciais).
- ✅ **Perfil & Configurações:** Edição de dados pessoais, veículo/categorias (instrutor) e preferências da conta (`pages/perfil`).
- ✅ **Central de Notificações:** Alertas em tempo real sobre pedidos de pacotes, aprovações de pagamento e status das aulas (`pages/notificacoes`)[cite: 1].

### 👨‍🎓 Jornada do Aluno (`pages/aluno`)
- ✅ **Descoberta de Instrutores:** Listagem com busca, filtros dinâmicos e visualização completa do perfil do instrutor (veículo, categorias, bio, avaliações e disponibilidade).
- ✅ **Contratação de Pacotes & Checkout Pix:** Escolha de pacotes de aulas, geração de pagamento Pix e envio de comprovante (`pacotes`, `pagamento-pix`, `comprovante-pix`, `meus-pedidos`).
- ✅ **Agendamento & Calendário:** Consulta de *slots* livres e reserva autônoma de horários (`agendamento-aulas`, `calendario-aulas`).
- ✅ **Acompanhamento & Avaliação:** Detalhes da aula agendada, histórico completo, painel de progresso/saldo de horas e avaliação pós-aula de 1 a 5 estrelas (`detalhe-aula`, `historico-aula`, `progresso-aluno`)[cite: 1].

### 🚗 Jornada do Instrutor (`pages/instrutor`)
- ✅ **Dashboard Operacional:** Resumo de próximas aulas, conclusão de aulas realizadas e indicadores rápidos (`home-instrutor`).
- ✅ **Agenda & Disponibilidade:** Configuração de horários de atendimento e bloqueio pontual de datas/turnos (`agenda-disponibilidade`).
- ✅ **Gestão de Pedidos & Pagamentos:** Conferência de comprovantes Pix enviados pelos alunos com aprovação ou rejeição de pacotes (`pedidos-pacote`).
- ✅ **Gestão de Alunos & Métricas:** Acompanhamento da carteira de alunos, histórico por aluno, progresso e painel de avaliações recebidas (`gestao-alunos`, `aluno-aulas`, `progresso-instrutor`, `avaliacoes`)[cite: 1].

---

## 🗂️ Estrutura de Pastas (`src/app`)

```text
src/app/
├── core/
│   ├── animations/     # Animações de transição de rota
│   ├── components/     # Componentes estruturais (ex: histórico de aulas)
│   ├── guards/         # Proteção de rotas autenticadas (auth.guard.ts)
│   ├── interceptors/   # Injeção de JWT e tratamento global de erros HTTP
│   ├── models/         # Tipagens e interfaces (Usuário, Aula, PedidoPacote, Documento)
│   ├── services/       # Integração com a API REST, Auth, OCR, Pix, Notificações e Toast
│   └── utils/          # Máscaras, storage de token e utilitários de Pix
├── pages/
│   ├── aluno/          # Telas exclusivas do perfil Aluno
│   ├── auth/           # Splash, Login, Cadastro (Aluno/Instrutor) e Esqueci Senha
│   ├── instrutor/      # Telas exclusivas do perfil Instrutor
│   ├── notificacoes/   # Central de notificações
│   └── perfil/         # Gestão de perfil e documentos
└── shared/
    └── components/     # Barra de navegação inferior (bottom-nav) e dados pessoais
```

## 💻 Pré-requisitos

Antes de começar, verifique se você possui instalado em sua máquina:
- **Node.js** (`v22.22.3` ou superior) e **npm**.
- **Ionic CLI** instalado globalmente:
```bash
  npm install -g @ionic/cli
```
- Editor de código (recomendado: **VS Code**).
- **Back-end (`guidaz-backend`)** em execução localmente na porta `8080` (`http://localhost:8080`)[cite: 1].

---

## 🚀 Instalando e Rodando o Projeto

Para instalar e rodar o projeto front-end, siga estas etapas:

```bash
# Clone o repositório
git clone https://github.com/StephanieCaroll/Guidaz

# Entre no diretório
cd Guidaz

# Instale as dependências
npm install
```

## ☕ Usando a Guidaz
Para iniciar o aplicativo no navegador (ambiente de desenvolvimento simulando mobile), execute:
```bash
ionic serve
```
Acesse `http://localhost:8100` no seu navegador.

---

## 🔌 Documentação da API & Exemplos para o Postman

Como o front-end depende do back-end para persistência e regras de negócio, certifique-se de que a API está rodando (`http://localhost:8080/api`). Abaixo estão os principais endpoints para testes no **Postman**:

### 👨‍🎓 Alunos (`/api/alunos`)
- **Cadastrar Aluno**
  - `POST` `http://localhost:8080/api/alunos/cadastrar`
  - *Exemplo de Body (JSON):*
    ```json
    {
      "nome": "João da Silva",
      "email": "joao@email.com",
      "senha": "senha123",
      "telefone": "11988887777"
    }
    ```
- **Listar Todos os Alunos**
  - `GET` `http://localhost:8080/api/alunos`
- **Atualizar Aluno**
  - `PUT` `http://localhost:8080/api/alunos/{id}`
- **Deletar Aluno**
  - `DELETE` `http://localhost:8080/api/alunos/{id}`

### 🚗 Instrutores (`/api/instrutores`)
- **Cadastrar Instrutor**
  - `POST` `http://localhost:8080/api/instrutores/cadastrar`
  - *Exemplo de Body (JSON):*
    ```json
    {
      "nome": "Carlos Direção",
      "email": "carlos.instrutor@email.com",
      "senha": "senha456",
      "cnh": "12345678900"
    }
    ```
- **Listar Todos os Instrutores**
  - `GET` `http://localhost:8080/api/instrutores`
- **Atualizar Instrutor**
  - `PUT` `http://localhost:8080/api/instrutores/{id}`
- **Deletar Instrutor**
  - `DELETE` `http://localhost:8080/api/instrutores/{id}`

---

## 👥 Equipe e Divisão de Tarefas

Abaixo estão os membros responsáveis pelo desenvolvimento do MVP e suas respectivas áreas de atuação na plataforma:

| Desenvolvedor(a) | Responsabilidade Principal no Código (MVP) |
| :--- | :--- |
| **Stephanie Caroline** | **UX/UI & Autenticação:** Implementação do Design System do Figma, componentização global, rotas iniciais e telas de Login/Cadastro (`pages/auth`). |
| **Ariely Lopes** | **Disponibilidade:** Lógica da tela de `agenda-disponibilidade` do Instrutor, permitindo bloquear horários e gerar os *slots* livres. |
| **Lucas Gabriel** | **Gestão de Alunos:** Estruturação da tela de `gestao-alunos` do Instrutor, incluindo vinculação de pacotes e listagem da base de estudantes. |
| **Anthony Gabriel** | **Agendamento Aluno:** Lógica da tela `agendamento-aulas`, permitindo ao aluno buscar *slots* livres e realizar reservas na agenda do instrutor. |
| **Carlos Gabriel** | **Checkout & Pix:** Lógica das telas `pacotes` e `pagamento-pix`, implementando fluxo de upload/conferência de comprovante Pix. |
| **Gabriel Pacheco** | **Saldo e Histórico:** Lógica das telas `saldo-aulas` e `historico-avaliacoes`, calculando horas contratadas vs. pendentes e sistema de 1 a 5 estrelas. |

---

## 👥 Colaboradores
Agradecemos às seguintes pessoas que contribuíram para este projeto:

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/anthonygg081" title="ANTHONY GABRIEL RODRIGUES DA SILVA">
        <img src="https://github.com/anthonygg081.png" width="100px;" alt="Foto do Anthony"/><br>
        <sub><b>Anthony Gabriel Rodrigues da Silva</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/arielyllopes" title="ARIELY LOPES BARBOSA">
        <img src="https://github.com/arielyllopes.png" width="100px;" alt="Foto da Ariely"/><br>
        <sub><b>Ariely Lopes Barbosa</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/carlos-gds" title="CARLOS GABRIEL DAMASCENA DA SILVA">
        <img src="https://github.com/carlos-gds.png" width="100px;" alt="Foto do Carlos"/><br>
        <sub><b>Carlos Gabriel Damascena da Silva</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/gabrielJv-p" title="GABRIEL PACHECO FRANÇA FERREIRA">
        <img src="https://github.com/gabrielJv-p.png" width="100px;" alt="Foto do gabriel"/><br>
        <sub><b>Gabriel Pacheco França Ferreira</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/lucasand-dev1" title="Lucas Gabriel Santos">
        <img src="https://github.com/lucasand-dev1.png" width="100px;" alt="Foto do Lucas"/><br>
        <sub><b>Lucas Gabriel Santos de Andrade</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/StephanieCaroll" title="Stephanie Caroline">
        <img src="https://github.com/StephanieCaroll.png" width="100px;" alt="Foto da Stephanie"/><br>
        <sub><b>Stephanie Caroline</b></sub>
      </a>
    </td>
  </tr>
</table>

---

## 📫 Contribuindo para a Guidaz

Para contribuir com o projeto, siga estas etapas:

1. Bifurque este repositório.
2. Crie um branch:  
   ```bash
   git checkout -b minha-feature
   ```
3. Faça suas alterações e confirme-as:  
   ```bash
   git commit -m 'feat: nova funcionalidade'
   ```
4. Envie para o branch original:  
   ```bash
   git push origin minha-feature
   ```
5. Crie a solicitação de pull.

---

## 🤝 Contribuições

Sinta-se à vontade para contribuir com este projeto!

💡 Sugira novas funcionalidades e melhorias.  
🐛 Relate bugs ou problemas encontrados.  
📚 Compartilhe recursos ou ideias para o design.
