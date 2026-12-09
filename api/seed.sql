-- =============================================================================
-- DESO 2026 - Trabajo Práctico: Gestión de Capital Humano
-- Script de Datos de Prueba
-- =============================================================================

-- =============================================================================
-- 0. CONFIGURACIÓN BASE DEL CUESTIONARIO
-- =============================================================================
INSERT INTO configuracion_cuestionario (id, instrucciones, cantidad_preguntas_por_bloque, maximo_accesos, tiempo_maximo)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Lea atentamente cada enunciado y seleccione la opción que mejor lo represente. Una vez confirmado un bloque, no podrá retroceder ni modificar sus respuestas. Dispone de 60 minutos desde su primer ingreso y hasta 3 accesos permitidos.',
    4,
    3,
    60
);

-- =============================================================================
-- 1. CONSULTORES DE PRUEBA (CU 01)
-- =============================================================================
INSERT INTO usuario_consultor (id, nombre_usuario, password, nombre, apellido, email) VALUES
('10000000-0000-0000-0000-000000000001', 'admin', 'admin123', 'Carlos', 'Gómez', 'cgomez@capitalhumano.com'),
('10000000-0000-0000-0000-000000000002', 'consultor1', 'cons1234', 'Laura', 'Martínez', 'lmartinez@capitalhumano.com');

-- =============================================================================
-- 2. CANDIDATOS DE PRUEBA (12 candidatos: 1001..1005 y 1012 libres para CU 25)
-- =============================================================================
INSERT INTO candidato (nro_candidato, apellido, nombre, tipo_doc, nro_doc, fecha_nac, genero, nacionalidad, email, escolaridad, eliminado) VALUES
(1001, 'Gervasio', 'Lucas', 'DNI', '44761951', '2003-03-01', 'H', 'Argentina', 'lgervasio@mail.com', 'Universitario en curso', FALSE),
(1002, 'Beltrán', 'Bruno', 'DNI', '45487341', '2004-04-16', 'H', 'Argentina', 'bbeltran@mail.com', 'Universitario en curso', FALSE),
(1003, 'Blanco', 'Facundo', 'DNI', '44731588', '2003-03-21', 'H', 'Argentina', 'fblanco@mail.com', 'Universitario en curso', FALSE),
(1004, 'Giupponi', 'Tomás', 'DNI', '46081756', '2004-09-08', 'H', 'Argentina', 'tgiupponi@mail.com', 'Universitario en curso', FALSE),
(1005, 'González', 'María Sol', 'DNI', '43222333', '2001-08-22', 'M', 'Argentina', 'mgonzalez@mail.com', 'Universitario completo', FALSE),
(1006, 'Fernández', 'Sofía', 'DNI', '44555666', '2002-02-19', 'M', 'Argentina', 'sfernandez@mail.com', 'Universitario en curso', FALSE),
(1007, 'Pérez', 'Juan Ignacio', 'DNI', '42111222', '2000-04-15', 'H', 'Argentina', 'jperez@mail.com', 'Terciario completo', FALSE),
(1008, 'Romero', 'Valentina', 'DNI', '41999888', '1999-11-10', 'M', 'Argentina', 'vromero@mail.com', 'Universitario completo', FALSE),
(1009, 'Sánchez', 'Mateo', 'DNI', '45123456', '2003-07-04', 'H', 'Argentina', 'msanchez@mail.com', 'Universitario en curso', FALSE),
(1010, 'Díaz', 'Camila', 'DNI', '43987654', '2001-12-30', 'M', 'Argentina', 'cdiaz@mail.com', 'Universitario completo', FALSE),
(1011, 'López', 'Agustín', 'DNI', '40555444', '1998-06-18', 'H', 'Argentina', 'alopez@mail.com', 'Posgrado en curso', FALSE),
(1012, 'Mendoza', 'Lucía', 'LC', '29888777', '1997-01-25', 'M', 'Argentina', 'lmendoza@mail.com', 'Universitario completo', FALSE);

-- =============================================================================
-- 3. COMPETENCIAS Y FACTORES (3 evaluables + COMP-04 no evaluable)
-- =============================================================================
INSERT INTO competencia (codigo, nombre, descripcion, tipo, activa) VALUES
('COMP-01', 'Trabajo en Equipo', 'Capacidad para colaborar eficazmente con otros hacia objetivos comunes.', 'ACTITUDINAL', TRUE),
('COMP-02', 'Resolución de Problemas', 'Habilidad para analizar situaciones complejas y proponer soluciones técnicas.', 'TECNICA', TRUE),
('COMP-03', 'Liderazgo', 'Capacidad para guiar, motivar y coordinar equipos de trabajo.', 'ACTITUDINAL', TRUE),
('COMP-04', 'Innovación y Mejora Continua', 'Competencia con factor sin suficientes preguntas activas para probar PUE-NO-EVAL.', 'TECNICA', TRUE);

INSERT INTO factor (codigo, nombre, descripcion, nro_orden, codigo_competencia, activo) VALUES
('FAC-01', 'Comunicación Interpersonal', 'Claridad y escucha activa con pares.', 1, 'COMP-01', TRUE),
('FAC-02', 'Cooperación', 'Disposición a ayudar y compartir conocimientos.', 2, 'COMP-01', TRUE),
('FAC-03', 'Pensamiento Analítico', 'Desglose lógico de problemas técnicos.', 1, 'COMP-02', TRUE),
('FAC-04', 'Toma de Decisiones', 'Elección fundamentada entre alternativas.', 2, 'COMP-02', TRUE),
('FAC-05', 'Delegación y Seguimiento', 'Asignación efectiva de tareas según capacidades.', 1, 'COMP-03', TRUE),
('FAC-06', 'Gestión de Conflictos', 'Mediación constructiva ante desacuerdos en el equipo.', 2, 'COMP-03', TRUE),
('FAC-07', 'Experimentación Técnica', 'Factor con solo 1 pregunta activa (insuficiente para evaluar).', 1, 'COMP-04', TRUE);

-- =============================================================================
-- 4. OPCIONES DE RESPUESTA Y VALORES (CU 24, CU 29)
-- =============================================================================
INSERT INTO opcion_respuesta (codigo, nombre, descripcion, activa) VALUES
('OPC-FREC', 'Escala de Frecuencia (4 niveles)', 'Mide la frecuencia con la que se realiza una acción.', TRUE),
('OPC-ACUE', 'Escala de Acuerdo (4 niveles)', 'Mide el grado de acuerdo ante una afirmación.', TRUE);

INSERT INTO valor_opcion (id, codigo_opcion, nro_orden, descripcion, activo) VALUES
('20000000-0000-0000-0000-000000000001', 'OPC-FREC', 1, 'Nunca', TRUE),
('20000000-0000-0000-0000-000000000002', 'OPC-FREC', 2, 'Rara vez', TRUE),
('20000000-0000-0000-0000-000000000003', 'OPC-FREC', 3, 'Frecuentemente', TRUE),
('20000000-0000-0000-0000-000000000004', 'OPC-FREC', 4, 'Siempre', TRUE),
('20000000-0000-0000-0000-000000000005', 'OPC-ACUE', 1, 'Totalmente en desacuerdo', TRUE),
('20000000-0000-0000-0000-000000000006', 'OPC-ACUE', 2, 'En desacuerdo', TRUE),
('20000000-0000-0000-0000-000000000007', 'OPC-ACUE', 3, 'De acuerdo', TRUE),
('20000000-0000-0000-0000-000000000008', 'OPC-ACUE', 4, 'Totalmente de acuerdo', TRUE);

-- =============================================================================
-- 5. PREGUNTAS (13 activas + 1 inactiva; suma de ponderaciones = 10.00 c/u)
-- =============================================================================
INSERT INTO pregunta (id, nombre, enunciado, descripcion, tipo_pregunta, codigo_factor, codigo_opcion_respuesta, activa) VALUES
-- FAC-01 (2 activas)
('30000000-0000-0000-0000-000000000001', 'Escucha en reuniones', '¿Con qué frecuencia espera a que sus compañeros terminen de hablar antes de dar su opinión?', 'Evalúa escucha activa', 'SINGLE_CHOICE', 'FAC-01', 'OPC-FREC', TRUE),
('30000000-0000-0000-0000-000000000002', 'Claridad al explicar', '¿Con qué frecuencia verifica que su interlocutor comprendió el mensaje transmitido?', 'Evalúa retroalimentación', 'SINGLE_CHOICE', 'FAC-01', 'OPC-FREC', TRUE),
-- FAC-02 (2 activas)
('30000000-0000-0000-0000-000000000003', 'Apoyo ante sobrecarga', 'Cuando un compañero está atrasado con su tarea, me ofrezco a ayudarlo.', 'Evalúa solidaridad en equipo', 'SINGLE_CHOICE', 'FAC-02', 'OPC-ACUE', TRUE),
('30000000-0000-0000-0000-000000000004', 'Documentación compartida', '¿Con qué frecuencia comparte hallazgos o soluciones útiles con el resto del equipo?', 'Evalúa transferencia de conocimiento', 'SINGLE_CHOICE', 'FAC-02', 'OPC-FREC', TRUE),
-- FAC-03 (2 activas)
('30000000-0000-0000-0000-000000000005', 'Identificación de causa raíz', '¿Con qué frecuencia investiga la causa raíz de un error antes de aplicar un parche rápido?', 'Evalúa diagnóstico técnico', 'SINGLE_CHOICE', 'FAC-03', 'OPC-FREC', TRUE),
('30000000-0000-0000-0000-000000000006', 'División de problemas complejos', 'Ante un requerimiento grande, prefiero dividirlo en módulos pequeños antes de programar.', 'Evalúa descomposición lógica', 'SINGLE_CHOICE', 'FAC-03', 'OPC-ACUE', TRUE),
-- FAC-04 (2 activas)
('30000000-0000-0000-0000-000000000007', 'Evaluación de riesgos', '¿Con qué frecuencia analiza pros y contras antes de elegir una arquitectura o herramienta?', 'Evalúa criterio técnico', 'SINGLE_CHOICE', 'FAC-04', 'OPC-FREC', TRUE),
('30000000-0000-0000-0000-000000000008', 'Decisión bajo presión', 'Puedo priorizar tareas críticas rápidamente cuando surge un incidente en producción.', 'Evalúa resolución bajo presión', 'SINGLE_CHOICE', 'FAC-04', 'OPC-ACUE', TRUE),
-- FAC-05 (2 activas)
('30000000-0000-0000-0000-000000000009', 'Asignación según fortalezas', '¿Con qué frecuencia asigna tareas considerando las habilidades de cada integrante?', 'Evalúa delegación efectiva', 'SINGLE_CHOICE', 'FAC-05', 'OPC-FREC', TRUE),
('30000000-0000-0000-0000-000000000010', 'Seguimiento constructivo', 'Realizo revisiones periódicas de avance sin caer en la microgestión.', 'Evalúa seguimiento de equipo', 'SINGLE_CHOICE', 'FAC-05', 'OPC-ACUE', TRUE),
-- FAC-06 (2 activas)
('30000000-0000-0000-0000-000000000011', 'Mediación imparcial', '¿Con qué frecuencia interviene objetivamente cuando dos compañeros tienen posturas opuestas?', 'Evalúa mediación en equipo', 'SINGLE_CHOICE', 'FAC-06', 'OPC-FREC', TRUE),
('30000000-0000-0000-0000-000000000012', 'Consenso técnico', 'Busco acuerdos técnicos basados en evidencia antes de imponer una decisión.', 'Evalúa resolución de desacuerdos', 'SINGLE_CHOICE', 'FAC-06', 'OPC-ACUE', TRUE),
-- FAC-07 (1 activa + 1 inactiva -> COMP-04 NO evaluable)
('30000000-0000-0000-0000-000000000013', 'Pruebas de nuevas tecnologías', '¿Con qué frecuencia evalúa herramientas nuevas mediante pruebas de concepto controladas?', 'Evalúa innovación aplicada', 'SINGLE_CHOICE', 'FAC-07', 'OPC-FREC', TRUE),
('30000000-0000-0000-0000-000000000014', 'Pregunta dada de baja lógica', 'Propongo cambios experimentales directamente en producción sin validación previa.', 'Pregunta inactiva de prueba para filtros CU 20 y CU 25', 'SINGLE_CHOICE', 'FAC-07', 'OPC-ACUE', FALSE);

-- Ponderaciones por pregunta: 0.00 + 1.00 + 3.00 + 6.00 = 10.00
INSERT INTO pregunta_valor_opcion (id_pregunta, id_valor_opcion, ponderacion) VALUES
('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000005', 0.00),
('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000006', 1.00),
('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000007', 3.00),
('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000008', 6.00),

('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000005', 0.00),
('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000006', 1.00),
('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000007', 3.00),
('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000008', 6.00),

('30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000005', 0.00),
('30000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000006', 1.00),
('30000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000007', 3.00),
('30000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000008', 6.00),

('30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000005', 0.00),
('30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000006', 1.00),
('30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000007', 3.00),
('30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000008', 6.00),

('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000005', 0.00),
('30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000006', 1.00),
('30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000007', 3.00),
('30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000008', 6.00),

('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000001', 0.00),
('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000002', 1.00),
('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000003', 3.00),
('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000004', 6.00),

('30000000-0000-0000-0000-000000000014', '20000000-0000-0000-0000-000000000005', 6.00),
('30000000-0000-0000-0000-000000000014', '20000000-0000-0000-0000-000000000006', 3.00),
('30000000-0000-0000-0000-000000000014', '20000000-0000-0000-0000-000000000007', 1.00),
('30000000-0000-0000-0000-000000000014', '20000000-0000-0000-0000-000000000008', 0.00);

-- =============================================================================
-- 6. PUESTOS Y SUS COMPETENCIAS REQUERIDAS (CU 09, CU 25, CU 28)
-- =============================================================================
INSERT INTO puesto (codigo, nombre, descripcion, empresa, activo) VALUES
('PUE-DEV-JR', 'Desarrollador Backend Junior', 'Desarrollo y mantenimiento de servicios en Java y Spring Boot.', 'TechSantaFe S.A.', TRUE),
('PUE-TL-SR', 'Tech Lead Senior', 'Coordinación técnica de células de desarrollo de software.', 'TechSantaFe S.A.', TRUE),
('PUE-NO-EVAL', 'Arquitecto Innovación (No Evaluable)', 'Puesto vinculado a COMP-04 para probar rechazo por < 2 preguntas activas en CU 25.', 'TechSantaFe S.A.', TRUE);

INSERT INTO puesto_competencia (codigo_puesto, codigo_competencia, ponderacion_minima) VALUES
('PUE-DEV-JR', 'COMP-01', 4.00),
('PUE-DEV-JR', 'COMP-02', 5.00),
('PUE-TL-SR', 'COMP-01', 5.00),
('PUE-TL-SR', 'COMP-02', 5.00),
('PUE-TL-SR', 'COMP-03', 5.00),
('PUE-NO-EVAL', 'COMP-01', 4.00),
('PUE-NO-EVAL', 'COMP-04', 6.00);

-- =============================================================================
-- 7. EVALUACIONES Y CUESTIONARIOS EN LOS 5 ESTADOS (CU 01, CU 25, CU 26, CU 28, CU 32)
-- =============================================================================
INSERT INTO evaluacion (id, codigo_puesto, fecha_creacion, activa) VALUES
('40000000-0000-0000-0000-000000000001', 'PUE-DEV-JR', CURRENT_DATE - INTERVAL '10 days', TRUE),
('40000000-0000-0000-0000-000000000002', 'PUE-DEV-JR', CURRENT_DATE, TRUE);

INSERT INTO cuestionario (id, id_evaluacion, nro_candidato, clave, estado, fecha_creacion, fecha_hora_inicio, fecha_fin, ultimo_ingreso, cantidad_accesos) VALUES
-- Evaluación 1 (Histórica / Orden de Mérito CU 28 para PUE-DEV-JR)
('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 1001, 'COMPLE01', 'COMPLETO',      NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days' + INTERVAL '25 minutes', NOW() - INTERVAL '9 days' + INTERVAL '25 minutes', 1),
('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001', 1002, 'COMPLE02', 'COMPLETO',      NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days' + INTERVAL '18 minutes', NOW() - INTERVAL '9 days' + INTERVAL '18 minutes', 1),
('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001', 1003, 'COMPLE03', 'COMPLETO',      NOW() - INTERVAL '10 days', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days' + INTERVAL '35 minutes', NOW() - INTERVAL '8 days' + INTERVAL '35 minutes', 2),
('50000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000001', 1004, 'INCOMP01', 'INCOMPLETO',    NOW() - INTERVAL '10 days', NOW() - INTERVAL '8 days', NULL,                                               NOW() - INTERVAL '8 days' + INTERVAL '12 minutes', 2),
('50000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000001', 1005, 'SINCON01', 'SIN_CONTESTAR', NOW() - INTERVAL '10 days', NULL,                      NOW() - INTERVAL '3 days',                          NULL,                                               0),

-- Evaluación 2 (En curso / Pruebas CU 01, CU 25 Excel, CU 26 Wizard y CU 32 Vencimientos)
('50000000-0000-0000-0000-000000000006', '40000000-0000-0000-0000-000000000002', 1006, 'ACTIVO01', 'ACTIVO',        NOW(),                      NULL,                      NOW() + INTERVAL '7 days',                          NULL,                                               0),
('50000000-0000-0000-0000-000000000007', '40000000-0000-0000-0000-000000000002', 1007, 'VENCID01', 'ACTIVO',        NOW() - INTERVAL '9 days',  NULL,                      NOW() - INTERVAL '2 days',                          NULL,                                               0),
('50000000-0000-0000-0000-000000000008', '40000000-0000-0000-0000-000000000002', 1008, 'MAXACC01', 'EN_PROCESO',    NOW() - INTERVAL '1 day',   NOW() - INTERVAL '10 minutes', NOW() + INTERVAL '7 days',                      NOW() - INTERVAL '2 minutes',                       3),
('50000000-0000-0000-0000-000000000009', '40000000-0000-0000-0000-000000000002', 1009, 'PROCES01', 'EN_PROCESO',    NOW() - INTERVAL '1 day',   NOW() - INTERVAL '10 minutes', NOW() + INTERVAL '7 days',                      NOW() - INTERVAL '5 minutes',                       1),
('50000000-0000-0000-0000-000000000010', '40000000-0000-0000-0000-000000000002', 1010, 'ULTIMO01', 'EN_PROCESO',    NOW() - INTERVAL '1 day',   NOW() - INTERVAL '10 minutes', NOW() + INTERVAL '7 days',                      NOW() - INTERVAL '5 minutes',                       1),
('50000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000002', 1011, 'TARDE001', 'EN_PROCESO',    NOW() - INTERVAL '2 days',  NOW() - INTERVAL '2 hours',    NOW() - INTERVAL '1 hour',                      NOW() - INTERVAL '90 minutes',                      1);

-- =============================================================================
-- 8. BLOQUES Y PREGUNTAS SELECCIONADAS PARA CUESTIONARIOS DE PRUEBA (CU 26)
-- =============================================================================
INSERT INTO bloque_cuestionario (id, id_cuestionario, nro_bloque, cantidad_preguntas, contestado) VALUES
-- ACTIVO01 (2 bloques sin contestar)
('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006', 1, 4, FALSE),
('60000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000006', 2, 4, FALSE),
-- VENCID01 (2 bloques sin contestar)
('60000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000007', 1, 4, FALSE),
('60000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000007', 2, 4, FALSE),
-- MAXACC01 (bloque 1 contestado, bloque 2 pendiente)
('60000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000008', 1, 4, TRUE),
('60000000-0000-0000-0000-000000000006', '50000000-0000-0000-0000-000000000008', 2, 4, FALSE),
-- PROCES01 (bloque 1 contestado, bloque 2 pendiente)
('60000000-0000-0000-0000-000000000007', '50000000-0000-0000-0000-000000000009', 1, 4, TRUE),
('60000000-0000-0000-0000-000000000008', '50000000-0000-0000-0000-000000000009', 2, 4, FALSE),
-- ULTIMO01 (bloque 1 contestado, bloque 2 pendiente -> listo para cierre y cálculo)
('60000000-0000-0000-0000-000000000009', '50000000-0000-0000-0000-000000000010', 1, 4, TRUE),
('60000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000010', 2, 4, FALSE),
-- TARDE001 (bloque 1 contestado, bloque 2 pendiente)
('60000000-0000-0000-0000-000000000011', '50000000-0000-0000-0000-000000000011', 1, 4, TRUE),
('60000000-0000-0000-0000-000000000012', '50000000-0000-0000-0000-000000000011', 2, 4, FALSE);

-- Preguntas sorteadas (8 por cuestionario, 4 por bloque)
INSERT INTO pregunta_seleccionada (id_cuestionario, id_bloque, id_pregunta, id_valor_elegido, nro_orden, fecha_hora) VALUES
-- ACTIVO01
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000003', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', NULL, 4, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000005', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000006', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000007', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000008', NULL, 4, NULL),

-- VENCID01
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000001', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000004', NULL, 4, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000005', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000006', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000007', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000008', NULL, 4, NULL),

-- MAXACC01 (bloque 1 respondido, bloque 2 pendiente)
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 1, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', 2, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000008', 3, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000003', 4, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000005', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000006', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000007', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000008', '60000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000008', NULL, 4, NULL),

-- PROCES01 (bloque 1 respondido, bloque 2 pendiente)
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 1, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000004', 2, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000007', 3, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', 4, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000005', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000006', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000007', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000009', '60000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000008', NULL, 4, NULL),

-- ULTIMO01 (bloque 1 respondido con 6+6 y 3+6, bloque 2 pendiente para probar cierre y cálculo)
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 1, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000004', 2, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000007', 3, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', 4, NOW() - INTERVAL '5 minutes'),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000005', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000006', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000007', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000010', '60000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000008', NULL, 4, NULL),

-- TARDE001 (bloque 1 respondido, bloque 2 pendiente fuera de tiempo)
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 1, NOW() - INTERVAL '95 minutes'),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', 2, NOW() - INTERVAL '95 minutes'),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000007', 3, NOW() - INTERVAL '95 minutes'),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000003', 4, NOW() - INTERVAL '95 minutes'),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000005', NULL, 1, NULL),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000006', NULL, 2, NULL),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000007', NULL, 3, NULL),
('50000000-0000-0000-0000-000000000011', '60000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000008', NULL, 4, NULL);

-- =============================================================================
-- 9. RESULTADOS PRECARGADOS PARA ORDEN DE MÉRITO (CU 28 sobre PUE-DEV-JR)
-- Mínimos de PUE-DEV-JR: COMP-01 >= 4.00, COMP-02 >= 5.00
-- Ranking esperado: 1° COMPLE02 (6.00), 2° COMPLE01 (4.875), No aprobado: COMPLE03 (COMP-02=3.00)
-- =============================================================================
INSERT INTO resultado_competencia (id, id_cuestionario, codigo_competencia, puntaje_obtenido) VALUES
-- COMPLE01 (Aprobado - 2° lugar)
('70000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'COMP-01', 4.50),
('70000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'COMP-02', 5.25),
-- COMPLE02 (Aprobado - 1° lugar)
('70000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000002', 'COMP-01', 6.00),
('70000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000002', 'COMP-02', 6.00),
-- COMPLE03 (No aprobado: falla COMP-02 < 5.00)
('70000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000003', 'COMP-01', 4.50),
('70000000-0000-0000-0000-000000000006', '50000000-0000-0000-0000-000000000003', 'COMP-02', 3.00);

INSERT INTO resultado_factor (id_resultado_competencia, codigo_factor, puntaje_obtenido) VALUES
-- COMPLE01
('70000000-0000-0000-0000-000000000001', 'FAC-01', 4.50),
('70000000-0000-0000-0000-000000000001', 'FAC-02', 4.50),
('70000000-0000-0000-0000-000000000002', 'FAC-03', 6.00),
('70000000-0000-0000-0000-000000000002', 'FAC-04', 4.50),
-- COMPLE02
('70000000-0000-0000-0000-000000000003', 'FAC-01', 6.00),
('70000000-0000-0000-0000-000000000003', 'FAC-02', 6.00),
('70000000-0000-0000-0000-000000000004', 'FAC-03', 6.00),
('70000000-0000-0000-0000-000000000004', 'FAC-04', 6.00),
-- COMPLE03
('70000000-0000-0000-0000-000000000005', 'FAC-01', 4.50),
('70000000-0000-0000-0000-000000000005', 'FAC-02', 4.50),
('70000000-0000-0000-0000-000000000006', 'FAC-03', 3.00),
('70000000-0000-0000-0000-000000000006', 'FAC-04', 3.00);
