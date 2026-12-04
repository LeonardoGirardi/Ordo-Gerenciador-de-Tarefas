# Everything here runs in Docker: no Node, npm or Postgres needed on the host.

COMPOSE      := docker compose
COMPOSE_DEV  := docker compose -f compose.yaml -f compose.dev.yaml
COMPOSE_TEST := docker compose -f compose.test.yaml

.DEFAULT_GOAL := help
.PHONY: help setup up down stop logs ps restart dev test test-backend test-frontend lint build migrate psql shell-backend reset

help: ## Show this help
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

setup: ## Create .env with freshly generated secrets (never overwrites an existing one)
	@if [ -f .env ]; then \
		echo ".env already exists; leaving it untouched."; \
	else \
		cp .env.example .env; \
		sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$$(openssl rand -hex 24)|" .env; \
		sed -i "s|^JWT_ACCESS_SECRET=.*|JWT_ACCESS_SECRET=$$(openssl rand -hex 48)|" .env; \
		sed -i "s|^JWT_REFRESH_SECRET=.*|JWT_REFRESH_SECRET=$$(openssl rand -hex 48)|" .env; \
		echo ".env created with random secrets."; \
	fi

up: ## Build and start the production-like stack (http://localhost:8080)
	$(COMPOSE) up -d --build --wait

stop: ## Stop the stack, keeping the database volume
	$(COMPOSE) down

reset: ## Stop the stack and discard the database volume
	$(COMPOSE) down --volumes

logs: ## Follow logs from every service
	$(COMPOSE) logs -f

ps: ## Show container status
	$(COMPOSE) ps

restart: ## Rebuild and restart the stack
	$(COMPOSE) up -d --build --force-recreate --wait

dev: ## Start with hot reload (frontend :4200, backend :3000)
	$(COMPOSE_DEV) up --build

test: test-backend test-frontend ## Run every test suite

test-backend: ## Run the API integration tests against a throwaway database
	$(COMPOSE_TEST) run --rm --build backend-test
	$(COMPOSE_TEST) down --volumes

test-frontend: ## Run the Angular unit tests in headless Chrome
	$(COMPOSE_TEST) run --rm --build frontend-test

lint: ## Lint and typecheck both halves
	$(COMPOSE_TEST) run --rm --build --entrypoint sh backend-test -c "npm run lint && npm run typecheck"
	$(COMPOSE_TEST) run --rm --build --entrypoint sh frontend-test -c "npm run lint"
	$(COMPOSE_TEST) down --volumes

build: ## Build both production images without starting anything
	$(COMPOSE) build

migrate: ## Apply pending migrations against the running stack
	$(COMPOSE) exec backend node dist/db/migrate.js

psql: ## Open a psql shell on the running database
	$(COMPOSE) exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

shell-backend: ## Open a shell in the backend container
	$(COMPOSE) exec backend sh
