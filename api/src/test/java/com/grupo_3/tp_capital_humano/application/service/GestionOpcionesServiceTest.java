package com.grupo_3.tp_capital_humano.application.service;

import com.grupo_3.tp_capital_humano.application.dto.CrearOpcionRespuestaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.OpcionRespuestaResponseDTO;
import com.grupo_3.tp_capital_humano.application.dto.ValorOpcionDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.ValorOpcion;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("Gestión de Opciones de Respuesta - Tests Unitarios")
class GestionOpcionesServiceTest {

    @Mock
    private PreguntaDAO preguntaDAO;

    @InjectMocks
    private GestionOpcionesServiceImpl service;

    @Test
    @DisplayName("Busca opciones con filtro o nulo, ordenadas por nombre y valores activos ordenados")
    void buscarOpciones_filtroConTextoYNull_devuelveOrdenadasPorNombreYOrdenDeValores() {
        OpcionDeRespuesta opcionZ = OpcionDeRespuesta.builder()
                .codigo("OPC-Z")
                .nombre("Zeta Escala")
                .activa(true)
                .valores(List.of(
                        ValorOpcion.builder().id(UUID.randomUUID()).orden(2).descripcion("Siempre").activo(true).build(),
                        ValorOpcion.builder().id(UUID.randomUUID()).orden(1).descripcion("Nunca").activo(true).build(),
                        ValorOpcion.builder().id(UUID.randomUUID()).orden(3).descripcion("Inactivo").activo(false).build()
                ))
                .build();
        OpcionDeRespuesta opcionA = OpcionDeRespuesta.builder()
                .codigo("OPC-A")
                .nombre("Acuerdo")
                .activa(true)
                .valores(List.of())
                .build();

        when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(opcionZ, opcionA));
        when(preguntaDAO.buscarOpcionesDeRespuesta("zeta")).thenReturn(List.of(opcionZ));

        List<OpcionRespuestaResponseDTO> todas = service.buscarOpciones(null);
        List<OpcionRespuestaResponseDTO> filtradas = service.buscarOpciones("  zeta ");

        assertAll(
                () -> assertEquals(2, todas.size()),
                () -> assertEquals("Acuerdo", todas.get(0).getNombre()),
                () -> assertEquals("Zeta Escala", todas.get(1).getNombre()),
                () -> assertEquals(1, filtradas.size()),
                () -> assertEquals(2, filtradas.getFirst().getValores().size()),
                () -> assertEquals(1, filtradas.getFirst().getValores().get(0).getOrden()),
                () -> assertEquals("Nunca", filtradas.getFirst().getValores().get(0).getDescripcion()),
                () -> assertEquals(2, filtradas.getFirst().getValores().get(1).getOrden())
        );

        when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(null);
        assertTrue(service.buscarOpciones("").isEmpty());
    }

    @Test
    @DisplayName("Da de alta opciones con código manual y con código autogenerado")
    void darDeAltaOpcion_codigoManualYGenerado_persisteCorrectamente() {
        when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of());

        CrearOpcionRespuestaRequestDTO conCodigoManual = CrearOpcionRespuestaRequestDTO.builder()
                .codigo("  opc-custom ")
                .nombre("  Escala Personalizada  ")
                .descripcion("   ")
                .valores(List.of(
                        ValorOpcionDTO.builder().orden(2).descripcion("Alto").build(),
                        ValorOpcionDTO.builder().orden(1).descripcion("Bajo").build()
                ))
                .build();

        OpcionRespuestaResponseDTO respManual = service.darDeAltaOpcion(conCodigoManual);

        ArgumentCaptor<OpcionDeRespuesta> captor = ArgumentCaptor.forClass(OpcionDeRespuesta.class);
        verify(preguntaDAO).guardarOpcionDeRespuesta(captor.capture());
        OpcionDeRespuesta guardadaManual = captor.getValue();

        assertAll(
                () -> assertEquals("OPC-CUSTOM", respManual.getCodigo()),
                () -> assertEquals("Escala Personalizada", respManual.getNombre()),
                () -> assertNull(respManual.getDescripcion()),
                () -> assertEquals(2, guardadaManual.getValores().size()),
                () -> assertEquals(1, guardadaManual.getValores().get(0).getOrden()),
                () -> assertSameOption(guardadaManual, guardadaManual.getValores().get(0))
        );

        CrearOpcionRespuestaRequestDTO sinCodigo = CrearOpcionRespuestaRequestDTO.builder()
                .nombre("Escala Generada")
                .descripcion("Descripción")
                .valores(List.of(
                        ValorOpcionDTO.builder().orden(1).descripcion("Sí").build(),
                        ValorOpcionDTO.builder().orden(2).descripcion("No").build()
                ))
                .build();

        OpcionRespuestaResponseDTO respGenerada = service.darDeAltaOpcion(sinCodigo);

        assertNotNull(respGenerada.getCodigo());
        assertTrue(respGenerada.getCodigo().startsWith("OPC-"));
        assertTrue(respGenerada.getCodigo().length() <= 20);
    }

    @Test
    @DisplayName("Rechaza alta cuando el nombre o el código ya existen")
    void darDeAltaOpcion_nombreOCodigoDuplicado_lanzaIllegalArgumentException() {
        OpcionDeRespuesta existente = OpcionDeRespuesta.builder()
                .codigo("OPC-FREC")
                .nombre("Escala de Frecuencia")
                .activa(true)
                .build();

        when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of(existente));

        CrearOpcionRespuestaRequestDTO nombreDuplicado = CrearOpcionRespuestaRequestDTO.builder()
                .nombre("escala de frecuencia")
                .valores(List.of(ValorOpcionDTO.builder().orden(1).descripcion("Nunca").build()))
                .build();

        CrearOpcionRespuestaRequestDTO codigoDuplicado = CrearOpcionRespuestaRequestDTO.builder()
                .codigo("opc-frec")
                .nombre("Otra Escala")
                .valores(List.of(ValorOpcionDTO.builder().orden(1).descripcion("Nunca").build()))
                .build();

        assertThrows(IllegalArgumentException.class, () -> service.darDeAltaOpcion(nombreDuplicado));
        assertThrows(IllegalArgumentException.class, () -> service.darDeAltaOpcion(codigoDuplicado));
        verify(preguntaDAO, never()).guardarOpcionDeRespuesta(any());
    }

    @Test
    @DisplayName("Rechaza orden no consecutivo o descripciones duplicadas dentro de la misma opción")
    void darDeAltaOpcion_ordenNoConsecutivoODescripcionesDuplicadas_lanzaIllegalArgumentException() {
        when(preguntaDAO.buscarOpcionesDeRespuesta("")).thenReturn(List.of());

        CrearOpcionRespuestaRequestDTO ordenSaltado = CrearOpcionRespuestaRequestDTO.builder()
                .nombre("Orden Inválido")
                .valores(List.of(
                        ValorOpcionDTO.builder().orden(1).descripcion("Bajo").build(),
                        ValorOpcionDTO.builder().orden(3).descripcion("Alto").build()
                ))
                .build();

        CrearOpcionRespuestaRequestDTO descripcionesRepetidas = CrearOpcionRespuestaRequestDTO.builder()
                .nombre("Descripciones Repetidas")
                .valores(List.of(
                        ValorOpcionDTO.builder().orden(1).descripcion("Bajo").build(),
                        ValorOpcionDTO.builder().orden(2).descripcion("bajo").build()
                ))
                .build();

        assertThrows(IllegalArgumentException.class, () -> service.darDeAltaOpcion(ordenSaltado));
        assertThrows(IllegalArgumentException.class, () -> service.darDeAltaOpcion(descripcionesRepetidas));
        verify(preguntaDAO, never()).guardarOpcionDeRespuesta(any());
    }

    private void assertSameOption(OpcionDeRespuesta esperada, ValorOpcion valor) {
        assertEquals(esperada, valor.getOpcionDeRespuesta());
    }
}
