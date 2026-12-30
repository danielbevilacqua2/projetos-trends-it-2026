# Plano de Teste — SpaceHub

- **ID do Plano:** `PT-SPACEHUB-v1.0`
- **Versão da Spec (`requirements.md` / `design.md` / `tasks.md`):** `v1.0` (`specs/space-hub/`)
- **Objetivo:** Validar a aderência completa da plataforma SpaceHub aos requisitos funcionais (`RF-001` a `RF-005`), requisitos não funcionais (`RNF-001` a `RNF-004`), requisitos inversos (`RI-001` a `RI-005`) e empacotamento de produção com Docker.

---

## 1. Escopo

### Recursos a Serem Testados
- **RF-001:** Cadastro, login, logout, `/api/auth/me`, normalização de e-mail, emissão/verificação de JWT com `role` (`HOST` | `GUEST`), bloqueio `401` e `403`.
- **RF-002:** CRUD completo de espaços no Painel do Anfitrião (`HOST`) com upload real de imagem (`JPG`/`PNG`/`WEBP`, até 2MB) e proteção de propriedade.
- **RF-003:** Busca dinâmica por localização, comodidades e disponibilidade real por intervalo de datas (`checkIn`/`checkOut`) diretamente em SQL.
- **RF-004:** Motor de reserva atômica com transação `BEGIN IMMEDIATE`, cálculo `noites × preço_por_noite`, status `CONFIRMED` (`201`) e bloqueio `409 Conflict` em conflito/concorrência.
- **RF-005:** Painel do Hóspede com separação entre Reservas Ativas e Histórico, além de cancelamento de reservas futuras liberando datas.
- **RNF-001 a RNF-004:** Arquitetura em camadas, SQLite com `PRAGMA foreign_keys = ON`, `scrypt` + JWT, validação MIME + *magic bytes*, middleware global de erros, responsividade e empacotamento Docker multi-stage non-root.
- **RI-001 a RI-005:** Zero overbooking sob concorrência, zero IDOR/quebra de papel, zero exposição de `password_hash`/`.env`, zero dados hardcoded/`localStorage` para catálogo/reservas, zero SQL Injection e zero upload inseguro.

### Recursos a Não Serem Testados (com Justificativa)
- Gateway de pagamento real (cartão/Pix), chat em tempo real, avaliações/estrelas e login social (OAuth) — explicitamente declarados fora de escopo em `requirements.md`.
- Teste de carga distribuído em múltiplos nós — fora do escopo desta entrega (concorrência transacional local validada via `Promise.all` em integração).

---

## 2. Estratégia e Níveis

| Nível / Tipo | Técnica | Ferramenta | Critério de Cobertura |
|---|---|---|---|
| Unidade | Caixa Branca | `Vitest` (`security.unit.test.ts`) | Hash `scrypt`, JWT, validação de imagem (*magic bytes*, MIME, tamanho) e cálculo de datas/noites |
| Integração (API + SQLite) | Caixa Cinza (`:memory:` + temp dir) | `Vitest` + `Supertest` (`api.integration.test.ts`) | 100% dos endpoints, RBAC, anti-IDOR, SQLi, upload multipart e concorrência `BEGIN IMMEDIATE` |
| Funcional / UI | Caixa Preta (50/50) | `Vitest` + `React Testing Library` (`App.test.tsx`) | Busca dinâmica, cadastro com papel `HOST`, separação Ativas vs. Histórico |
| Regressão / Fumaça / Build | Automatizada | `npm test`, `npm run build`, `docker compose config` | 100% de passagem sem erros de tipo, build ou YAML |

---

## 3. Critérios de Controle

- **Entrada:** Specs `requirements.md`, `design.md` e `tasks.md` aprovadas; dependências instaladas; ambiente isolado de teste (`:memory:` SQLite e diretório temporário de uploads).
- **Saída (Conclusão):** 100% dos CTs executados e aprovados, 0 defeitos `Críticos` ou `Alto Risco` abertos, build de produção e `docker compose config` validados.
- **Suspensão:** Falha no `tsc --noEmit`, erro de build do Vite ou falha bloqueadora no *Smoke Test*.
- **Retomada:** Correção aplicada seguida de reexecução completa de `npm test` e `npm run build`.

---

## 4. Ambiente, Massa de Dados e Riscos

- **Ambiente:** Windows 11, Node.js `v26.15.1` (`node:sqlite` nativo), npm `11.21.3`, Vitest `3.2.7`, Vite `6.4.6`, Docker Compose CLI.
- **Massa de Dados:** Usuários `HOST` e `GUEST` com e-mails variados (incluindo maiúsculas/espaços para testar normalização), buffers binários válidos (`PNG`, `JPEG`, `WEBP`), arquivos falsificados (`#!/bin/bash` e `MZ` disfarçados de imagem), payload > 2MB (`2MB + 1KB`), datas futuras, adjacentes, sobrepostas e passadas, e payload de SQL Injection (`' OR '1'='1`).
- **Riscos e Contingências:** Ausência de daemon Docker ativo no host para build de imagens em tempo real → mitigado validando estaticamente `docker compose config --quiet` (exit code 0) e revisando instruções multi-stage/non-root dos `Dockerfile`s.
