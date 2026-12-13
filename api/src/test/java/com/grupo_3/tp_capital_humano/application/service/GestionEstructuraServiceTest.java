package com.grupo_3.tp_capital_humano.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.CompetenciaDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearCompetenciaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearFactorRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.CrearPuestoRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.FactorDTO;
import com.grupo_3.tp_capital_humano.application.dto.PonderacionCompetenciaRequestDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.exception.PonderacionInvalidaException;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuestoId;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;

import jakarta.persistence.EntityNotFoundException;

/**
 * Suite de pruebas unitarias con JUnit 5 y Mockito para
 * {@link GestionEstructuraServiceImpl} (CU 08, 09, 12, 13, 16 y 17).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("CU 08/09/12/13/16/17 - GestionEstructuraServiceImpl - Tests Unitarios")
class GestionEstructuraServiceTest {

    @Mock
    private PuestoDAO puestoDAO;

    @Mock
    private CompetenciaDAO competenciaDAO;

    @InjectMocks
    private GestionEstructuraServiceImpl service;

    private Competencia comp1;
    private Competencia comp2;

    @BeforeEach
    void setUp() {
        comp1 = Competencia.builder()
                .codigo("COMP-01")
                .nombre("Trabajo en Equipo")
                .descripcion("Colaboración efectiva")
                .tipo(TipoCompetencia.ACTITUDINAL)
                .activa(true)
                .build();

        comp2 = Competencia.builder()
                .codigo("COMP-02")
                .nombre("Resolución de Problemas")
                .descripcion("Análisis técnico")
                .tipo(TipoCompetencia.TECNICA)
                .activa(true)
                .build();
    }

    @Nested
    @DisplayName("Competencias (CU 12 y CU 13)")
    class CompetenciasTests {

        @Test
        @DisplayName("Lista competencias activas ordenadas por código excluyendo inactivas")
        void listarCompetenciasExcluyeInactivas() {
            Competencia inactiva = Competencia.builder()
                    .codigo("COMP-99")
                    .nombre("Inactiva")
                    .tipo(TipoCompetencia.TECNICA)
                    .activa(false)
                    .build();

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp2, inactiva, comp1));

            List<CompetenciaDTO> resultado = service.listarCompetencias("   ");

            assertThat(resultado).extracting(CompetenciaDTO::getCodigo)
                    .containsExactly("COMP-01", "COMP-02");
        }

        @Test
        @DisplayName("Da de alta competencia nueva normalizando el código a mayúsculas")
        void darDeAltaCompetenciaExitosa() {
            CrearCompetenciaRequestDTO request = CrearCompetenciaRequestDTO.builder()
                    .codigo("comp-05")
                    .nombre("Arquitectura Cloud")
                    .descripcion("Diseño de sistemas distribuidos")
                    .tipo(TipoCompetencia.TECNICA)
                    .build();

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));

            CompetenciaDTO creada = service.darDeAltaCompetencia(request);

            assertThat(creada.getCodigo()).isEqualTo("COMP-05");
            assertThat(creada.getNombre()).isEqualTo("Arquitectura Cloud");
            assertThat(creada.getTipo()).isEqualTo(TipoCompetencia.TECNICA);
            assertThat(creada.isActiva()).isTrue();
            verify(competenciaDAO).guardar(any(Competencia.class));
        }

        @Test
        @DisplayName("Rechaza competencia con request nulo, tipo nulo, código duplicado o nombre duplicado")
        void rechazaCompetenciaInvalidaODuplicada() {
            assertThatThrownBy(() -> service.darDeAltaCompetencia(null))
                    .isInstanceOf(IllegalArgumentException.class);

            CrearCompetenciaRequestDTO sinTipo = CrearCompetenciaRequestDTO.builder()
                    .codigo("COMP-06")
                    .nombre("Nueva")
                    .descripcion("Desc")
                    .tipo(null)
                    .build();
            assertThatThrownBy(() -> service.darDeAltaCompetencia(sinTipo))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("tipo de competencia");

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));

            CrearCompetenciaRequestDTO codDup = CrearCompetenciaRequestDTO.builder()
                    .codigo("comp-01")
                    .nombre("Otra")
                    .descripcion("Desc")
                    .tipo(TipoCompetencia.ACTITUDINAL)
                    .build();
            assertThatThrownBy(() -> service.darDeAltaCompetencia(codDup))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("código");

            CrearCompetenciaRequestDTO nomDup = CrearCompetenciaRequestDTO.builder()
                    .codigo("COMP-09")
                    .nombre("trabajo en equipo")
                    .descripcion("Desc")
                    .tipo(TipoCompetencia.ACTITUDINAL)
                    .build();
            assertThatThrownBy(() -> service.darDeAltaCompetencia(nomDup))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("nombre");

            verify(competenciaDAO, never()).guardar(any());
        }
    }

    @Nested
    @DisplayName("Factores (CU 16 y CU 17)")
    class FactoresTests {

        @Test
        @DisplayName("Lista factores activos de una competencia ordenados por nroOrden")
        void listarFactoresPorCompetenciaOrdenados() {
            Factor f2 = Factor.builder().codigo("FAC-02").nombre("Cooperación").nroOrden(2).competencia(comp1).activo(true).build();
            Factor f1 = Factor.builder().codigo("FAC-01").nombre("Comunicación").nroOrden(1).competencia(comp1).activo(true).build();
            Factor fInactivo = Factor.builder().codigo("FAC-03").nombre("Viejo").nroOrden(3).competencia(comp1).activo(false).build();

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));
            when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(f2, fInactivo, f1));

            List<FactorDTO> resultado = service.listarFactoresPorCompetencia("comp-01");

            assertThat(resultado).extracting(FactorDTO::getCodigo)
                    .containsExactly("FAC-01", "FAC-02");
        }

        @Test
        @DisplayName("Lanza EntityNotFoundException si la competencia no existe al listar factores")
        void listarFactoresCompetenciaInexistente() {
            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));

            assertThatThrownBy(() -> service.listarFactoresPorCompetencia("COMP-404"))
                    .isInstanceOf(EntityNotFoundException.class);
        }

        @Test
        @DisplayName("Busca factores aplicando filtros parciales por competencia y nombre de factor")
        void buscarFactoresConFiltros() {
            Factor f1 = Factor.builder().codigo("FAC-01").nombre("Comunicación").nroOrden(1).competencia(comp1).activo(true).build();
            Factor f2 = Factor.builder().codigo("FAC-02").nombre("Cooperación").nroOrden(2).competencia(comp1).activo(true).build();

            when(competenciaDAO.buscarPorNombre("Equipo")).thenReturn(List.of(comp1));
            when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(f2, f1));

            List<FactorDTO> filtrados = service.buscarFactores("Equipo", "cooper");

            assertThat(filtrados).hasSize(1);
            assertThat(filtrados.get(0).getCodigo()).isEqualTo("FAC-02");

            List<FactorDTO> todos = service.buscarFactores("Equipo", null);
            assertThat(todos).extracting(FactorDTO::getCodigo)
                    .containsExactly("FAC-01", "FAC-02");
        }

        @Test
        @DisplayName("Da de alta factor cuando el número de orden es consecutivo (max + 1)")
        void darDeAltaFactorOrdenConsecutivoExitoso() {
            Factor f1 = Factor.builder().codigo("FAC-01").nombre("Comunicación").nroOrden(1).competencia(comp1).activo(true).build();

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));
            when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(f1));

            CrearFactorRequestDTO request = CrearFactorRequestDTO.builder()
                    .codigo("fac-02")
                    .nombre("Cooperación")
                    .descripcion("Trabajo colaborativo")
                    .codigoCompetencia("comp-01")
                    .nroOrden(2)
                    .build();

            FactorDTO creado = service.darDeAltaFactor(request);

            assertThat(creado.getCodigo()).isEqualTo("FAC-02");
            assertThat(creado.getNroOrden()).isEqualTo(2);
            assertThat(creado.getCodigoCompetencia()).isEqualTo("COMP-01");
            verify(competenciaDAO).guardarFactor(any(Factor.class));
        }

        @Test
        @DisplayName("Rechaza alta de factor con orden duplicado, no consecutivo o menor a 1")
        void rechazaFactorConOrdenDuplicadoONoConsecutivo() {
            Factor f1 = Factor.builder().codigo("FAC-01").nombre("Comunicación").nroOrden(1).competencia(comp1).activo(true).build();

            assertThatThrownBy(() -> service.darDeAltaFactor(null))
                    .isInstanceOf(IllegalArgumentException.class);

            CrearFactorRequestDTO ordenCero = CrearFactorRequestDTO.builder()
                    .codigo("FAC-02").nombre("Cooperación").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(0).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(ordenCero))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("mayor o igual a 1");

            CrearFactorRequestDTO ordenNulo = CrearFactorRequestDTO.builder()
                    .codigo("FAC-02").nombre("Cooperación").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(null).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(ordenNulo))
                    .isInstanceOf(IllegalArgumentException.class);

            CrearFactorRequestDTO sinCodigo = CrearFactorRequestDTO.builder()
                    .codigo("  ").nombre("Cooperación").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(1).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(sinCodigo))
                    .isInstanceOf(IllegalArgumentException.class);

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));
            when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(f1));

            CrearFactorRequestDTO ordenDuplicado = CrearFactorRequestDTO.builder()
                    .codigo("FAC-02").nombre("Cooperación").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(1).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(ordenDuplicado))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("ya existe para la competencia");

            CrearFactorRequestDTO ordenNoConsecutivo = CrearFactorRequestDTO.builder()
                    .codigo("FAC-03").nombre("Escucha").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(3).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(ordenNoConsecutivo))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("consecutivo");

            verify(competenciaDAO, never()).guardarFactor(any());
        }

        @Test
        @DisplayName("Rechaza alta de factor con código o nombre duplicado")
        void rechazaFactorDuplicadoPorCodigoONombre() {
            Factor f1 = Factor.builder().codigo("FAC-01").nombre("Comunicación").nroOrden(1).competencia(comp1).activo(true).build();

            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));
            when(competenciaDAO.obtenerFactores(comp1)).thenReturn(List.of(f1));

            CrearFactorRequestDTO codDup = CrearFactorRequestDTO.builder()
                    .codigo("FAC-01").nombre("Otro").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(2).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(codDup))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("código");

            CrearFactorRequestDTO nomDup = CrearFactorRequestDTO.builder()
                    .codigo("FAC-02").nombre("comunicación").descripcion("Desc")
                    .codigoCompetencia("COMP-01").nroOrden(2).build();
            assertThatThrownBy(() -> service.darDeAltaFactor(nomDup))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("nombre");
        }
    }

    @Nested
    @DisplayName("Puestos y ponderaciones mínimas (CU 08 y CU 09)")
    class PuestosTests {

        @Test
        @DisplayName("Lista y obtiene puestos activos mapeando sus competencias y ponderaciones")
        void listarYObtenerPuestoExitoso() {
            Puesto puesto = Puesto.builder()
                    .codigo("PUE-DEV-JR")
                    .nombre("Desarrollador Jr")
                    .descripcion("Backend Java")
                    .empresa("TechSantaFe")
                    .activo(true)
                    .build();
            PonderacionPuesto pond = PonderacionPuesto.builder()
                    .id(new PonderacionPuestoId("PUE-DEV-JR", "COMP-01"))
                    .puesto(puesto)
                    .competencia(comp1)
                    .ponderacionMinima(6.5)
                    .build();
            puesto.setPonderaciones(List.of(pond));

            Puesto sinPonderaciones = Puesto.builder()
                    .codigo("PUE-SIN-POND")
                    .nombre("Sin Pond")
                    .descripcion("Desc")
                    .empresa("Emp")
                    .activo(true)
                    .ponderaciones(null)
                    .build();
            Puesto inactivo = Puesto.builder()
                    .codigo("PUE-OFF")
                    .nombre("Inactivo")
                    .activo(false)
                    .build();

            when(puestoDAO.buscarPorFiltros(null, "Dev", null)).thenReturn(List.of(puesto, sinPonderaciones, inactivo));
            when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));

            List<PuestoDTO> lista = service.listarPuestos(null, "Dev", " ");
            assertThat(lista).hasSize(2);
            assertThat(lista.get(0).getPonderaciones()).hasSize(1);
            assertThat(lista.get(0).getPonderaciones().get(0).getPonderacionMinima()).isEqualTo(6.5);
            assertThat(lista.get(1).getPonderaciones()).isEmpty();

            PuestoDTO detalle = service.obtenerPuestoPorCodigo("pue-dev-jr");
            assertThat(detalle.getCodigo()).isEqualTo("PUE-DEV-JR");

            when(puestoDAO.obtenerConCompetencias("PUE-OFF")).thenReturn(Optional.of(inactivo));
            assertThatThrownBy(() -> service.obtenerPuestoPorCodigo("PUE-OFF"))
                    .isInstanceOf(EntityNotFoundException.class);

            when(puestoDAO.obtenerConCompetencias("PUE-404")).thenReturn(Optional.empty());
            assertThatThrownBy(() -> service.obtenerPuestoPorCodigo("PUE-404"))
                    .isInstanceOf(EntityNotFoundException.class);
        }

        @Test
        @DisplayName("Da de alta un puesto con múltiples competencias y ponderaciones válidas (0..10)")
        void darDeAltaPuestoExitoso() {
            CrearPuestoRequestDTO request = CrearPuestoRequestDTO.builder()
                    .codigo("pue-qa-sr")
                    .nombre("Analista QA Senior")
                    .descripcion("Aseguramiento de calidad")
                    .empresa("TechSantaFe S.A.")
                    .ponderaciones(List.of(
                            PonderacionCompetenciaRequestDTO.builder()
                                    .codigoCompetencia("COMP-01")
                                    .ponderacionMinima(0.0)
                                    .build(),
                            PonderacionCompetenciaRequestDTO.builder()
                                    .codigoCompetencia("COMP-02")
                                    .ponderacionMinima(10.0)
                                    .build()
                    ))
                    .build();

            when(puestoDAO.obtenerConCompetencias("PUE-QA-SR")).thenReturn(Optional.empty());
            when(puestoDAO.buscarPorFiltros(null, null, null)).thenReturn(List.of());
            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1, comp2));

            PuestoDTO creado = service.darDeAltaPuesto(request);

            assertThat(creado.getCodigo()).isEqualTo("PUE-QA-SR");
            assertThat(creado.getPonderaciones()).hasSize(2);

            ArgumentCaptor<Puesto> captor = ArgumentCaptor.forClass(Puesto.class);
            verify(puestoDAO).guardar(captor.capture());
            assertThat(captor.getValue().getPonderaciones()).hasSize(2);
        }

        @Test
        @DisplayName("Lanza PonderacionInvalidaException cuando la ponderación es menor a 0, mayor a 10 o nula")
        void rechazaPonderacionFueraDeRango() {
            when(puestoDAO.obtenerConCompetencias("PUE-ERR")).thenReturn(Optional.empty());
            when(puestoDAO.buscarPorFiltros(null, null, null)).thenReturn(List.of());
            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));

            CrearPuestoRequestDTO menorCero = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-ERR").nombre("Puesto Err").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-01").ponderacionMinima(-0.5).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(menorCero))
                    .isInstanceOf(PonderacionInvalidaException.class);

            CrearPuestoRequestDTO mayorDiez = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-ERR").nombre("Puesto Err").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-01").ponderacionMinima(10.5).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(mayorDiez))
                    .isInstanceOf(PonderacionInvalidaException.class);

            CrearPuestoRequestDTO nula = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-ERR").nombre("Puesto Err").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-01").ponderacionMinima(null).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(nula))
                    .isInstanceOf(PonderacionInvalidaException.class);

            CrearPuestoRequestDTO nan = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-ERR").nombre("Puesto Err").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-01").ponderacionMinima(Double.NaN).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(nan))
                    .isInstanceOf(PonderacionInvalidaException.class);

            List<PonderacionCompetenciaRequestDTO> conElementoNulo = new java.util.ArrayList<>();
            conElementoNulo.add(null);
            CrearPuestoRequestDTO itemNulo = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-ERR").nombre("Puesto Err").descripcion("Desc").empresa("Emp")
                    .ponderaciones(conElementoNulo)
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(itemNulo))
                    .isInstanceOf(IllegalArgumentException.class);

            verify(puestoDAO, never()).guardar(any());
        }

        @Test
        @DisplayName("Rechaza puesto con código/nombre duplicado, competencias repetidas, sin competencias o competencia inexistente")
        void rechazaPuestoConViolacionesDeReglas() {
            assertThatThrownBy(() -> service.darDeAltaPuesto(null))
                    .isInstanceOf(IllegalArgumentException.class);

            CrearPuestoRequestDTO sinCompetencias = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-1").nombre("Nombre").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of())
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(sinCompetencias))
                    .isInstanceOf(IllegalArgumentException.class);

            Puesto existente = Puesto.builder().codigo("PUE-DUP").nombre("Dev Existente").activo(true).build();
            when(puestoDAO.obtenerConCompetencias("PUE-DUP")).thenReturn(Optional.of(existente));

            CrearPuestoRequestDTO codDup = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-DUP").nombre("Otro").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-01").ponderacionMinima(5.0).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(codDup))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("código");

            when(puestoDAO.obtenerConCompetencias("PUE-NEW")).thenReturn(Optional.empty());
            when(puestoDAO.buscarPorFiltros(null, null, null)).thenReturn(List.of(existente));

            CrearPuestoRequestDTO nomDup = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-NEW").nombre("dev existente").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-01").ponderacionMinima(5.0).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(nomDup))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("nombre");

            when(puestoDAO.buscarPorFiltros(null, null, null)).thenReturn(List.of());
            when(competenciaDAO.buscarPorNombre(null)).thenReturn(List.of(comp1));

            CrearPuestoRequestDTO compRepetida = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-NEW").nombre("Nuevo").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(
                            PonderacionCompetenciaRequestDTO.builder().codigoCompetencia("COMP-01").ponderacionMinima(4.0).build(),
                            PonderacionCompetenciaRequestDTO.builder().codigoCompetencia("comp-01").ponderacionMinima(6.0).build()
                    ))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(compRepetida))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("más de una vez");

            CrearPuestoRequestDTO compInexistente = CrearPuestoRequestDTO.builder()
                    .codigo("PUE-NEW").nombre("Nuevo").descripcion("Desc").empresa("Emp")
                    .ponderaciones(List.of(PonderacionCompetenciaRequestDTO.builder()
                            .codigoCompetencia("COMP-999").ponderacionMinima(5.0).build()))
                    .build();
            assertThatThrownBy(() -> service.darDeAltaPuesto(compInexistente))
                    .isInstanceOf(EntityNotFoundException.class);
        }
    }
}
