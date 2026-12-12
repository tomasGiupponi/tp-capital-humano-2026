package com.grupo_3.tp_capital_humano.application.service;

import com.grupo_3.tp_capital_humano.application.dto.BajaPreguntaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearPreguntaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.ModificarPreguntaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PaginaDTO;
import com.grupo_3.tp_capital_humano.application.dto.PonderacionValorRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PreguntaDetalleDTO;
import com.grupo_3.tp_capital_humano.application.dto.PreguntaResumenDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.AuditoriaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.domain.exception.PonderacionInvalidaException;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import com.grupo_3.tp_capital_humano.domain.model.entities.PreguntaValorOpcion;
import com.grupo_3.tp_capital_humano.domain.model.entities.ValorOpcion;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoPregunta;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroAuditoria;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("Gestión de Preguntas - Tests Unitarios")
class GestionPreguntasServiceTest {

    private static final UUID VAL_1_ID = UUID.fromString("20000000-0000-0000-0000-000000000001");
    private static final UUID VAL_2_ID = UUID.fromString("20000000-0000-0000-0000-000000000002");
    private static final UUID VAL_3_ID = UUID.fromString("20000000-0000-0000-0000-000000000003");
    private static final UUID VAL_4_ID = UUID.fromString("20000000-0000-0000-0000-000000000004");
    private static final UUID VAL_5_ID = UUID.fromString("20000000-0000-0000-0000-000000000005");
    private static final UUID VAL_6_ID = UUID.fromString("20000000-0000-0000-0000-000000000006");
    private static final UUID VAL_7_ID = UUID.fromString("20000000-0000-0000-0000-000000000007");
    private static final UUID VAL_8_ID = UUID.fromString("20000000-0000-0000-0000-000000000008");
    private static final UUID PREG_1_ID = UUID.fromString("30000000-0000-0000-0000-000000000001");
    private static final UUID PREG_2_ID = UUID.fromString("30000000-0000-0000-0000-000000000002");
    private static final UUID PREG_3_ID = UUID.fromString("30000000-0000-0000-0000-000000000003");

    @Mock
    private PreguntaDAO preguntaDAO;

    @Mock
    private CompetenciaDAO competenciaDAO;

    @Mock
    private AuditoriaDAO auditoriaDAO;

    private RegistradorAuditoria registradorAuditoria;
    private GestionPreguntasServiceImpl service;

    @BeforeEach
    void setUp() {
        registradorAuditoria = new RegistradorAuditoria(auditoriaDAO);
        service = new GestionPreguntasServiceImpl(
                preguntaDAO,
                competenciaDAO,
                registradorAuditoria
        );
    }

    @Nested
    @DisplayName("CU 20 - Búsqueda paginada y filtros de preguntas")
    class BuscarPreguntasTests {

        @Test
        @DisplayName("Sin filtros devuelve página ordenada alfabéticamente y excluye inactivas")
        void buscarPreguntas_sinFiltros_devuelvePaginaOrdenadaYExcluyeInactivas() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcionConValores("OPC-FREC", "Frecuencia", List.of(
                    crearValor(VAL_1_ID, 1, "Nunca", true)
            ));
            Pregunta pregunta1 = crearPregunta(PREG_1_ID, "Z - Escucha activa", "¿Escucha?", factor, opcion, true, 10.0);
            Pregunta pregunta2 = crearPregunta(PREG_2_ID, "A - Claridad", "¿Explica con claridad?", factor, opcion, true, 10.0);
            Pregunta preguntaInactiva = crearPregunta(PREG_3_ID, "C - Baja lógica", "¿Inactiva?", factor, opcion, false, 10.0);

            when(preguntaDAO.buscar(null, null, ""))
                    .thenReturn(Arrays.asList(pregunta1, pregunta2, preguntaInactiva, null));

            PaginaDTO<PreguntaResumenDTO> paginaDTO = service.buscarPreguntas("", "", "", 0, 10);

            assertAll(
                    () -> assertEquals(2L, paginaDTO.getTotalElementos()),
                    () -> assertEquals(2, paginaDTO.getContenido().size(),
                            "El tamaño debe ser 2, dejando fuera a la pregunta inactiva."),
                    () -> assertEquals(pregunta2.getId(), paginaDTO.getContenido().getFirst().getId(),
                            "El primer elemento debe ordenarse alfabéticamente"),
                    () -> assertEquals("Trabajo en Equipo", paginaDTO.getContenido().getFirst().getNombreCompetencia()),
                    () -> assertEquals("Comunicación", paginaDTO.getContenido().getFirst().getNombreFactor()),
                    () -> assertEquals("Frecuencia", paginaDTO.getContenido().getFirst().getNombreOpcionRespuesta())
            );
        }

        @Test
        @DisplayName("Con competencia y factor resuelve filtros, aplica trim y pagina correctamente")
        void buscarPreguntas_conCompetenciaYFactor_resuelveFiltrosYDevuelvePaginaDTO() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcionConValores("OPC-FREC", "Frecuencia", List.of(
                    crearValor(VAL_1_ID, 1, "Nunca", true)
            ));

            Pregunta pregunta1 = crearPregunta(PREG_1_ID, "A - Escucha activa", "¿Escucha?", factor, opcion, true, 10.0);
            Pregunta pregunta2 = crearPregunta(PREG_2_ID, "B - Claridad", "¿Explica con claridad?", factor, opcion, true, 10.0);

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(comp, factor, "escucha"))
                    .thenReturn(Arrays.asList(pregunta1, pregunta2, null));

            PaginaDTO<PreguntaResumenDTO> paginaDTO =
                    service.buscarPreguntas("COMP-01", "FAC-01", "   escucha   ", 0, 1);

            verify(preguntaDAO).buscar(comp, factor, "escucha");
            assertAll(
                    () -> assertEquals(0, paginaDTO.getPagina()),
                    () -> assertEquals(1, paginaDTO.getTamanio()),
                    () -> assertEquals(2L, paginaDTO.getTotalElementos()),
                    () -> assertEquals(2, paginaDTO.getTotalPaginas()),
                    () -> assertEquals(1, paginaDTO.getContenido().size()),
                    () -> assertEquals(PREG_1_ID, paginaDTO.getContenido().getFirst().getId())
            );
        }

        @Test
        @DisplayName("Solo con código de factor resuelve el factor buscando entre todas las competencias")
        void buscarPreguntas_soloCodigoFactorSinCompetencia_resuelveFactorEntreCompetencias() {
            Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Competencia comp2 = crearCompetencia("COMP-02", "Resolución de Problemas", true);
            Factor fac1 = crearFactor("FAC-01", "Comunicación", comp1, true);
            Factor fac3 = crearFactor("FAC-03", "Pensamiento Analítico", comp2, true);

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp1, comp2));
            when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(fac1));
            when(competenciaDAO.obtenerFactores(comp2)).thenReturn(List.of(fac3));
            when(preguntaDAO.buscar(null, fac3, "")).thenReturn(List.of());

            PaginaDTO<PreguntaResumenDTO> paginaDTO = service.buscarPreguntas(null, "FAC-03", null, 0, 10);

            verify(preguntaDAO).buscar(null, fac3, "");
            assertEquals(0L, paginaDTO.getTotalElementos());
        }

        @Test
        @DisplayName("Normaliza tamaño 0 a 10 y tamaños mayores a 100 al tope de 100")
        void buscarPreguntas_tamanioCeroYMayorA100_normalizaTamanio() {
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());

            PaginaDTO<PreguntaResumenDTO> paginaConCero = service.buscarPreguntas(null, null, null, 0, 0);
            PaginaDTO<PreguntaResumenDTO> paginaConExceso = service.buscarPreguntas(null, null, null, 0, 500);

            assertEquals(10, paginaConCero.getTamanio());
            assertEquals(100, paginaConExceso.getTamanio());
        }

        @Test
        @DisplayName("Rechaza parámetros de paginación negativos o competencia/factor inexistentes")
        void buscarPreguntas_parametrosInvalidos_lanzaExcepcion() {
            assertThrows(IllegalArgumentException.class,
                    () -> service.buscarPreguntas(null, null, null, -1, 10));
            assertThrows(IllegalArgumentException.class,
                    () -> service.buscarPreguntas(null, null, null, 0, -5));

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of());
            assertThrows(EntityNotFoundException.class,
                    () -> service.buscarPreguntas("INEXISTENTE", null, null, 0, 10));

            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factorInactivo = crearFactor("INACTIVO", "Inactivo", comp, false);
            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factorInactivo));

            assertThrows(EntityNotFoundException.class,
                    () -> service.buscarPreguntas("COMP-01", "INACTIVO", null, 0, 10));
        }

        @Test
        @DisplayName("Si preguntaDAO.buscar devuelve null retorna una página vacía")
        void buscarPreguntas_daoRetornaNull_retornaPaginaVacia() {
            when(preguntaDAO.buscar(null, null, "")).thenReturn(null);

            PaginaDTO<PreguntaResumenDTO> paginaDTO = service.buscarPreguntas(null, null, null, 0, 10);

            assertAll(
                    () -> assertTrue(paginaDTO.getContenido().isEmpty()),
                    () -> assertEquals(0L, paginaDTO.getTotalElementos()),
                    () -> assertEquals(0, paginaDTO.getTotalPaginas())
            );
        }
    }

    @Nested
    @DisplayName("CU 21/22 - Consulta de detalle por ID")
    class ObtenerPorIdTests {

        @Test
        @DisplayName("Devuelve detalle completo con ponderaciones ordenadas ascendentemente por orden")
        void obtenerPorId_preguntaActiva_devuelveDetalleConPonderacionesOrdenadas() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            ValorOpcion v3 = crearValor(VAL_3_ID, 3, "Frecuentemente", true);
            ValorOpcion v1 = crearValor(VAL_1_ID, 1, "Nunca", true);
            ValorOpcion v2 = crearValor(VAL_2_ID, 2, "Rara vez", true);
            OpcionDeRespuesta opcion = crearOpcionConValores("OPC-FREC", "Frecuencia", List.of(v3, v1, v2));
            Pregunta pregunta = crearPregunta(PREG_1_ID, "Escucha activa", "¿Escucha?", factor, opcion, true, 5.0, 2.0, 3.0);

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(pregunta));

            PreguntaDetalleDTO detalle = service.obtenerPorId(PREG_1_ID);

            assertAll(
                    () -> assertEquals(PREG_1_ID, detalle.getId()),
                    () -> assertEquals("COMP-01", detalle.getCodigoCompetencia()),
                    () -> assertEquals("FAC-01", detalle.getCodigoFactor()),
                    () -> assertEquals("OPC-FREC", detalle.getCodigoOpcionRespuesta()),
                    () -> assertEquals(3, detalle.getPonderaciones().size()),
                    () -> assertEquals(1, detalle.getPonderaciones().get(0).getOrden()),
                    () -> assertEquals(VAL_1_ID, detalle.getPonderaciones().get(0).getIdValorOpcion()),
                    () -> assertEquals("Nunca", detalle.getPonderaciones().get(0).getDescripcion()),
                    () -> assertEquals(2.0, detalle.getPonderaciones().get(0).getPonderacion()),
                    () -> assertEquals(2, detalle.getPonderaciones().get(1).getOrden()),
                    () -> assertEquals(3, detalle.getPonderaciones().get(2).getOrden())
            );
        }

        @Test
        @DisplayName("Rechaza ID nulo con IllegalArgumentException sin consultar el DAO")
        void obtenerPorId_idNulo_lanzaIllegalArgumentException() {
            assertThrows(IllegalArgumentException.class, () -> service.obtenerPorId(null));
            verifyNoInteractions(preguntaDAO);
        }

        @Test
        @DisplayName("Lanza EntityNotFoundException cuando el ID no existe")
        void obtenerPorId_noEncontrada_lanzaEntityNotFoundException() {
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());

            assertThrows(EntityNotFoundException.class, () -> service.obtenerPorId(PREG_1_ID));
        }
    }

    @Nested
    @DisplayName("CU 21 - Alta de preguntas y regla suma = 10")
    class DarDeAltaPreguntaTests {

        @Test
        @DisplayName("Con suma igual a 10 normaliza textos, persiste y retorna el detalle")
        void darDeAltaPregunta_sumaIgualA10_persisteYRetornaDetalle() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            CrearPreguntaRequestDTO request = crearRequestAlta(
                    "  Escucha en reuniones  ",
                    "  ¿Espera su turno para hablar?  ",
                    "   ",
                    "OPC-FREC",
                    List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 0.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 1.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 3.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 6.0)
                    )
            );

            PreguntaDetalleDTO resultado = service.darDeAltaPregunta(request);

            ArgumentCaptor<Pregunta> captor = ArgumentCaptor.forClass(Pregunta.class);
            verify(preguntaDAO).guardar(captor.capture());
            Pregunta guardada = captor.getValue();

            assertAll(
                    () -> assertEquals("Escucha en reuniones", guardada.getNombre()),
                    () -> assertEquals("¿Espera su turno para hablar?", guardada.getEnunciado()),
                    () -> assertNull(guardada.getDescripcion()),
                    () -> assertEquals(TipoPregunta.SINGLE_CHOICE, guardada.getTipoPregunta()),
                    () -> assertTrue(guardada.isActiva()),
                    () -> assertEquals(4, guardada.getPonderacionesValores().size()),
                    () -> assertTrue(guardada.getPonderacionesValores().stream()
                            .allMatch(pvo -> pvo.getPregunta() == guardada)),
                    () -> assertEquals(10.0, resultado.getPonderaciones().stream()
                            .mapToDouble(p -> p.getPonderacion()).sum())
            );
        }

        @Test
        @DisplayName("Rechaza el alta con PonderacionInvalidaException cuando la suma es 9")
        void darDeAltaPregunta_sumaIgualA9_lanzaPonderacionInvalidaException() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            CrearPreguntaRequestDTO request = crearRequestAlta(
                    "Pregunta suma 9",
                    "¿Enunciado?",
                    null,
                    "OPC-FREC",
                    List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 0.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 1.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 3.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 5.0)
                    )
            );

            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(request));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza el alta con PonderacionInvalidaException cuando la suma es 11")
        void darDeAltaPregunta_sumaIgualA11_lanzaPonderacionInvalidaException() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            CrearPreguntaRequestDTO request = crearRequestAlta(
                    "Pregunta suma 11",
                    "¿Enunciado?",
                    null,
                    "OPC-FREC",
                    List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 1.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 1.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 3.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 6.0)
                    )
            );

            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(request));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza ponderaciones negativas o mayores a 10")
        void darDeAltaPregunta_ponderacionNegativaOMayorA10_lanzaPonderacionInvalidaException() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            CrearPreguntaRequestDTO requestNegativo = crearRequestAlta(
                    "Pregunta negativa",
                    "¿Enunciado?",
                    null,
                    "OPC-FREC",
                    List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, -1.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 5.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 3.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 3.0)
                    )
            );
            CrearPreguntaRequestDTO requestMayor = crearRequestAlta(
                    "Pregunta mayor",
                    "¿Enunciado?",
                    null,
                    "OPC-FREC",
                    List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 11.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 0.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 0.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 0.0)
                    )
            );

            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(requestNegativo));
            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(requestMayor));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza valores incompletos, repetidos o ajenos a la opción seleccionada")
        void darDeAltaPregunta_valoresIncompletosORepetidos_lanzaPonderacionInvalidaException() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            CrearPreguntaRequestDTO listaVacia = crearRequestAlta(
                    "Lista vacía", "¿Enunciado?", null, "OPC-FREC", Collections.emptyList());
            CrearPreguntaRequestDTO incompleta = crearRequestAlta(
                    "Incompleta", "¿Enunciado?", null, "OPC-FREC", List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 2.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 3.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 5.0)
                    ));
            CrearPreguntaRequestDTO repetida = crearRequestAlta(
                    "Repetida", "¿Enunciado?", null, "OPC-FREC", List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_1_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_3_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_4_ID, 2.5)
                    ));
            CrearPreguntaRequestDTO ajena = crearRequestAlta(
                    "Ajena", "¿Enunciado?", null, "OPC-FREC", List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_2_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_3_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_8_ID, 2.5)
                    ));

            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(listaVacia));
            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(incompleta));
            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(repetida));
            assertThrows(PonderacionInvalidaException.class, () -> service.darDeAltaPregunta(ajena));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza nombre repetido o enunciado repetido dentro del mismo factor")
        void darDeAltaPregunta_nombreOEnunciadoDuplicado_lanzaIllegalArgumentException() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");
            Pregunta existente = crearPregunta(
                    PREG_1_ID, "Escucha activa", "¿Espera antes de hablar?", factor, opcion, true, 0, 1, 3, 6);

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(existente));

            CrearPreguntaRequestDTO mismoNombre = crearRequestAlta(
                    "ESCUCHA ACTIVA", "¿Otro enunciado?", null, "OPC-FREC", List.of());
            CrearPreguntaRequestDTO mismoEnunciado = crearRequestAlta(
                    "Nombre nuevo", "¿espera antes de hablar?", null, "OPC-FREC", List.of());

            assertThrows(IllegalArgumentException.class, () -> service.darDeAltaPregunta(mismoNombre));
            assertThrows(IllegalArgumentException.class, () -> service.darDeAltaPregunta(mismoEnunciado));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza request nulo o campos obligatorios en blanco")
        void darDeAltaPregunta_requestNuloOCamposEnBlanco_lanzaIllegalArgumentException() {
            assertThrows(IllegalArgumentException.class, () -> service.darDeAltaPregunta(null));

            CrearPreguntaRequestDTO nombreBlanco = crearRequestAlta(
                    "   ", "¿Enunciado?", null, "OPC-FREC", List.of());
            assertThrows(IllegalArgumentException.class, () -> service.darDeAltaPregunta(nombreBlanco));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Falla si la opción de respuesta no existe o no posee valores activos")
        void darDeAltaPregunta_opcionInexistenteOSinValoresActivos_lanzaExcepcion() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);

            when(competenciaDAO.buscarPorNombre("")).thenReturn(List.of(comp));
            when(competenciaDAO.obtenerFactores(comp)).thenReturn(List.of(factor));
            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of());

            CrearPreguntaRequestDTO requestInexistente = crearRequestAlta(
                    "Pregunta válida", "¿Enunciado?", null, "OPC-NO-EXISTE", List.of());
            assertThrows(EntityNotFoundException.class, () -> service.darDeAltaPregunta(requestInexistente));

            OpcionDeRespuesta opcionSinActivos = crearOpcionConValores("OPC-VACIA", "Sin activos", List.of(
                    crearValor(VAL_1_ID, 1, "Inactivo", false)
            ));
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcionSinActivos));

            CrearPreguntaRequestDTO requestSinValores = crearRequestAlta(
                    "Pregunta válida", "¿Enunciado?", null, "OPC-VACIA", List.of());
            assertThrows(IllegalArgumentException.class, () -> service.darDeAltaPregunta(requestSinValores));
            verify(preguntaDAO, never()).guardar(any());
        }
    }

    @Nested
    @DisplayName("CU 22 - Modificación de preguntas y ponderaciones")
    class ModificarPreguntaTests {

        @Test
        @DisplayName("Misma opción y suma = 10 actualiza ponderaciones in-place y guarda")
        void modificarPregunta_mismaOpcionYSuma10_actualizaInPlaceYGuarda() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");
            Pregunta existente = crearPregunta(
                    PREG_1_ID, "Escucha activa", "¿Escucha?", factor, opcion, true, 0.0, 1.0, 3.0, 6.0);
            PreguntaValorOpcion primeraFilaOriginal = existente.getPonderacionesValores().getFirst();

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(existente));
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            ModificarPreguntaRequestDTO request = ModificarPreguntaRequestDTO.builder()
                    .nombre("Escucha activa")
                    .enunciado("¿Escucha atentamente a sus pares?")
                    .descripcion("Actualizada")
                    .codigoOpcionRespuesta("OPC-FREC")
                    .ponderaciones(List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 1.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 2.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 3.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 4.0)
                    ))
                    .build();

            PreguntaDetalleDTO detalle = service.modificarPregunta(PREG_1_ID, request);

            verify(preguntaDAO).guardar(existente);
            assertAll(
                    () -> assertSame(primeraFilaOriginal, existente.getPonderacionesValores().getFirst()),
                    () -> assertEquals(1.0, primeraFilaOriginal.getPonderacion()),
                    () -> assertEquals("¿Escucha atentamente a sus pares?", detalle.getEnunciado()),
                    () -> assertEquals(4.0, detalle.getPonderaciones().get(3).getPonderacion())
            );
        }

        @Test
        @DisplayName("Cambiando a otra opción de respuesta con suma = 10 reemplaza las ponderaciones")
        void modificarPregunta_cambiaOpcionDeRespuestaYSuma10_reemplazaPonderaciones() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcionFrec = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");
            OpcionDeRespuesta opcionAcue = crearOpcionConValores("OPC-ACUE", "Escala de Acuerdo", List.of(
                    crearValor(VAL_5_ID, 1, "Totalmente en desacuerdo", true),
                    crearValor(VAL_6_ID, 2, "En desacuerdo", true),
                    crearValor(VAL_7_ID, 3, "De acuerdo", true),
                    crearValor(VAL_8_ID, 4, "Totalmente de acuerdo", true)
            ));
            Pregunta existente = crearPregunta(
                    PREG_1_ID, "Escucha activa", "¿Escucha?", factor, opcionFrec, true, 0.0, 1.0, 3.0, 6.0);

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(existente));
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcionFrec, opcionAcue));

            ModificarPreguntaRequestDTO request = ModificarPreguntaRequestDTO.builder()
                    .nombre("Escucha activa modificada")
                    .enunciado("Me esfuerzo por escuchar antes de opinar.")
                    .codigoOpcionRespuesta("OPC-ACUE")
                    .ponderaciones(List.of(
                            new PonderacionValorRequestDTO(VAL_5_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_6_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_7_ID, 2.5),
                            new PonderacionValorRequestDTO(VAL_8_ID, 2.5)
                    ))
                    .build();

            PreguntaDetalleDTO detalle = service.modificarPregunta(PREG_1_ID, request);

            verify(preguntaDAO).guardar(existente);
            assertAll(
                    () -> assertEquals("OPC-ACUE", existente.getOpcionDeRespuesta().getCodigo()),
                    () -> assertEquals(4, existente.getPonderacionesValores().size()),
                    () -> assertEquals("OPC-ACUE", detalle.getCodigoOpcionRespuesta()),
                    () -> assertEquals(VAL_5_ID, detalle.getPonderaciones().get(0).getIdValorOpcion()),
                    () -> assertEquals(2.5, detalle.getPonderaciones().get(0).getPonderacion())
            );
        }

        @Test
        @DisplayName("Rechaza modificación con PonderacionInvalidaException si la suma no es 10")
        void modificarPregunta_sumaDistintaDe10_lanzaPonderacionInvalidaExceptionYNoGuarda() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");
            Pregunta existente = crearPregunta(
                    PREG_1_ID, "Escucha activa", "¿Escucha?", factor, opcion, true, 0.0, 1.0, 3.0, 6.0);

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(existente));
            when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcion));

            ModificarPreguntaRequestDTO request = ModificarPreguntaRequestDTO.builder()
                    .nombre("Escucha activa")
                    .enunciado("¿Escucha?")
                    .codigoOpcionRespuesta("OPC-FREC")
                    .ponderaciones(List.of(
                            new PonderacionValorRequestDTO(VAL_1_ID, 1.0),
                            new PonderacionValorRequestDTO(VAL_2_ID, 2.0),
                            new PonderacionValorRequestDTO(VAL_3_ID, 2.0),
                            new PonderacionValorRequestDTO(VAL_4_ID, 3.0)
                    ))
                    .build();

            assertThrows(PonderacionInvalidaException.class,
                    () -> service.modificarPregunta(PREG_1_ID, request));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza modificación si otra pregunta ya usa el mismo nombre o enunciado en el factor")
        void modificarPregunta_nombreOEnunciadoDuplicadoEnOtraPregunta_lanzaIllegalArgumentException() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcion4Niveles("OPC-FREC", "Escala de Frecuencia");
            Pregunta pregunta1 = crearPregunta(
                    PREG_1_ID, "Escucha activa", "¿Escucha?", factor, opcion, true, 0.0, 1.0, 3.0, 6.0);
            Pregunta pregunta2 = crearPregunta(
                    PREG_2_ID, "Claridad al explicar", "¿Explica con claridad?", factor, opcion, true, 0.0, 1.0, 3.0, 6.0);

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(pregunta1, pregunta2));

            ModificarPreguntaRequestDTO nombreOcupado = ModificarPreguntaRequestDTO.builder()
                    .nombre("claridad al explicar")
                    .enunciado("¿Otro enunciado?")
                    .codigoOpcionRespuesta("OPC-FREC")
                    .ponderaciones(List.of())
                    .build();
            ModificarPreguntaRequestDTO enunciadoOcupado = ModificarPreguntaRequestDTO.builder()
                    .nombre("Escucha activa")
                    .enunciado("¿explica con claridad?")
                    .codigoOpcionRespuesta("OPC-FREC")
                    .ponderaciones(List.of())
                    .build();

            assertThrows(IllegalArgumentException.class,
                    () -> service.modificarPregunta(PREG_1_ID, nombreOcupado));
            assertThrows(IllegalArgumentException.class,
                    () -> service.modificarPregunta(PREG_1_ID, enunciadoOcupado));
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Falla si el request es nulo o el ID de pregunta no existe")
        void modificarPregunta_noEncontradaORequestNulo_lanzaExcepcion() {
            assertThrows(IllegalArgumentException.class,
                    () -> service.modificarPregunta(PREG_1_ID, null));

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            ModificarPreguntaRequestDTO requestValido = ModificarPreguntaRequestDTO.builder()
                    .nombre("Nombre")
                    .enunciado("¿Enunciado?")
                    .codigoOpcionRespuesta("OPC-FREC")
                    .ponderaciones(List.of(new PonderacionValorRequestDTO(VAL_1_ID, 10.0)))
                    .build();

            assertThrows(EntityNotFoundException.class,
                    () -> service.modificarPregunta(PREG_1_ID, requestValido));
        }
    }

    @Nested
    @DisplayName("CU 23 - Baja lógica y auditoría (Patrón Observer)")
    class DarDeBajaPreguntaObserverTests {

        @Test
        @DisplayName("Da de baja lógica, persiste y notifica a AuditoriaDAO vía Observer")
        void darDeBajaPregunta_exitosa_cambiaActivaFalseYNotificaAuditoriaDAO() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcionConValores("OPC-FREC", "Frecuencia", List.of(
                    crearValor(VAL_1_ID, 1, "Nunca", true)
            ));
            Pregunta pregunta = crearPregunta(
                    PREG_1_ID, "Escucha en reuniones", "¿Escucha?", factor, opcion, true, 10.0);

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(pregunta));

            BajaPreguntaResponseDTO resp = service.darDeBajaPregunta(PREG_1_ID, "  admin  ");

            ArgumentCaptor<RegistroAuditoria> registroCaptor = ArgumentCaptor.forClass(RegistroAuditoria.class);
            verify(auditoriaDAO).registrar(registroCaptor.capture());
            verify(preguntaDAO).guardar(pregunta);

            RegistroAuditoria registro = registroCaptor.getValue();
            assertAll(
                    () -> assertFalse(pregunta.isActiva()),
                    () -> assertEquals(PREG_1_ID, resp.getId()),
                    () -> assertEquals("Escucha en reuniones", resp.getNombre()),
                    () -> assertNotNull(resp.getFechaBaja()),
                    () -> assertEquals("admin", registro.getUsuario()),
                    () -> assertEquals("BAJA_LOGICA", registro.getOperacion()),
                    () -> assertEquals("PREGUNTA", registro.getEntidad()),
                    () -> assertEquals(PREG_1_ID.toString(), registro.getIdEntidad()),
                    () -> assertNotNull(registro.getFechaHora())
            );
        }

        @Test
        @DisplayName("Usa usuario CONSULTOR por defecto cuando llega en blanco o nulo")
        void darDeBajaPregunta_usuarioBlanco_usaConsultorPorDefecto() {
            Competencia comp = crearCompetencia("COMP-01", "Trabajo en Equipo", true);
            Factor factor = crearFactor("FAC-01", "Comunicación", comp, true);
            OpcionDeRespuesta opcion = crearOpcionConValores("OPC-FREC", "Frecuencia", List.of(
                    crearValor(VAL_1_ID, 1, "Nunca", true)
            ));
            Pregunta pregunta = crearPregunta(
                    PREG_1_ID, "Escucha en reuniones", "¿Escucha?", factor, opcion, true, 10.0);

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of(pregunta));

            service.darDeBajaPregunta(PREG_1_ID, "   ");

            ArgumentCaptor<RegistroAuditoria> registroCaptor = ArgumentCaptor.forClass(RegistroAuditoria.class);
            verify(auditoriaDAO).registrar(registroCaptor.capture());
            assertEquals("CONSULTOR", registroCaptor.getValue().getUsuario());
        }

        @Test
        @DisplayName("Si la pregunta no existe o el ID es nulo no notifica auditoría ni guarda")
        void darDeBajaPregunta_noEncontrada_noNotificaAuditoriaYNoGuarda() {
            assertThrows(IllegalArgumentException.class,
                    () -> service.darDeBajaPregunta(null, "admin"));

            when(preguntaDAO.buscar(null, null, "")).thenReturn(List.of());
            assertThrows(EntityNotFoundException.class,
                    () -> service.darDeBajaPregunta(PREG_1_ID, "admin"));

            verifyNoInteractions(auditoriaDAO);
            verify(preguntaDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("RegistradorAuditoria rechaza registro nulo")
        void registradorAuditoria_registroNulo_lanzaIllegalArgumentException() {
            assertThrows(IllegalArgumentException.class, () -> registradorAuditoria.actualizar(null));
            verifyNoInteractions(auditoriaDAO);
        }
    }

    // -------------------------------------------------------------------------
    // Helpers para tests
    // -------------------------------------------------------------------------

    private Competencia crearCompetencia(String codigo, String nombre, boolean activa) {
        return Competencia.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion("Descripción de " + nombre)
                .tipo(TipoCompetencia.ACTITUDINAL)
                .activa(activa)
                .build();
    }

    private Factor crearFactor(String codigo, String nombre, Competencia competencia, boolean activo) {
        return Factor.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion("Descripción de " + nombre)
                .nroOrden(1)
                .competencia(competencia)
                .activo(activo)
                .build();
    }

    private ValorOpcion crearValor(UUID id, int orden, String descripcion, boolean activo) {
        return ValorOpcion.builder()
                .id(id)
                .orden(orden)
                .descripcion(descripcion)
                .activo(activo)
                .build();
    }

    private OpcionDeRespuesta crearOpcion4Niveles(String codigo, String nombre) {
        return crearOpcionConValores(codigo, nombre, List.of(
                crearValor(VAL_1_ID, 1, "Nunca", true),
                crearValor(VAL_2_ID, 2, "Rara vez", true),
                crearValor(VAL_3_ID, 3, "Frecuentemente", true),
                crearValor(VAL_4_ID, 4, "Siempre", true)
        ));
    }

    private OpcionDeRespuesta crearOpcionConValores(
            String codigo,
            String nombre,
            List<ValorOpcion> valores) {
        OpcionDeRespuesta opcion = OpcionDeRespuesta.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion("Escala " + nombre)
                .activa(true)
                .valores(new ArrayList<>())
                .build();

        if (valores != null) {
            for (ValorOpcion valor : valores) {
                valor.setOpcionDeRespuesta(opcion);
                opcion.getValores().add(valor);
            }
        }

        return opcion;
    }

    private Pregunta crearPregunta(
            UUID id,
            String nombre,
            String enunciado,
            Factor factor,
            OpcionDeRespuesta opcion,
            boolean activa,
            double... ponderaciones) {
        Pregunta pregunta = Pregunta.builder()
                .id(id)
                .nombre(nombre)
                .enunciado(enunciado)
                .descripcion("Descripción de " + nombre)
                .tipoPregunta(TipoPregunta.SINGLE_CHOICE)
                .activa(activa)
                .factor(factor)
                .opcionDeRespuesta(opcion)
                .ponderacionesValores(new ArrayList<>())
                .build();

        if (opcion != null && opcion.getValores() != null && ponderaciones != null) {
            List<ValorOpcion> valores = opcion.getValores();
            int limite = Math.min(valores.size(), ponderaciones.length);
            for (int i = 0; i < limite; i++) {
                PreguntaValorOpcion pvo = PreguntaValorOpcion.builder()
                        .id(UUID.randomUUID())
                        .pregunta(pregunta)
                        .valorOpcion(valores.get(i))
                        .ponderacion(ponderaciones[i])
                        .build();
                pregunta.getPonderacionesValores().add(pvo);
            }
        }

        return pregunta;
    }

    private CrearPreguntaRequestDTO crearRequestAlta(
            String nombre,
            String enunciado,
            String descripcion,
            String codigoOpcion,
            List<PonderacionValorRequestDTO> ponderaciones) {
        return CrearPreguntaRequestDTO.builder()
                .codigoCompetencia("COMP-01")
                .codigoFactor("FAC-01")
                .nombre(nombre)
                .enunciado(enunciado)
                .descripcion(descripcion)
                .codigoOpcionRespuesta(codigoOpcion)
                .ponderaciones(ponderaciones)
                .build();
    }
}
