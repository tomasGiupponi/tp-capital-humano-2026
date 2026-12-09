-- =============================================================================
-- DESO 2026 - Reset completo de la base de datos local PostgreSQL
-- Uso desde la raíz del repo: psql -U postgres -d capital_humano -f api/reset-db.sql
-- =============================================================================

DROP TABLE IF EXISTS registro_ejecucion CASCADE;
DROP TABLE IF EXISTS registro_auditoria CASCADE;
DROP TABLE IF EXISTS resultado_factor CASCADE;
DROP TABLE IF EXISTS resultado_competencia CASCADE;
DROP TABLE IF EXISTS pregunta_seleccionada CASCADE;
DROP TABLE IF EXISTS bloque_cuestionario CASCADE;
DROP TABLE IF EXISTS cuestionario CASCADE;
DROP TABLE IF EXISTS evaluacion CASCADE;
DROP TABLE IF EXISTS pregunta_valor_opcion CASCADE;
DROP TABLE IF EXISTS pregunta CASCADE;
DROP TABLE IF EXISTS valor_opcion CASCADE;
DROP TABLE IF EXISTS opcion_respuesta CASCADE;
DROP TABLE IF EXISTS puesto_competencia CASCADE;
DROP TABLE IF EXISTS puesto CASCADE;
DROP TABLE IF EXISTS factor CASCADE;
DROP TABLE IF EXISTS competencia CASCADE;
DROP TABLE IF EXISTS candidato CASCADE;
DROP TABLE IF EXISTS usuario_consultor CASCADE;
DROP TABLE IF EXISTS configuracion_cuestionario CASCADE;

\ir schema.sql
\ir seed.sql
