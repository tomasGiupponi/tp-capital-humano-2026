package com.grupo_3.tp_capital_humano.application.service;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.ArchivoExportadoDTO;
import com.grupo_3.tp_capital_humano.application.dto.CandidatoResumenDTO;
import com.grupo_3.tp_capital_humano.application.dto.EvaluacionCreadaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.GenerarEvaluacionRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoEvaluacionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.integration.ExportacionClavesCandidatos;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.ConfiguracionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.exception.CandidatoConCuestionarioActivoException;
import com.grupo_3.tp_capital_humano.domain.exception.PreguntasInsuficientesPorFactorException;
import com.grupo_3.tp_capital_humano.domain.model.entities.BloqueCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.ConfiguracionCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoPregunta;

import jakarta.persistence.EntityNotFoundException;

@ExtendWith(MockitoExtension.class)
@DisplayName("CU 25 - EvaluacionCandidatosServiceImpl - Tests Unitarios")
class EvaluacionCandidatosServiceTest {

    @Mock
    private CandidatoDAO candidatoDAO;
    @Mock
    private PuestoDAO puestoDAO;
    @Mock
    private CompetenciaDAO competenciaDAO;
    @Mock
    private PreguntaDAO preguntaDAO;
    @Mock
    private EvaluacionDAO evaluacionDAO;
    @Mock
    private ConfiguracionDAO configuracionDAO;
    @Mock
    private ExportacionClavesCandidatos exportacionClavesCandidatos;

    @InjectMocks
    private EvaluacionCandidatosServiceImpl service;

    @Test
    @DisplayName("Busca candidatos filtrados ordenados por apellido y nombre, y soporta retorno null del DAO")
    void buscarCandidatos_ordenaAlfabeticamenteYNormalizaFiltros() {
        Candidato c1 = crearCandidato(1002, "Gómez", "Zoe", false);
        Candidato c2 = crearCandidato(1001, "Gómez", "Ana", false);
        Candidato c3 = crearCandidato(1003, "Beltrán", "Bruno", false);

        when(candidatoDAO.buscarPorFiltros("", "ana", 1001)).thenReturn(List.of(c2));
        when(candidatoDAO.buscarPorFiltros("", "", null)).thenReturn(Arrays.asList(c1, null, c2, c3));

        List<CandidatoResumenDTO> todos = service.buscarCandidatos(null, "  ", null);
        List<CandidatoResumenDTO> filtrados = service.buscarCandidatos(" ", " ana ", 1001);

        assertAll(
                () -> assertEquals(3, todos.size()),
                () -> assertEquals("Beltrán", todos.get(0).getApellido()),
                () -> assertEquals("Ana", todos.get(1).getNombre()),
                () -> assertEquals("Zoe", todos.get(2).getNombre()),
                () -> assertEquals(1, filtrados.size()),
                () -> assertEquals(1001, filtrados.getFirst().getNroCandidato())
        );

        when(candidatoDAO.buscarPorFiltros("nadie", "", null)).thenReturn(null);
        assertTrue(service.buscarCandidatos("nadie", null, null).isEmpty());
    }

    @Test
    @DisplayName("Valida candidatos habilitados eliminando duplicados y rechaza entradas vacías o inexistentes")
    void validarCandidatos_exitosoYErroresBasicos() {
        Candidato c1 = crearCandidato(1001, "Blanco", "Facundo", false);
        Candidato eliminado = crearCandidato(1099, "Baja", "Usuario", true);

        when(candidatoDAO.buscarPorNroCandidato(1001)).thenReturn(Optional.of(c1));
        when(evaluacionDAO.obtenerCuestionariosActivosOEnProceso(c1)).thenReturn(List.of());

        List<CandidatoResumenDTO> validos = service.validarCandidatos(Arrays.asList(1001, 1001, null));
        assertEquals(1, validos.size());
        assertEquals(1001, validos.getFirst().getNroCandidato());

        assertThrows(IllegalArgumentException.class, () -> service.validarCandidatos(null));
        assertThrows(IllegalArgumentException.class, () -> service.validarCandidatos(List.of()));
        assertThrows(IllegalArgumentException.class, () -> service.validarCandidatos(Arrays.asList((Integer) null)));

        when(candidatoDAO.buscarPorNroCandidato(9999)).thenReturn(Optional.empty());
        assertThrows(EntityNotFoundException.class, () -> service.validarCandidatos(List.of(9999)));

        when(candidatoDAO.buscarPorNroCandidato(1099)).thenReturn(Optional.of(eliminado));
        assertThrows(EntityNotFoundException.class, () -> service.validarCandidatos(List.of(1099)));
    }

    @Test
    @DisplayName("Flujo 6.A: aborta con CandidatoConCuestionarioActivoException si un candidato ya tiene cuestionario activo o en proceso")
    void validarCandidatos_conCuestionarioActivo_lanzaConflicto() {
        Candidato libre = crearCandidato(1001, "Blanco", "Facundo", false);
        Candidato ocupado = crearCandidato(1006, "Fernández", "Sofía", false);

        when(candidatoDAO.buscarPorNroCandidato(1001)).thenReturn(Optional.of(libre));
        when(candidatoDAO.buscarPorNroCandidato(1006)).thenReturn(Optional.of(ocupado));
        when(evaluacionDAO.obtenerCuestionariosActivosOEnProceso(libre)).thenReturn(List.of());
        when(evaluacionDAO.obtenerCuestionariosActivosOEnProceso(ocupado))
                .thenReturn(List.of(Cuestionario.builder().id(UUID.randomUUID()).clave("ACTIVO01").build()));

        CandidatoConCuestionarioActivoException ex = assertThrows(
                CandidatoConCuestionarioActivoException.class,
                () -> service.validarCandidatos(List.of(1001, 1006)));

        assertTrue(ex.getMessage().contains("1006"));
        assertTrue(ex.getMessage().contains("Fernández"));
    }

    @Test
    @DisplayName("Lista puestos activos ordenados por nombre y maneja lista nula")
    void listarPuestos_ordenaYNormaliza() {
        Puesto p2 = Puesto.builder().codigo("P2").nombre("Tech Lead").empresa("Empresa B").activo(true).build();
        Puesto p1 = Puesto.builder().codigo("P1").nombre("Backend Jr").empresa("Empresa A").activo(true).build();

        when(puestoDAO.buscarPorFiltros("", "", "")).thenReturn(Arrays.asList(p2, null, p1));
        List<PuestoEvaluacionDTO> lista = service.listarPuestos(null, null, null);

        assertEquals(2, lista.size());
        assertEquals("Backend Jr", lista.get(0).getNombre());
        assertEquals("Tech Lead", lista.get(1).getNombre());

        when(puestoDAO.buscarPorFiltros("x", "", "")).thenReturn(null);
        assertTrue(service.listarPuestos("x", "", "").isEmpty());
    }

    @Test
    @DisplayName("Obtiene y valida un puesto evaluable con competencias y factores con >= 2 preguntas activas")
    void obtenerYValidarPuesto_evaluable_retornaDetalle() {
        Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
        Factor fac = crearFactor("FAC-01", "Comunicación", comp, true);
        Puesto puesto = crearPuestoConCompetencia("PUE-DEV-JR", "Backend Jr", true, comp, 4.0);

        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(fac));
        when(preguntaDAO.obtenerPreguntasActivasPorFactor(fac)).thenReturn(crearPreguntasParaFactor(fac, 2));

        PuestoEvaluacionDTO dto = service.obtenerYValidarPuesto(" PUE-DEV-JR ");

        assertAll(
                () -> assertEquals("PUE-DEV-JR", dto.getCodigo()),
                () -> assertTrue(dto.isEvaluable()),
                () -> assertEquals(1, dto.getCompetencias().size()),
                () -> assertEquals(1, dto.getCompetencias().getFirst().getCantidadFactoresEvaluables()),
                () -> assertEquals(4.0, dto.getCompetencias().getFirst().getPonderacionMinima())
        );
    }

    @Test
    @DisplayName("Flujo 9.A: aborta con PreguntasInsuficientesPorFactorException si alguna competencia no tiene factores con >= 2 preguntas")
    void obtenerYValidarPuesto_noEvaluableOInvalido_lanzaExcepcion() {
        assertThrows(IllegalArgumentException.class, () -> service.obtenerYValidarPuesto("  "));

        when(puestoDAO.obtenerConCompetencias("INEXISTENTE")).thenReturn(Optional.empty());
        assertThrows(EntityNotFoundException.class, () -> service.obtenerYValidarPuesto("INEXISTENTE"));

        Puesto inactivo = Puesto.builder().codigo("P-OFF").nombre("Inactivo").empresa("X").activo(false).build();
        when(puestoDAO.obtenerConCompetencias("P-OFF")).thenReturn(Optional.of(inactivo));
        assertThrows(EntityNotFoundException.class, () -> service.obtenerYValidarPuesto("P-OFF"));

        Puesto sinCompetencias = Puesto.builder().codigo("P-SIN").nombre("Sin Comp").empresa("X").activo(true)
                .ponderaciones(List.of()).build();
        when(puestoDAO.obtenerConCompetencias("P-SIN")).thenReturn(Optional.of(sinCompetencias));
        assertThrows(PreguntasInsuficientesPorFactorException.class, () -> service.obtenerYValidarPuesto("P-SIN"));

        Competencia compInactiva = crearCompetencia("COMP-OFF", "Inactiva", false);
        Puesto soloInactivas = crearPuestoConCompetencia("P-OFF-C", "Solo Inactivas", true, compInactiva, 4.0);
        when(puestoDAO.obtenerConCompetencias("P-OFF-C")).thenReturn(Optional.of(soloInactivas));
        assertThrows(PreguntasInsuficientesPorFactorException.class, () -> service.obtenerYValidarPuesto("P-OFF-C"));

        Competencia compNoEval = crearCompetencia("COMP-04", "Innovación", true);
        Factor facConUna = crearFactor("FAC-06", "Creatividad", compNoEval, true);
        Puesto puestoNoEval = crearPuestoConCompetencia("PUE-NO-EVAL", "Arquitecto", true, compNoEval, 6.0);

        when(puestoDAO.obtenerConCompetencias("PUE-NO-EVAL")).thenReturn(Optional.of(puestoNoEval));
        when(competenciaDAO.obtenerFactores(compNoEval)).thenReturn(List.of(facConUna));
        when(preguntaDAO.obtenerPreguntasActivasPorFactor(facConUna)).thenReturn(crearPreguntasParaFactor(facConUna, 1));

        PreguntasInsuficientesPorFactorException ex = assertThrows(
                PreguntasInsuficientesPorFactorException.class,
                () -> service.obtenerYValidarPuesto("PUE-NO-EVAL"));
        assertTrue(ex.getMessage().contains("COMP-04"));
    }

    @Test
    @DisplayName("Genera y persiste evaluación con Prototype + Builder + Factory, claves únicas de 8 caracteres y estado ACTIVO")
    @SuppressWarnings("unchecked")
    void generarYGuardarEvaluacion_exitoso_creaCuestionariosActivosConClavesUnicasYBloques() {
        Candidato c1 = crearCandidato(1001, "Blanco", "Facundo", false);
        Candidato c2 = crearCandidato(1002, "Beltrán", "Bruno", false);

        Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
        Competencia comp2 = crearCompetencia("COMP-02", "Resolución", true);
        Factor fac1 = crearFactor("FAC-01", "Comunicación", comp1, true);
        Factor fac2 = crearFactor("FAC-02", "Análisis", comp2, true);

        Puesto puesto = Puesto.builder()
                .codigo("PUE-DEV-JR")
                .nombre("Desarrollador Backend Junior")
                .empresa("TechSantaFe S.A.")
                .activo(true)
                .build();
        puesto.setPonderaciones(List.of(
                PonderacionPuesto.builder().puesto(puesto).competencia(comp1).ponderacionMinima(4.0).build(),
                PonderacionPuesto.builder().puesto(puesto).competencia(comp2).ponderacionMinima(5.0).build()
        ));

        ConfiguracionCuestionario config = ConfiguracionCuestionario.builder()
                .id(UUID.randomUUID())
                .instrucciones("Lea atentamente.")
                .cantidadPreguntasPorBloque(2)
                .maximoAccesos(3)
                .tiempoMaximo(60)
                .build();

        when(candidatoDAO.buscarPorNroCandidato(1001)).thenReturn(Optional.of(c1));
        when(candidatoDAO.buscarPorNroCandidato(1002)).thenReturn(Optional.of(c2));
        when(evaluacionDAO.obtenerCuestionariosActivosOEnProceso(any())).thenReturn(List.of());
        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(fac1));
        when(competenciaDAO.obtenerFactores(comp2)).thenReturn(List.of(fac2));
        when(preguntaDAO.obtenerPreguntasActivasPorFactor(fac1)).thenReturn(crearPreguntasParaFactor(fac1, 3));
        when(preguntaDAO.obtenerPreguntasActivasPorFactor(fac2)).thenReturn(crearPreguntasParaFactor(fac2, 3));
        when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(config));
        // Simula colisión en la primera verificación de clave para ejercitar regeneración
        when(evaluacionDAO.obtenerCuestionarioPorClave(anyString()))
                .thenReturn(Optional.of(new Cuestionario()))
                .thenReturn(Optional.empty());

        GenerarEvaluacionRequestDTO request = GenerarEvaluacionRequestDTO.builder()
                .codigoPuesto("PUE-DEV-JR")
                .nrosCandidatos(List.of(1001, 1002))
                .build();

        EvaluacionCreadaResponseDTO response = service.generarYGuardarEvaluacion(request);

        ArgumentCaptor<Evaluacion> evalCaptor = ArgumentCaptor.forClass(Evaluacion.class);
        ArgumentCaptor<List<Cuestionario>> cuestCaptor = ArgumentCaptor.forClass(List.class);
        verify(evaluacionDAO).crearEvaluacion(evalCaptor.capture(), cuestCaptor.capture());

        List<Cuestionario> persistidos = cuestCaptor.getValue();
        assertAll(
                () -> assertEquals("PUE-DEV-JR", response.getCodigoPuesto()),
                () -> assertEquals(LocalDate.now(), evalCaptor.getValue().getFechaCreacion()),
                () -> assertEquals(2, response.getCantidadCuestionarios()),
                () -> assertEquals(2, persistidos.size()),
                () -> assertEquals("Beltrán", response.getCuestionarios().get(0).getApellido()),
                () -> assertEquals("Blanco", response.getCuestionarios().get(1).getApellido()),
                () -> assertNotEquals(persistidos.get(0).getClave(), persistidos.get(1).getClave())
        );

        for (Cuestionario q : persistidos) {
            assertEquals(NombreEstadoCuestionario.ACTIVO, q.getNombreEstado());
            assertEquals(8, q.getClave().length());
            assertEquals(2, q.getBloques().size());
            for (BloqueCuestionario bloque : q.getBloques()) {
                assertEquals(2, bloque.getCantidadPreguntas());
                assertEquals(2, bloque.getPreguntas().size());
                bloque.getPreguntas().forEach(ps -> assertNull(ps.getFechaHora()));
            }
        }
    }

    @Test
    @DisplayName("Aborta generarYGuardarEvaluacion si el request es nulo o falta la configuración en BD")
    void generarYGuardarEvaluacion_erroresDeRequestYConfiguracion() {
        assertThrows(IllegalArgumentException.class, () -> service.generarYGuardarEvaluacion(null));

        Candidato c1 = crearCandidato(1001, "Blanco", "Facundo", false);
        Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
        Factor fac = crearFactor("FAC-01", "Comunicación", comp, true);
        Puesto puesto = crearPuestoConCompetencia("PUE-DEV-JR", "Backend Jr", true, comp, 4.0);

        when(candidatoDAO.buscarPorNroCandidato(1001)).thenReturn(Optional.of(c1));
        when(evaluacionDAO.obtenerCuestionariosActivosOEnProceso(c1)).thenReturn(List.of());
        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(fac));
        when(preguntaDAO.obtenerPreguntasActivasPorFactor(fac)).thenReturn(crearPreguntasParaFactor(fac, 2));
        when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.empty());

        GenerarEvaluacionRequestDTO request = GenerarEvaluacionRequestDTO.builder()
                .codigoPuesto("PUE-DEV-JR")
                .nrosCandidatos(List.of(1001))
                .build();

        assertThrows(EntityNotFoundException.class, () -> service.generarYGuardarEvaluacion(request));
        verify(evaluacionDAO, never()).crearEvaluacion(any(), anyList());
    }

    @Test
    @DisplayName("Puerto EvaluacionCandidatos.generarEvaluacion valida argumentos y delega generación")
    void generarEvaluacion_puertoEntrada_validaYPersiste() {
        Candidato c1 = crearCandidato(1001, "Blanco", "Facundo", false);
        Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
        Factor fac = crearFactor("FAC-01", "Comunicación", comp, true);
        Puesto puestoCompleto = crearPuestoConCompetencia("PUE-DEV-JR", "Backend Jr", true, comp, 4.0);
        Puesto puestoSoloCodigo = Puesto.builder().codigo("PUE-DEV-JR").build();

        assertThrows(IllegalArgumentException.class, () -> service.generarEvaluacion(List.of(), puestoCompleto));
        assertThrows(IllegalArgumentException.class, () -> service.generarEvaluacion(List.of(c1), null));
        assertThrows(IllegalArgumentException.class, () -> service.generarEvaluacion(List.of(c1), Puesto.builder().codigo(" ").build()));

        when(evaluacionDAO.obtenerCuestionariosActivosOEnProceso(c1)).thenReturn(List.of());
        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puestoCompleto));
        when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(fac));
        when(preguntaDAO.obtenerPreguntasActivasPorFactor(fac)).thenReturn(crearPreguntasParaFactor(fac, 2));
        when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(
                ConfiguracionCuestionario.builder().id(UUID.randomUUID()).cantidadPreguntasPorBloque(2).build()));
        when(evaluacionDAO.obtenerCuestionarioPorClave(anyString())).thenReturn(Optional.empty());

        Evaluacion eval = service.generarEvaluacion(List.of(c1), puestoSoloCodigo);

        assertNotNull(eval);
        assertEquals("PUE-DEV-JR", eval.getPuesto().getCodigo());
        verify(evaluacionDAO).crearEvaluacion(eq(eval), anyList());
    }

    @Test
    @DisplayName("Exporta claves Excel delegando al puerto y valida errores de evaluación inexistente o vacía")
    void exportarClavesExcel_exitosoYErrores() {
        assertThrows(IllegalArgumentException.class, () -> service.exportarClavesExcel(null));

        UUID idInexistente = UUID.randomUUID();
        when(evaluacionDAO.obtenerEvaluacionPorId(idInexistente)).thenReturn(Optional.empty());
        assertThrows(EntityNotFoundException.class, () -> service.exportarClavesExcel(idInexistente));

        UUID idVacia = UUID.randomUUID();
        Evaluacion evalVacia = Evaluacion.builder().id(idVacia).build();
        when(evaluacionDAO.obtenerEvaluacionPorId(idVacia)).thenReturn(Optional.of(evalVacia));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(evalVacia)).thenReturn(List.of());
        assertThrows(IllegalArgumentException.class, () -> service.exportarClavesExcel(idVacia));

        UUID idValida = UUID.randomUUID();
        Puesto puesto = Puesto.builder().codigo("PUE-DEV-JR").nombre("Backend Jr").build();
        Evaluacion evalValida = Evaluacion.builder().id(idValida).puesto(puesto).build();
        List<Cuestionario> cuestionarios = List.of(Cuestionario.builder().clave("ABCD1234").build());
        ArchivoExportadoDTO esperado = ArchivoExportadoDTO.builder()
                .nombreArchivo("2026-12-13-13-30-Backend_Jr.xls")
                .contentType("application/vnd.ms-excel")
                .contenido(new byte[] { 1, 2, 3 })
                .build();

        when(evaluacionDAO.obtenerEvaluacionPorId(idValida)).thenReturn(Optional.of(evalValida));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(evalValida)).thenReturn(cuestionarios);
        when(exportacionClavesCandidatos.exportarClavesCandidatos(cuestionarios, puesto)).thenReturn(esperado);

        ArchivoExportadoDTO resultado = service.exportarClavesExcel(idValida);
        assertEquals(esperado.getNombreArchivo(), resultado.getNombreArchivo());
        verify(exportacionClavesCandidatos).exportarClavesCandidatos(cuestionarios, puesto);
    }

    // =========================================================================
    // Helpers de datos de prueba
    // =========================================================================

    private Candidato crearCandidato(int nro, String apellido, String nombre, boolean eliminado) {
        return Candidato.builder()
                .nroCandidato(nro)
                .apellido(apellido)
                .nombre(nombre)
                .tipoDocumento(TipoDocumento.DNI)
                .nroDocumento(String.valueOf(40000000 + nro))
                .email(nombre.toLowerCase() + "@mail.com")
                .eliminado(eliminado)
                .build();
    }

    private Competencia crearCompetencia(String codigo, String nombre, boolean activa) {
        return Competencia.builder()
                .codigo(codigo)
                .nombre(nombre)
                .tipo(TipoCompetencia.TECNICA)
                .activa(activa)
                .build();
    }

    private Factor crearFactor(String codigo, String nombre, Competencia competencia, boolean activo) {
        return Factor.builder()
                .codigo(codigo)
                .nombre(nombre)
                .nroOrden(1)
                .competencia(competencia)
                .activo(activo)
                .build();
    }

    private Puesto crearPuestoConCompetencia(String codigo, String nombre, boolean activo,
            Competencia competencia, double ponderacionMinima) {
        Puesto puesto = Puesto.builder()
                .codigo(codigo)
                .nombre(nombre)
                .empresa("TechSantaFe S.A.")
                .activo(activo)
                .build();
        puesto.setPonderaciones(List.of(PonderacionPuesto.builder()
                .puesto(puesto)
                .competencia(competencia)
                .ponderacionMinima(ponderacionMinima)
                .build()));
        return puesto;
    }

    private List<Pregunta> crearPreguntasParaFactor(Factor factor, int cantidad) {
        OpcionDeRespuesta opcion = OpcionDeRespuesta.builder().codigo("OPC-FREC").nombre("Frecuencia").build();
        return java.util.stream.IntStream.rangeClosed(1, cantidad)
                .mapToObj(i -> Pregunta.builder()
                        .id(UUID.randomUUID())
                        .nombre("Pregunta " + factor.getCodigo() + "-" + i)
                        .enunciado("Enunciado " + i)
                        .tipoPregunta(TipoPregunta.SINGLE_CHOICE)
                        .factor(factor)
                        .opcionDeRespuesta(opcion)
                        .activa(true)
                        .build())
                .toList();
    }
}
