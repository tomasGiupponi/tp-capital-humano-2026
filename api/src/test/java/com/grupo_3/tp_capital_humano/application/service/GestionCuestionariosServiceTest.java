package com.grupo_3.tp_capital_humano.application.service;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.BloqueActualResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.FinalizacionCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.InicioCuestionarioResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestaBloqueResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.RespuestasBloqueDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.ConfiguracionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.exception.CuestionarioBloqueadoException;
import com.grupo_3.tp_capital_humano.domain.model.entities.BloqueCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.ConfiguracionCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import com.grupo_3.tp_capital_humano.domain.model.entities.PreguntaSeleccionada;
import com.grupo_3.tp_capital_humano.domain.model.entities.PreguntaValorOpcion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoFactor;
import com.grupo_3.tp_capital_humano.domain.model.entities.ValorOpcion;
import com.grupo_3.tp_capital_humano.domain.model.enums.Genero;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoPregunta;

import jakarta.persistence.EntityNotFoundException;

@ExtendWith(MockitoExtension.class)
@DisplayName("Gestión de Cuestionarios (CU 26) - Tests Unitarios")
class GestionCuestionariosServiceTest {

    private static final UUID CUEST_ID = UUID.fromString("50000000-0000-0000-0000-000000000001");
    private static final UUID BLOQUE_1_ID = UUID.fromString("60000000-0000-0000-0000-000000000001");
    private static final UUID BLOQUE_2_ID = UUID.fromString("60000000-0000-0000-0000-000000000002");

    private static final UUID VAL_BAJO_ID = UUID.fromString("20000000-0000-0000-0000-000000000001");
    private static final UUID VAL_MEDIO_ID = UUID.fromString("20000000-0000-0000-0000-000000000002");
    private static final UUID VAL_ALTO_ID = UUID.fromString("20000000-0000-0000-0000-000000000003");
    private static final UUID VAL_INACTIVO_ID = UUID.fromString("20000000-0000-0000-0000-000000000099");

    @Mock
    private EvaluacionDAO evaluacionDAO;

    @Mock
    private ConfiguracionDAO configuracionDAO;

    @InjectMocks
    private GestionCuestionariosServiceImpl service;

    private ConfiguracionCuestionario configuracion;
    private ValorOpcion valorBajo;
    private ValorOpcion valorMedio;
    private ValorOpcion valorAlto;
    private ValorOpcion valorInactivo;
    private OpcionDeRespuesta escala;
    private Competencia comp1;
    private Competencia comp2;
    private Factor fac1;
    private Factor fac2;
    private Factor fac3;
    private Candidato candidato;
    private Evaluacion evaluacion;

    @BeforeEach
    void setUp() {
        // Armamos datos de prueba en memoria (configuración, escala, competencias, factores y candidato)
        configuracion = ConfiguracionCuestionario.builder()
                .id(UUID.randomUUID())
                .instrucciones("Lea atentamente cada pregunta.")
                .cantidadPreguntasPorBloque(2)
                .maximoAccesos(3)
                .tiempoMaximo(60L)
                .build();

        escala = OpcionDeRespuesta.builder()
                .codigo("OPC-TEST")
                .nombre("Escala Test")
                .activa(true)
                .valores(new ArrayList<>())
                .build();

        valorBajo = ValorOpcion.builder()
                .id(VAL_BAJO_ID).orden(1).descripcion("Nunca").activo(true).opcionDeRespuesta(escala).build();
        valorMedio = ValorOpcion.builder()
                .id(VAL_MEDIO_ID).orden(2).descripcion("A veces").activo(true).opcionDeRespuesta(escala).build();
        valorAlto = ValorOpcion.builder()
                .id(VAL_ALTO_ID).orden(3).descripcion("Siempre").activo(true).opcionDeRespuesta(escala).build();
        valorInactivo = ValorOpcion.builder()
                .id(VAL_INACTIVO_ID).orden(4).descripcion("Inactivo").activo(false).opcionDeRespuesta(escala).build();

        escala.setValores(List.of(valorAlto, valorBajo, valorInactivo, valorMedio));

        comp1 = Competencia.builder()
                .codigo("COMP-01").nombre("Trabajo en Equipo").tipo(TipoCompetencia.ACTITUDINAL).activa(true).build();
        comp2 = Competencia.builder()
                .codigo("COMP-02").nombre("Resolución Técnica").tipo(TipoCompetencia.TECNICA).activa(true).build();

        fac1 = Factor.builder().codigo("FAC-01").nombre("Comunicación").nroOrden(1).competencia(comp1).activo(true).build();
        fac2 = Factor.builder().codigo("FAC-02").nombre("Colaboración").nroOrden(2).competencia(comp1).activo(true).build();
        fac3 = Factor.builder().codigo("FAC-03").nombre("Análisis").nroOrden(1).competencia(comp2).activo(true).build();

        candidato = Candidato.builder()
                .nroCandidato(1006)
                .apellido("Pérez")
                .nombre("Juan")
                .tipoDocumento(TipoDocumento.DNI)
                .nroDocumento("35111222")
                .fechaNacimiento(LocalDate.of(1995, 5, 10))
                .genero(Genero.H)
                .nacionalidad("Argentina")
                .email("juan@test.com")
                .escolaridad("Universitario")
                .eliminado(false)
                .build();

        Puesto puesto = Puesto.builder()
                .codigo("PUE-DEV-JR")
                .nombre("Desarrollador Backend Junior")
                .empresa("TechSantaFe S.A.")
                .activo(true)
                .build();

        evaluacion = Evaluacion.builder()
                .id(UUID.randomUUID())
                .puesto(puesto)
                .fechaCreacion(LocalDate.now())
                .activa(true)
                .build();
    }

    @Nested
    @DisplayName("Ingreso, validaciones de acceso y Patrón State")
    class IngresoCuestionarioTests {

        @Test
        @DisplayName("Previsualiza ACTIVO sin iniciar el reloj, sin pasar a EN_PROCESO ni consumir acceso")
        void previsualizarCuestionario_desdeActivo_noIniciaRelojNiIncrementaAcceso() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "ACTIVO01", NombreEstadoCuestionario.ACTIVO, null, LocalDateTime.now().plusDays(7), 0, false);

            when(evaluacionDAO.obtenerCuestionarioPorClave("ACTIVO01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            InicioCuestionarioResponseDTO response = service.previsualizarCuestionario("activo01");

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.ACTIVO, response.getEstado()),
                    () -> assertEquals(0, response.getCantidadAccesos()),
                    () -> assertNull(response.getFechaHoraInicio()),
                    () -> assertEquals(configuracion.getTiempoMaximo() * 60L, response.getTiempoRestanteSegundos()),
                    () -> assertEquals(1, response.getBloquePendiente().getNroBloque())
            );
            verify(evaluacionDAO, never()).actualizarEstado(any());
        }

        @Test
        @DisplayName("Previsualiza EN_PROCESO válido sin consumir un acceso adicional")
        void previsualizarCuestionario_enProcesoValido_noIncrementaAcceso() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "PROCES01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusDays(5), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorClave("PROCES01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            InicioCuestionarioResponseDTO response = service.previsualizarCuestionario("PROCES01");

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.EN_PROCESO, response.getEstado()),
                    () -> assertEquals(1, response.getCantidadAccesos()),
                    () -> assertEquals(2, response.getBloquePendiente().getNroBloque())
            );
            verify(evaluacionDAO, never()).actualizarEstado(any());
        }

        @Test
        @DisplayName("Previsualiza ACTIVO vencido -> pasa a SIN_CONTESTAR y lanza CuestionarioBloqueadoException")
        void previsualizarCuestionario_activoVencido_pasaASinContestar() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "VENCID01", NombreEstadoCuestionario.ACTIVO, null, LocalDateTime.now().minusDays(2), 0, false);

            when(evaluacionDAO.obtenerCuestionarioPorClave("VENCID01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            assertThrows(CuestionarioBloqueadoException.class, () -> service.previsualizarCuestionario("VENCID01"));
            assertEquals(NombreEstadoCuestionario.SIN_CONTESTAR, cuestionario.getNombreEstado());
            verify(evaluacionDAO).actualizarEstado(cuestionario);
        }

        @Test
        @DisplayName("Previsualiza COMPLETO -> rechaza con CuestionarioBloqueadoException")
        void previsualizarCuestionario_yaCompleto_lanzaBloqueado() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "COMPLE01", NombreEstadoCuestionario.COMPLETO,
                    LocalDateTime.now().minusHours(2), LocalDateTime.now().minusHours(1), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorClave("COMPLE01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            assertThrows(CuestionarioBloqueadoException.class, () -> service.previsualizarCuestionario("COMPLE01"));
            verify(evaluacionDAO, never()).actualizarEstado(any());
        }

        @Test
        @DisplayName("Inicia cuestionario ACTIVO -> EN_PROCESO, fija fechaHoraInicio e incrementa acceso")
        void iniciarYObtenerSesion_desdeActivo_transicionaAEnProcesoYRetornaPrimerBloque() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "ACTIVO01", NombreEstadoCuestionario.ACTIVO, null, LocalDateTime.now().plusDays(7), 0, false);

            when(evaluacionDAO.obtenerCuestionarioPorClave("ACTIVO01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            InicioCuestionarioResponseDTO response = service.iniciarYObtenerSesion("  activo01 ");

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.EN_PROCESO, response.getEstado()),
                    () -> assertEquals(1, response.getCantidadAccesos()),
                    () -> assertNotNull(response.getFechaHoraInicio()),
                    () -> assertEquals("Pérez, Juan", response.getNombreCompletoCandidato()),
                    () -> assertEquals("DNI 35111222", response.getDocumentoCandidato()),
                    () -> assertEquals(2, response.getTotalBloques()),
                    () -> assertEquals(0, response.getBloquesContestados()),
                    () -> assertEquals(1, response.getBloquePendiente().getNroBloque()),
                    () -> assertEquals(3, response.getBloquePendiente().getPreguntas().getFirst().getOpciones().size(),
                            "Solo deben incluirse valores activos ordenados"),
                    () -> assertEquals(1, response.getBloquePendiente().getPreguntas().getFirst().getOpciones().getFirst().getOrden())
            );
            verify(evaluacionDAO).actualizarEstado(cuestionario);
        }

        @Test
        @DisplayName("Reingresa cuestionario EN_PROCESO dentro de plazo y retoma en bloque pendiente")
        void iniciarCuestionario_enProcesoValido_retomaEIncrementaAcceso() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "PROCES01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusDays(5), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorClave("PROCES01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            InicioCuestionarioResponseDTO response = service.iniciarYObtenerSesion("PROCES01");

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.EN_PROCESO, response.getEstado()),
                    () -> assertEquals(2, response.getCantidadAccesos()),
                    () -> assertEquals(1, response.getBloquesContestados()),
                    () -> assertEquals(2, response.getBloquePendiente().getNroBloque()),
                    () -> assertTrue(response.getBloquePendiente().isUltimoBloque())
            );
        }

        @Test
        @DisplayName("Bloquea ACTIVO con vigencia expirada -> SIN_CONTESTAR y lanza CuestionarioBloqueadoException")
        void iniciarCuestionario_activoConVigenciaVencida_pasaASinContestar() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "VENCID01", NombreEstadoCuestionario.ACTIVO, null, LocalDateTime.now().minusDays(2), 0, false);

            when(evaluacionDAO.obtenerCuestionarioPorClave("VENCID01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            CuestionarioBloqueadoException ex = assertThrows(
                    CuestionarioBloqueadoException.class,
                    () -> service.iniciarCuestionario("VENCID01")
            );

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.SIN_CONTESTAR, cuestionario.getNombreEstado()),
                    () -> assertTrue(ex.getMessage().contains("SIN_CONTESTAR"))
            );
            verify(evaluacionDAO).actualizarEstado(cuestionario);
        }

        @Test
        @DisplayName("Bloquea EN_PROCESO por exceso de accesos -> INCOMPLETO y lanza CuestionarioBloqueadoException")
        void iniciarCuestionario_excesoAccesos_pasaAIncompleto() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "MAXACC01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusDays(5), 3, true);

            when(evaluacionDAO.obtenerCuestionarioPorClave("MAXACC01")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            CuestionarioBloqueadoException ex = assertThrows(
                    CuestionarioBloqueadoException.class,
                    () -> service.iniciarYObtenerSesion("MAXACC01")
            );

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.INCOMPLETO, cuestionario.getNombreEstado()),
                    () -> assertTrue(ex.getMessage().contains("máximo de accesos"))
            );
            verify(evaluacionDAO).actualizarEstado(cuestionario);
        }

        @Test
        @DisplayName("Bloquea EN_PROCESO por tiempo agotado -> INCOMPLETO y lanza CuestionarioBloqueadoException")
        void iniciarCuestionario_tiempoVencido_pasaAIncompleto() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "TARDE001", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(90), LocalDateTime.now().plusDays(1), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorClave("TARDE001")).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            CuestionarioBloqueadoException ex = assertThrows(
                    CuestionarioBloqueadoException.class,
                    () -> service.iniciarYObtenerSesion("TARDE001")
            );

            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.INCOMPLETO, cuestionario.getNombreEstado()),
                    () -> assertTrue(ex.getMessage().contains("tiempo máximo"))
            );
            verify(evaluacionDAO).actualizarEstado(cuestionario);
        }

        @Test
        @DisplayName("Bloquea cuestionario ya COMPLETO, INCOMPLETO o SIN_CONTESTAR sin re-actualizar estado")
        void iniciarCuestionario_estadosTerminales_lanzaBloqueadoSinActualizarEstado() {
            Cuestionario completo = crearCuestionarioDosBloques(
                    "COMPLE01", NombreEstadoCuestionario.COMPLETO,
                    LocalDateTime.now().minusDays(2), LocalDateTime.now().minusDays(1), 1, true);
            Cuestionario incompleto = crearCuestionarioDosBloques(
                    "INCOMP01", NombreEstadoCuestionario.INCOMPLETO,
                    LocalDateTime.now().minusDays(2), LocalDateTime.now().plusDays(1), 2, true);
            Cuestionario sinContestar = crearCuestionarioDosBloques(
                    "SINCON01", NombreEstadoCuestionario.SIN_CONTESTAR,
                    null, LocalDateTime.now().minusDays(1), 0, false);

            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));
            when(evaluacionDAO.obtenerCuestionarioPorClave("COMPLE01")).thenReturn(Optional.of(completo));
            when(evaluacionDAO.obtenerCuestionarioPorClave("INCOMP01")).thenReturn(Optional.of(incompleto));
            when(evaluacionDAO.obtenerCuestionarioPorClave("SINCON01")).thenReturn(Optional.of(sinContestar));

            assertAll(
                    () -> assertThrows(CuestionarioBloqueadoException.class, () -> service.iniciarCuestionario("COMPLE01")),
                    () -> assertThrows(CuestionarioBloqueadoException.class, () -> service.iniciarCuestionario("INCOMP01")),
                    () -> assertThrows(CuestionarioBloqueadoException.class, () -> service.iniciarCuestionario("SINCON01"))
            );
            verify(evaluacionDAO, never()).actualizarEstado(any());
        }

        @Test
        @DisplayName("Valida clave nula/inválida, clave inexistente y ausencia de configuración")
        void iniciarCuestionario_entradasInvalidasONoEncontradas_lanzaExcepcion() {
            assertThrows(IllegalArgumentException.class, () -> service.iniciarCuestionario("  "));
            assertThrows(IllegalArgumentException.class, () -> service.iniciarCuestionario("ABC"));
            verifyNoInteractions(evaluacionDAO);

            when(evaluacionDAO.obtenerCuestionarioPorClave("NOEXISTE")).thenReturn(Optional.empty());
            assertThrows(EntityNotFoundException.class, () -> service.iniciarCuestionario("NOEXISTE"));

            Cuestionario valido = crearCuestionarioDosBloques(
                    "ACTIVO01", NombreEstadoCuestionario.ACTIVO, null, LocalDateTime.now().plusDays(1), 0, false);
            when(evaluacionDAO.obtenerCuestionarioPorClave("ACTIVO01")).thenReturn(Optional.of(valido));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.empty());

            assertThrows(EntityNotFoundException.class, () -> service.iniciarCuestionario("ACTIVO01"));
        }
    }

    @Nested
    @DisplayName("Wizard por bloques sin retroceso y guardado incremental")
    class WizardBloquesTests {

        @Test
        @DisplayName("obtenerBloqueActual devuelve el primer bloque pendiente y falla si venció el tiempo")
        void obtenerBloqueActual_flujoNormalYTiempoVencido() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "PROCES01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusDays(1), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            BloqueActualResponseDTO actual = service.obtenerBloqueActual(CUEST_ID);
            assertAll(
                    () -> assertEquals(2, actual.getBloqueActual().getNroBloque()),
                    () -> assertEquals(1, actual.getBloquesContestados()),
                    () -> assertEquals(2, actual.getTotalBloques())
            );

            Cuestionario vencido = crearCuestionarioDosBloques(
                    "TARDE001", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(75), LocalDateTime.now().plusDays(1), 1, true);
            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(vencido));

            assertThrows(CuestionarioBloqueadoException.class, () -> service.obtenerBloqueActual(CUEST_ID));
            assertEquals(NombreEstadoCuestionario.INCOMPLETO, vencido.getNombreEstado());
            verify(evaluacionDAO).actualizarEstado(vencido);
        }

        @Test
        @DisplayName("Responder primer bloque guarda respuestas y avanza al segundo sin finalizar aún")
        void responderBloque_primerBloque_guardaYDevuelveSiguienteBloque() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "ACTIVO01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusDays(2), 1, false);

            BloqueCuestionario bloque1 = cuestionario.getBloques().getFirst();
            Map<UUID, UUID> respuestas = new LinkedHashMap<>();
            for (PreguntaSeleccionada ps : bloque1.getPreguntas()) {
                respuestas.put(ps.getId(), VAL_ALTO_ID);
            }

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            RespuestasBloqueDTO dto = RespuestasBloqueDTO.builder()
                    .cuestionarioId(CUEST_ID)
                    .bloqueNro(1)
                    .respuestas(respuestas)
                    .build();

            RespuestaBloqueResponseDTO resp = service.responderBloque(dto);

            assertAll(
                    () -> assertFalse(resp.isFinalizado()),
                    () -> assertEquals(NombreEstadoCuestionario.EN_PROCESO, resp.getEstado()),
                    () -> assertEquals(1, resp.getBloqueRespondidoNro()),
                    () -> assertEquals(1, resp.getBloquesContestados()),
                    () -> assertTrue(bloque1.estaContestado()),
                    () -> assertNotNull(resp.getSiguienteBloque()),
                    () -> assertEquals(2, resp.getSiguienteBloque().getNroBloque())
            );
            verify(evaluacionDAO).guardarBloque(cuestionario, bloque1);
            verify(evaluacionDAO, never()).guardarResultados(any(), any());
        }

        @Test
        @DisplayName("Rechaza re-envío de bloque ya contestado (sin retroceso) y salto de bloque")
        void responderBloque_bloqueContestadoOSalto_lanzaCuestionarioBloqueado() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "PROCES01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusDays(2), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            PreguntaSeleccionada psBloque1 = cuestionario.getBloques().getFirst().getPreguntas().getFirst();

            RespuestasBloqueDTO intentoRetroceso = RespuestasBloqueDTO.builder()
                    .cuestionarioId(CUEST_ID)
                    .bloqueNro(1)
                    .respuestas(Map.of(psBloque1.getId(), VAL_ALTO_ID))
                    .build();

            CuestionarioBloqueadoException exRetroceso = assertThrows(
                    CuestionarioBloqueadoException.class,
                    () -> service.responderBloque(intentoRetroceso)
            );
            assertTrue(exRetroceso.getMessage().contains("retroceder"));

            // Ahora simulamos bloque 1 pendiente e intento enviar bloque 2 directamente
            Cuestionario enBloque1 = crearCuestionarioDosBloques(
                    "ACTIVO01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusDays(2), 1, false);
            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(enBloque1));

            RespuestasBloqueDTO intentoSalto = RespuestasBloqueDTO.builder()
                    .cuestionarioId(CUEST_ID)
                    .bloqueNro(2)
                    .respuestas(Map.of(enBloque1.getBloques().get(1).getPreguntas().getFirst().getId(), VAL_ALTO_ID))
                    .build();

            assertThrows(CuestionarioBloqueadoException.class, () -> service.responderBloque(intentoSalto));
            verify(evaluacionDAO, never()).guardarBloque(any(), any());
        }

        @Test
        @DisplayName("Rechaza bloque incompleto o con opción inválida sin guardar cambios")
        void responderBloque_bloqueIncompletoOOpcionInvalida_lanzaIllegalArgumentException() {
            Cuestionario cuestionario = crearCuestionarioDosBloques(
                    "PROCES01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusDays(2), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            BloqueCuestionario bloque2 = cuestionario.getBloques().get(1);
            PreguntaSeleccionada primeraDeBloque2 = bloque2.getPreguntas().getFirst();

            // Falta responder la segunda pregunta del bloque 2
            RespuestasBloqueDTO incompleto = RespuestasBloqueDTO.builder()
                    .cuestionarioId(CUEST_ID)
                    .bloqueNro(2)
                    .respuestas(Map.of(primeraDeBloque2.getId(), VAL_ALTO_ID))
                    .build();

            assertThrows(IllegalArgumentException.class, () -> service.responderBloque(incompleto));

            // Opción que no pertenece a la escala (o está inactiva)
            Map<UUID, UUID> conOpcionInvalida = new LinkedHashMap<>();
            conOpcionInvalida.put(bloque2.getPreguntas().get(0).getId(), VAL_INACTIVO_ID);
            conOpcionInvalida.put(bloque2.getPreguntas().get(1).getId(), VAL_ALTO_ID);

            RespuestasBloqueDTO opcionInvalida = RespuestasBloqueDTO.builder()
                    .cuestionarioId(CUEST_ID)
                    .bloqueNro(2)
                    .respuestas(conOpcionInvalida)
                    .build();

            assertThrows(IllegalArgumentException.class, () -> service.responderBloque(opcionInvalida));
            assertFalse(bloque2.estaContestado());
            verify(evaluacionDAO, never()).guardarBloque(any(), any());
        }

        @Test
        @DisplayName("Valida entradas nulas, estados no EN_PROCESO, tiempo vencido en responderBloque y uso de preguntaId")
        void responderBloqueYBloqueActual_casosBorde_validadosCorrectamente() {
            assertAll(
                    () -> assertThrows(IllegalArgumentException.class, () -> service.responderBloque(null)),
                    () -> assertThrows(IllegalArgumentException.class, () -> service.responderBloque(new RespuestasBloqueDTO())),
                    () -> assertThrows(IllegalArgumentException.class, () -> service.responderBloque(
                            RespuestasBloqueDTO.builder().cuestionarioId(CUEST_ID).bloqueNro(1).respuestas(Map.of()).build())),
                    () -> assertThrows(IllegalArgumentException.class, () -> service.obtenerBloqueActual(null)),
                    () -> assertThrows(IllegalArgumentException.class, () -> service.finalizarCuestionario(null))
            );

            // obtenerBloqueActual en estado distinto a EN_PROCESO
            Cuestionario completo = crearCuestionarioDosBloques(
                    "COMPLE01", NombreEstadoCuestionario.COMPLETO,
                    LocalDateTime.now().minusDays(2), LocalDateTime.now().minusDays(1), 1, true);
            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(completo));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));
            assertThrows(CuestionarioBloqueadoException.class, () -> service.obtenerBloqueActual(CUEST_ID));

            // Bloque inexistente
            Cuestionario enProceso = crearCuestionarioDosBloques(
                    "ACTIVO01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusDays(2), 1, false);
            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(enProceso));
            assertThrows(EntityNotFoundException.class, () -> service.responderBloque(
                    RespuestasBloqueDTO.builder()
                            .cuestionarioId(CUEST_ID)
                            .bloqueNro(99)
                            .respuestas(Map.of(UUID.randomUUID(), VAL_ALTO_ID))
                            .build()));

            // Responder usando preguntaId como clave del mapa
            BloqueCuestionario bloque1 = enProceso.getBloques().getFirst();
            Map<UUID, UUID> porPreguntaId = new LinkedHashMap<>();
            for (PreguntaSeleccionada ps : bloque1.getPreguntas()) {
                porPreguntaId.put(ps.getPregunta().getId(), VAL_MEDIO_ID);
            }
            RespuestaBloqueResponseDTO respPorPregunta = service.responderBloque(
                    RespuestasBloqueDTO.builder()
                            .cuestionarioId(CUEST_ID)
                            .bloqueNro(1)
                            .respuestas(porPreguntaId)
                            .build());
            assertEquals(1, respPorPregunta.getBloquesContestados());
        }
    }

    @Nested
    @DisplayName("Cálculo matemático exacto de puntajes y cierre (COMPLETO)")
    class CalculoPuntajesYCierreTests {

        @Test
        @DisplayName("Responder último bloque calcula Factor=(suma/2) y Competencia=promedio, y cierra en COMPLETO")
        void responderBloque_ultimoBloque_calculaPuntajesExactosYFinalizaEnCompleto() {
            // Bloque 1 ya contestado con:
            //   FAC-01 (COMP-01): pregunta 1 = ALTO (6.0), pregunta 2 = MEDIO (3.0) => (6 + 3) / 2 = 4.5
            //   FAC-02 (COMP-01): pregunta 3 = ALTO (6.0), pregunta 4 = ALTO (6.0)  => (6 + 6) / 2 = 6.0
            //   Promedio COMP-01 => (4.5 + 6.0) / 2 = 5.25
            // Bloque 2 pendiente con:
            //   FAC-03 (COMP-02): pregunta 5 = MEDIO (3.0), pregunta 6 = BAJO (1.0) => (3 + 1) / 2 = 2.0
            //   Promedio COMP-02 => 2.0
            Cuestionario cuestionario = crearCuestionarioDosBloquesConDosCompetencias();
            BloqueCuestionario bloque2 = cuestionario.getBloques().get(1);

            Map<UUID, UUID> respuestasBloque2 = new LinkedHashMap<>();
            respuestasBloque2.put(bloque2.getPreguntas().get(0).getId(), VAL_MEDIO_ID); // 3.0
            respuestasBloque2.put(bloque2.getPreguntas().get(1).getId(), VAL_BAJO_ID);  // 1.0

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(cuestionario));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            RespuestaBloqueResponseDTO resp = service.responderBloque(RespuestasBloqueDTO.builder()
                    .cuestionarioId(CUEST_ID)
                    .bloqueNro(2)
                    .respuestas(respuestasBloque2)
                    .build());

            @SuppressWarnings("unchecked")
            ArgumentCaptor<List<ResultadoCompetencia>> resultadosCaptor = ArgumentCaptor.forClass(List.class);
            verify(evaluacionDAO).guardarResultados(eq(cuestionario), resultadosCaptor.capture());

            List<ResultadoCompetencia> guardados = resultadosCaptor.getValue();
            ResultadoCompetencia resComp1 = guardados.stream()
                    .filter(r -> "COMP-01".equals(r.getCompetencia().getCodigo()))
                    .findFirst()
                    .orElseThrow();
            ResultadoCompetencia resComp2 = guardados.stream()
                    .filter(r -> "COMP-02".equals(r.getCompetencia().getCodigo()))
                    .findFirst()
                    .orElseThrow();

            ResultadoFactor resFac1 = resComp1.getResultadosFactores().stream()
                    .filter(rf -> "FAC-01".equals(rf.getFactor().getCodigo()))
                    .findFirst()
                    .orElseThrow();
            ResultadoFactor resFac2 = resComp1.getResultadosFactores().stream()
                    .filter(rf -> "FAC-02".equals(rf.getFactor().getCodigo()))
                    .findFirst()
                    .orElseThrow();
            ResultadoFactor resFac3 = resComp2.getResultadosFactores().stream()
                    .filter(rf -> "FAC-03".equals(rf.getFactor().getCodigo()))
                    .findFirst()
                    .orElseThrow();

            assertAll(
                    () -> assertTrue(resp.isFinalizado()),
                    () -> assertEquals(NombreEstadoCuestionario.COMPLETO, resp.getEstado()),
                    () -> assertNotNull(resp.getFechaFin()),
                    () -> assertNull(resp.getSiguienteBloque()),
                    () -> assertEquals(2, guardados.size()),
                    () -> assertEquals(4.5f, resFac1.getPuntajeObtenido(), 0.001f),
                    () -> assertEquals(6.0f, resFac2.getPuntajeObtenido(), 0.001f),
                    () -> assertEquals(5.25f, resComp1.getPuntajeObtenido(), 0.001f),
                    () -> assertEquals(2.0f, resFac3.getPuntajeObtenido(), 0.001f),
                    () -> assertEquals(2.0f, resComp2.getPuntajeObtenido(), 0.001f)
            );
        }

        @Test
        @DisplayName("finalizarCuestionarioPorId finaliza cuestionario con todos los bloques contestados y falla si hay pendientes")
        void finalizarCuestionarioPorId_casosValidoYConPendientes() {
            Cuestionario incompletoEnBloques = crearCuestionarioDosBloques(
                    "PROCES01", NombreEstadoCuestionario.EN_PROCESO,
                    LocalDateTime.now().minusMinutes(5), LocalDateTime.now().plusDays(1), 1, true);

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(incompletoEnBloques));
            when(configuracionDAO.obtenerConfiguracionCuestionario()).thenReturn(Optional.of(configuracion));

            assertThrows(IllegalStateException.class, () -> service.finalizarCuestionarioPorId(CUEST_ID));

            // Ahora todos contestados
            Cuestionario listoParaCerrar = crearCuestionarioDosBloquesConDosCompetencias();
            BloqueCuestionario bloque2 = listoParaCerrar.getBloques().get(1);
            bloque2.getPreguntas().get(0).setValorElegido(valorAlto);
            bloque2.getPreguntas().get(1).setValorElegido(valorAlto);
            bloque2.marcarContestado();

            when(evaluacionDAO.obtenerCuestionarioPorId(CUEST_ID)).thenReturn(Optional.of(listoParaCerrar));

            FinalizacionCuestionarioResponseDTO fin = service.finalizarCuestionarioPorId(CUEST_ID);
            assertAll(
                    () -> assertEquals(NombreEstadoCuestionario.COMPLETO, fin.getEstado()),
                    () -> assertEquals(2, fin.getCantidadCompetenciasEvaluadas()),
                    () -> assertEquals(3, fin.getCantidadFactoresEvaluados())
            );
        }
    }

    // =========================================================================
    // Helpers de construcción de fixtures de dominio
    // =========================================================================

    // Métodos auxiliares para armar cuestionarios de prueba sin repetir código en cada test
    private Pregunta crearPregunta(String nombre, Factor factor) {
        Pregunta pregunta = Pregunta.builder()
                .id(UUID.randomUUID())
                .nombre(nombre)
                .enunciado("Enunciado " + nombre)
                .tipoPregunta(TipoPregunta.SINGLE_CHOICE)
                .factor(factor)
                .opcionDeRespuesta(escala)
                .activa(true)
                .ponderacionesValores(new ArrayList<>())
                .build();

        pregunta.setPonderacionesValores(List.of(
                PreguntaValorOpcion.builder().id(UUID.randomUUID()).pregunta(pregunta).valorOpcion(valorBajo).ponderacion(1.0).build(),
                PreguntaValorOpcion.builder().id(UUID.randomUUID()).pregunta(pregunta).valorOpcion(valorMedio).ponderacion(3.0).build(),
                PreguntaValorOpcion.builder().id(UUID.randomUUID()).pregunta(pregunta).valorOpcion(valorAlto).ponderacion(6.0).build()
        ));
        return pregunta;
    }

    private Cuestionario crearCuestionarioDosBloques(
            String clave,
            NombreEstadoCuestionario estado,
            LocalDateTime fechaHoraInicio,
            LocalDateTime fechaFin,
            int accesos,
            boolean bloque1Contestado) {

        Cuestionario cuestionario = Cuestionario.builder()
                .id(CUEST_ID)
                .clave(clave)
                .candidato(candidato)
                .evaluacion(evaluacion)
                .fechaCreacion(LocalDateTime.now().minusDays(1))
                .fechaHoraInicio(fechaHoraInicio)
                .fechaFin(fechaFin)
                .cantidadAccesos(accesos)
                .bloques(new ArrayList<>())
                .build();
        cuestionario.setNombreEstado(estado);

        BloqueCuestionario bloque1 = BloqueCuestionario.builder()
                .id(BLOQUE_1_ID)
                .cuestionario(cuestionario)
                .nroBloque(1)
                .cantidadPreguntas(2)
                .contestado(bloque1Contestado)
                .preguntas(new ArrayList<>())
                .build();
        Pregunta p1 = crearPregunta("P1", fac1);
        Pregunta p2 = crearPregunta("P2", fac1);
        bloque1.setPreguntas(List.of(
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque1)
                        .pregunta(p1).orden(1).valorElegido(bloque1Contestado ? valorAlto : null).build(),
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque1)
                        .pregunta(p2).orden(2).valorElegido(bloque1Contestado ? valorMedio : null).build()
        ));

        BloqueCuestionario bloque2 = BloqueCuestionario.builder()
                .id(BLOQUE_2_ID)
                .cuestionario(cuestionario)
                .nroBloque(2)
                .cantidadPreguntas(2)
                .contestado(false)
                .preguntas(new ArrayList<>())
                .build();
        Pregunta p3 = crearPregunta("P3", fac2);
        Pregunta p4 = crearPregunta("P4", fac2);
        bloque2.setPreguntas(List.of(
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque2)
                        .pregunta(p3).orden(1).build(),
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque2)
                        .pregunta(p4).orden(2).build()
        ));

        cuestionario.setBloques(List.of(bloque1, bloque2));
        return cuestionario;
    }

    private Cuestionario crearCuestionarioDosBloquesConDosCompetencias() {
        Cuestionario cuestionario = Cuestionario.builder()
                .id(CUEST_ID)
                .clave("ULTIMO01")
                .candidato(candidato)
                .evaluacion(evaluacion)
                .fechaCreacion(LocalDateTime.now().minusDays(1))
                .fechaHoraInicio(LocalDateTime.now().minusMinutes(15))
                .fechaFin(LocalDateTime.now().plusDays(5))
                .cantidadAccesos(1)
                .bloques(new ArrayList<>())
                .build();
        cuestionario.setNombreEstado(NombreEstadoCuestionario.EN_PROCESO);

        BloqueCuestionario bloque1 = BloqueCuestionario.builder()
                .id(BLOQUE_1_ID)
                .cuestionario(cuestionario)
                .nroBloque(1)
                .cantidadPreguntas(4)
                .contestado(true)
                .preguntas(new ArrayList<>())
                .build();
        bloque1.setPreguntas(List.of(
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque1)
                        .pregunta(crearPregunta("P1", fac1)).orden(1).valorElegido(valorAlto).build(),
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque1)
                        .pregunta(crearPregunta("P2", fac1)).orden(2).valorElegido(valorMedio).build(),
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque1)
                        .pregunta(crearPregunta("P3", fac2)).orden(3).valorElegido(valorAlto).build(),
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque1)
                        .pregunta(crearPregunta("P4", fac2)).orden(4).valorElegido(valorAlto).build()
        ));

        BloqueCuestionario bloque2 = BloqueCuestionario.builder()
                .id(BLOQUE_2_ID)
                .cuestionario(cuestionario)
                .nroBloque(2)
                .cantidadPreguntas(2)
                .contestado(false)
                .preguntas(new ArrayList<>())
                .build();
        bloque2.setPreguntas(List.of(
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque2)
                        .pregunta(crearPregunta("P5", fac3)).orden(1).build(),
                PreguntaSeleccionada.builder().id(UUID.randomUUID()).cuestionario(cuestionario).bloque(bloque2)
                        .pregunta(crearPregunta("P6", fac3)).orden(2).build()
        ));

        cuestionario.setBloques(List.of(bloque1, bloque2));
        return cuestionario;
    }
}
