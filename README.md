# Capit@l Humano — Plataforma de Evaluación de Perfiles TIC

> **Cátedra:** Desarrollo de Software (DESO) 2026 — Ingeniería en Sistemas de Información, UTN Facultad Regional Santa Fe  
> **Equipo:** Grupo 3 

Sistema web para gestionar el proceso de evaluación por competencias de candidatos TIC de la consultora **Capit@l Humano**: autenticación dual (Consultor/Candidato), importación masiva de candidatos vía CSV, catálogo estructural (competencias, factores, puestos, escalas de respuesta y banco de preguntas con ponderaciones), generación aleatoria de evaluaciones con exportación de claves a Excel (`.xls`), wizard interactivo sin retroceso con cálculo automático de puntajes, proceso de vencimientos y emisión del Orden de Mérito imprimible.

---

## Tabla de Contenidos

1. [Arquitectura y Patrones de Diseño](#1-arquitectura-y-patrones-de-diseño)
2. [Stack Tecnológico](#2-stack-tecnológico)
3. [Estructura del Repositorio](#3-estructura-del-repositorio)
4. [Requisitos Previos](#4-requisitos-previos)
5. [Puesta en Marcha Local (BD, Backend y Frontend)](#5-puesta-en-marcha-local-bd-backend-y-frontend)
6. [Datos de Prueba Precargados (`seed.sql`)](#6-datos-de-prueba-precargados-seedsql)
7. [Pruebas Unitarias y Cobertura JaCoCo](#7-pruebas-unitarias-y-cobertura-jacoco)
8. [Endpoints de la API por Caso de Uso y Ejemplos](#8-endpoints-de-la-api-por-caso-de-uso-y-ejemplos)
9. [Rutas del Frontend](#9-rutas-del-frontend)
10. [Diagramas de Diseño (Clases y Secuencia)](#10-diagramas-de-diseño-clases-y-secuencia)

---

## 1. Arquitectura y Patrones de Diseño

El backend sigue una **Arquitectura Hexagonal Pragmática (Puertos y Adaptadores)** dividida en tres capas:

* **`domain/`**: Entidades JPA, enumeraciones, excepciones de negocio y patrones GoF puros.
* **`application/`**: Puertos de entrada (`ports/in`), puertos de salida DAO e integración (`ports/out`), DTOs y servicios cohesivos (`service`). Ningún servicio inyecta repositorios de Spring Data directamente: toda persistencia pasa por las 7 interfaces DAO (`CandidatoDAO`, `PuestoDAO`, `CompetenciaDAO`, `PreguntaDAO`, `EvaluacionDAO`, `ConfiguracionDAO`, `AuditoriaDAO`).
* **`infrastructure/`**: Controladores REST (`adapters/in/web`) + `GlobalExceptionHandler`, implementaciones DAO sobre Spring Data JPA (`adapters/out/persistence`), adaptadores externos CSV/Excel/LDAP (`adapters/out/external`) y configuraciones CORS/Swagger (`config`).

### Patrones de Diseño Implementados

| Patrón | Rol / Clases Principales | Caso de Uso |
| :--- | :--- | :--- |
| **DAO (Data Access Object)** | 7 interfaces en `application/ports/out/persistence/` e implementaciones `*DAOImpl` en `infrastructure/adapters/out/persistence/dao/` | Transversal |
| **Strategy** | `EstrategiaAutenticacion`, `AutenticacionConsultorLDAP`, `AutenticacionCandidatoClave`, `ManejadorAutenticacion` | CU 01 |
| **Adapter** | `AdaptadorLDAP`, `AdaptadorImportacionCSV`, `AdaptadorExportacionClavesExcel` | CU 01, CU 06, CU 25 |
| **Observer + Template Method** | `SujetoAuditable`, `ObservadorAuditoria`, `RegistradorAuditoria`, `RegistroAuditoria` | CU 23 (y bajas lógicas) |
| **Prototype + Builder + Factory Method** | `PlantillaCuestionario`, `ConstructorCuestionario`, `FabricaCuestionarios` | CU 25 |
| **State** | `EstadoCuestionario`, `EstadoActivo`, `EstadoEnProceso`, `EstadoCompleto`, `EstadoIncompleto`, `EstadoSinContestar` | CU 26, CU 32 |

---

## 2. Stack Tecnológico

* **Backend (`/api`):** Java 25, Spring Boot 4.1.2, Spring MVC, Spring Data JPA (Hibernate 7), Bean Validation, PostgreSQL Driver, Apache POI 5.4.0 (`.xls`), Springdoc OpenAPI 2.8.5 (Swagger UI), Lombok.
* **Testing y Calidad:** JUnit 5, Mockito, AssertJ, JaCoCo `0.8.14`.
* **Base de Datos:** PostgreSQL 16+ (probado en PostgreSQL 18).
* **Frontend (`/frontend`):** Next.js 16.5.1 (App Router + Turbopack), React 19, TypeScript 5, Tailwind CSS v4, Lucide Icons, `pnpm`.

---

## 3. Estructura del Repositorio

```text
tp-capital-humano-2026/
├── api/                          # Backend Spring Boot + scripts SQL
│   ├── schema.sql                # Creación de las 19 tablas y constraints
│   ├── seed.sql                  # Datos iniciales para probar todos los CUs
│   ├── reset-db.sql              # Drop + recreación + seed en un solo paso
│   ├── pom.xml                   # Dependencias Maven y plugin JaCoCo
│   └── src/
│       ├── main/java/com/grupo_3/tp_capital_humano/
│       └── test/java/com/grupo_3/tp_capital_humano/
├── frontend/                     # Aplicación web Next.js (App Router)
│   ├── app/                      # Páginas de los casos de uso
│   ├── components/               # AppShell, Navbar y componentes UI
│   ├── features/                 # Módulos por dominio (servicios, tipos, componentes)
│   └── lib/                      # Cliente HTTP (api.ts) y manejo de sesión
├── docs/                         # Enunciado y diagramas de entrega
│   └── diagramas/                # Diagrama de clases y 5 diagramas de secuencia (.svg + .puml)
└── README.md
```

---

## 4. Requisitos Previos

* **JDK 25** instalado y en el `PATH` (`java -version`).
* **PostgreSQL 16+** instalado localmente (con `psql`) **o Docker** para levantar el contenedor de base de datos.
* **Node.js 20+** y **pnpm** (`corepack enable` o `npm install -g pnpm`).

---

## 5. Puesta en Marcha Local (BD, Backend y Frontend)

### Paso 1: Clonar el repositorio

```bash
git clone https://github.com/tomasGiupponi/tp-capital-humano-2026.git
cd tp-capital-humano-2026
```

### Paso 2: Base de Datos PostgreSQL y carga de `schema.sql` / `seed.sql`

#### Opción A — PostgreSQL instalado localmente

1. Crear la base de datos `capital_humano` (si aún no existe):
   ```bash
   psql -U postgres -c "CREATE DATABASE capital_humano;"
   ```
2. Crear tablas y cargar todos los datos de prueba en un solo comando desde la raíz del repositorio:
   ```bash
   psql -U postgres -d capital_humano -v ON_ERROR_STOP=1 -f api/reset-db.sql
   ```
   *(Alternativamente, si la BD está vacía, se pueden ejecutar por separado `psql -U postgres -d capital_humano -f api/schema.sql` y luego `psql -U postgres -d capital_humano -f api/seed.sql`.)*

#### Opción B — PostgreSQL con Docker

```bash
docker run --name capital-humano-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=capital_humano \
  -p 5432:5432 -d postgres:16
```

Luego completar la base copiando o redirigiendo los scripts:

```bash
docker exec -i capital-humano-pg psql -U postgres -d capital_humano -v ON_ERROR_STOP=1 < api/schema.sql
docker exec -i capital-humano-pg psql -U postgres -d capital_humano -v ON_ERROR_STOP=1 < api/seed.sql
```

### Paso 3: Configurar credenciales locales del Backend (opcional)

Por defecto, `api/src/main/resources/application.properties` se conecta a:

* **URL:** `jdbc:postgresql://localhost:5432/capital_humano`
* **Usuario:** `postgres`
* **Contraseña:** `postgres`

Si tu instalación local usa otras credenciales, podés copiar la plantilla (el archivo `application-local.properties` está ignorado por `.gitignore`):

```bash
cp api/src/main/resources/application-local.properties.example api/src/main/resources/application-local.properties
```

y editar `spring.datasource.url`, `spring.datasource.username` y `spring.datasource.password` (o exportar las variables de entorno `DB_URL`, `DB_USER`, `DB_PASSWORD`).

### Paso 4: Ejecutar el Backend (`http://localhost:8080`)

* **Windows (PowerShell):**
  ```powershell
  cd api
  .\mvnw.cmd spring-boot:run
  ```
* **Linux / macOS:**
  ```bash
  cd api
  ./mvnw spring-boot:run
  ```

Una vez iniciado el backend:
* **API Base URL:** `http://localhost:8080`
* **Swagger UI (documentación interactiva):** `http://localhost:8080/swagger-ui.html`
* **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`

### Paso 5: Ejecutar el Frontend (`http://localhost:3000`)

En otra terminal desde la raíz del repositorio:

```bash
cd frontend
pnpm install
pnpm dev
```

> Si el backend corre en otro host/puerto, definir la variable `NEXT_PUBLIC_API_URL` en `frontend/.env.local` (por defecto apunta a `http://localhost:8080`).

---

## 6. Datos de Prueba Precargados (`seed.sql`)

El script `api/seed.sql` deja listos todos los escenarios para probar cada CU sin carga manual previa:

### Consultores (CU 01 — Perfil Consultor)

| Usuario | Contraseña | Nombre |
| :--- | :--- | :--- |
| `admin` *(o `ADMIN`)* | `admin123` | Carlos Gómez |
| `consultor1` *(o `CONSULTOR1`)* | `cons1234` | Laura Martínez |

### Candidatos y Cuestionarios de Prueba (CU 01, CU 25, CU 26, CU 28, CU 32)

| Nro | Candidato | Documento | Clave | Estado Inicial | Escenario de Prueba |
| :-: | :--- | :--- | :---: | :--- | :--- |
| `1001`–`1005`, `1012` | Varios | Ver `seed.sql` | *(sin activo)* | Libres / Históricos | Habilitados para crear una nueva evaluación en **CU 25** |
| `1006` | Fernández, Sofía | `DNI 44555666` | `ACTIVO01` | `ACTIVO` | Primer ingreso y resolución completa del wizard (**CU 01 + CU 26**) |
| `1009` | Sánchez, Mateo | `DNI 45123456` | `PROCES01` | `EN_PROCESO` | Reingreso al bloque 2 (bloque 1 ya respondido, **CU 26**) |
| `1010` | Díaz, Camila | `DNI 43987654` | `ULTIMO01` | `EN_PROCESO` | Último bloque pendiente para probar cierre y cálculo de puntajes |
| `1008` | Romero, Valentina | `DNI 41999888` | `MAXACC01` | `EN_PROCESO` (3/3) | Bloqueo automático por exceso de accesos → pasa a `INCOMPLETO` |
| `1007` | Pérez, Juan Ignacio | `DNI 42111222` | `VENCID01` | `ACTIVO` (vencido) | Proceso batch **CU 32** → pasa a `SIN_CONTESTAR` |
| `1011` | López, Agustín | `DNI 40555444` | `TARDE001` | `EN_PROCESO` (vencido) | Proceso batch **CU 32** → pasa a `INCOMPLETO` |

### Catálogo Base

* **Puestos:** `PUE-DEV-JR` (con 2 evaluaciones precargadas para **CU 28**: 1° `1002` con `6.00`, 2° `1001` con `4.875`, No aprobado `1003`), `PUE-TL-SR` (evaluable, sin evaluaciones aún) y `PUE-NO-EVAL` (vinculado a `COMP-04`, que tiene solo 1 pregunta activa para probar el rechazo de **CU 25**).
* **Opciones de Respuesta:** `OPC-FREC` (*Escala de Frecuencia*, 4 niveles) y `OPC-ACUE` (*Escala de Acuerdo*, 4 niveles).
* **Preguntas:** 13 preguntas activas con ponderaciones sumando `10.00` + 1 pregunta inactiva (`30000000-0000-0000-0000-000000000014`) para validar filtros.

---

## 7. Pruebas Unitarias y Cobertura JaCoCo

### Ejecutar toda la suite + reporte de cobertura JaCoCo

*(Requiere PostgreSQL local activo para `TpCapitalHumanoApplicationTests`)*

```powershell
# Windows (PowerShell)
cd api
.\mvnw.cmd clean test jacoco:report
```

```bash
# Linux / macOS
cd api
./mvnw clean test jacoco:report
```

*(Para correr únicamente los tests unitarios con Mockito sin requerir PostgreSQL encendido:)*

```bash
cd api
./mvnw test -Dtest="*Test" jacoco:report
```

### Consultar el Reporte JaCoCo

Abrir en cualquier navegador:

```text
api/target/site/jacoco/index.html
```

### Resultados Auditados (94 tests aprobados, 0 fallos)

Todas las clases de la capa de servicio superan ampliamente el requisito mínimo de **80% de cobertura**:

| Clase | Líneas | Instrucciones | Ramas |
| :--- | :---: | :---: | :---: |
| `ManejadorAutenticacion` | **100.0%** | **100.0%** | **100.0%** |
| `GestionCandidatosServiceImpl` | **100.0%** | **100.0%** | **100.0%** |
| `RegistradorAuditoria` | **100.0%** | **100.0%** | **100.0%** |
| `ControladorFinalizarCuestionarios` | **100.0%** | **100.0%** | 70.0% |
| `OrdenMeritoServiceImpl` | **99.6%** | **99.9%** | **98.9%** |
| `GestionEstructuraServiceImpl` | **99.1%** | **98.5%** | **83.3%** |
| `EvaluacionCandidatosServiceImpl` | **99.1%** | **99.4%** | **82.1%** |
| `GestionCuestionariosServiceImpl` | **96.1%** | **94.2%** | 67.6% |
| `GestionPreguntasServiceImpl` | **96.0%** | **94.8%** | 72.4% |
| `GestionOpcionesServiceImpl` | **95.1%** | **91.7%** | 64.5% |
| `AdaptadorLDAP` / `Autenticacion*` | **100.0%** | **100.0%** | **100.0%** |
| `AdaptadorExportacionClavesExcel` | **97.9%** | **96.5%** | **82.1%** |
| `AdaptadorImportacionCSV` | **97.1%** | **95.1%** | **82.1%** |

### Validación de Frontend

```bash
cd frontend
pnpm exec tsc --noEmit
pnpm lint
pnpm build
```

---

## 8. Endpoints de la API por Caso de Uso y Ejemplos

Todos los endpoints están también documentados e interactivos en **`http://localhost:8080/swagger-ui.html`**.

### Resumen de Endpoints

| CU | Descripción | Método y Ruta |
| :---: | :--- | :--- |
| **CU 01** | Autenticar Consultor o Candidato | `POST /api/auth/login` |
| **CU 06** | Importar candidatos desde CSV (`;`) | `POST /api/candidatos/importar` |
| **CU 06** | Listar candidatos activos con filtros | `GET /api/candidatos` |
| **CU 08** | Listar puestos activos / Detalle por código | `GET /api/puestos`, `GET /api/puestos/{codigo}` |
| **CU 09** | Dar de alta puesto con competencias | `POST /api/puestos` |
| **CU 12** | Listar competencias activas | `GET /api/competencias` |
| **CU 13** | Dar de alta competencia | `POST /api/competencias` |
| **CU 16** | Listar factores (por competencia o filtros) | `GET /api/competencias/{codigo}/factores`, `GET /api/factores` |
| **CU 17** | Dar de alta factor | `POST /api/factores` |
| **CU 24** | Buscar opciones de respuesta | `GET /api/opciones-respuesta` |
| **CU 29** | Dar de alta opción de respuesta | `POST /api/opciones-respuesta` |
| **CU 20** | Buscar preguntas paginadas / Detalle por ID | `GET /api/preguntas`, `GET /api/preguntas/{id}` |
| **CU 21** | Dar de alta pregunta (regla $\sum = 10$) | `POST /api/preguntas` |
| **CU 22** | Modificar pregunta (regla $\sum = 10$) | `PUT /api/preguntas/{id}` |
| **CU 23** | Baja lógica auditada de pregunta (Observer) | `DELETE /api/preguntas/{id}?usuario=admin` |
| **CU 25** | Buscar/validar candidatos y puestos | `GET /api/evaluaciones/candidatos`, `POST /api/evaluaciones/validar-candidatos`, `GET /api/evaluaciones/puestos`, `GET /api/evaluaciones/puestos/{codigo}/validar` |
| **CU 25** | Generar evaluación y claves | `POST /api/evaluaciones` |
| **CU 25** | Exportar claves a Excel (`.xls`) | `GET /api/evaluaciones/{id}/claves-excel` |
| **CU 26** | Iniciar/retomar cuestionario (Patrón State) | `POST /api/cuestionarios/iniciar` |
| **CU 26** | Consultar bloque pendiente actual | `GET /api/cuestionarios/{id}/bloque-actual` |
| **CU 26** | Responder bloque actual (sin retroceso) | `POST /api/cuestionarios/bloques/responder` |
| **CU 26** | Finalizar cuestionario manualmente | `POST /api/cuestionarios/{id}/finalizar` |
| **CU 32** | Cerrar cuestionarios vencidos (batch) | `POST /api/cuestionarios/vencidos` |
| **CU 28** | Puestos con resumen / Evaluaciones / Orden de Mérito | `GET /api/orden-merito/puestos`, `GET /api/orden-merito/puesto/{codigo}/evaluaciones`, `GET /api/orden-merito/puesto/{codigo}` |

---

## 9. Rutas del Frontend

| Ruta | Caso de Uso | Rol Requerido |
| :--- | :--- | :---: |
| `/login` | CU 01 — Autenticación dual (Consultor / Candidato) | Público |
| `/` | Panel principal del Consultor | Consultor |
| `/candidatos/importar` | CU 06 — Importar candidatos desde CSV y listado | Consultor |
| `/puestos/nuevo` | CU 09 — Dar de alta puesto con competencias | Consultor |
| `/opciones` | CU 24 — Gestionar opciones de respuesta | Consultor |
| `/opciones/nueva` | CU 29 — Dar de alta opción de respuesta | Consultor |
| `/preguntas` | CU 20 y CU 23 — Gestionar preguntas y baja lógica auditada | Consultor |
| `/preguntas/nueva` | CU 21 — Dar de alta pregunta (suma = 10) | Consultor |
| `/preguntas/[id]/editar` | CU 22 — Modificar pregunta (suma = 10) | Consultor |
| `/evaluaciones/nueva` | CU 25 — Evaluar candidatos y descargar claves Excel `.xls` | Consultor |
| `/orden-merito` | CU 28 — Emitir Orden de Mérito e imprimir reporte | Consultor |
| `/cuestionario` | CU 26 — Portal del candidato (instrucciones y wizard) | Candidato |

---

## 10. Diagramas de Diseño (Clases y Secuencia)

Los diagramas actualizados y alineados a la implementación final del sistema se encuentran en [`docs/diagramas/`](docs/diagramas/) en formato **`.svg` vectorial** (permite hacer zoom sin pérdida de calidad directamente en GitHub o abriéndolo en una pestaña nueva) junto con sus archivos fuente **`.puml`** (PlantUML):

| Diagrama | Alcance | Vista Vectorial (Zoom) | Fuente PlantUML |
| :--- | :--- | :---: | :---: |
| **Diagrama de Clases** | Modelo de dominio, patrones GoF, DAOs, servicios SRP y capa REST | [Ver `.svg`](docs/diagramas/diagrama-clases.svg) | [Ver `.puml`](docs/diagramas/diagrama-clases.puml) |
| **Secuencia — CU 020 / CU 023** | Gestionar Preguntas (búsqueda paginada) y Baja Lógica Auditada (Observer) | [Ver `.svg`](docs/diagramas/secuencia-cu020-gestionar-preguntas.svg) | [Ver `.puml`](docs/diagramas/secuencia-cu020-gestionar-preguntas.puml) |
| **Secuencia — CU 021** | Dar de Alta Pregunta (validación suma de ponderaciones = 10) | [Ver `.svg`](docs/diagramas/secuencia-cu021-alta-pregunta.svg) | [Ver `.puml`](docs/diagramas/secuencia-cu021-alta-pregunta.puml) |
| **Secuencia — CU 025** | Evaluar Candidatos (Prototype + Factory + Builder) y Exportación Excel `.xls` | [Ver `.svg`](docs/diagramas/secuencia-cu025-evaluar-candidatos.svg) | [Ver `.puml`](docs/diagramas/secuencia-cu025-evaluar-candidatos.puml) |
| **Secuencia — CU 026** | Completar Cuestionario (Patrón State, wizard sin retroceso y cálculo de puntajes) | [Ver `.svg`](docs/diagramas/secuencia-cu026-completar-cuestionario.svg) | [Ver `.puml`](docs/diagramas/secuencia-cu026-completar-cuestionario.puml) |
| **Secuencia — CU 028** | Emitir Orden de Mérito (clasificación en 3 bloques e impresión) | [Ver `.svg`](docs/diagramas/secuencia-cu028-orden-merito.svg) | [Ver `.puml`](docs/diagramas/secuencia-cu028-orden-merito.puml) |
