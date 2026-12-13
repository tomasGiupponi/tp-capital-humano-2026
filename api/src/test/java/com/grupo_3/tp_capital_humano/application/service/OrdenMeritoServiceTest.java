package com.grupo_3.tp_capital_humano.application.service;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.EvaluacionResumenDTO;
import com.grupo_3.tp_capital_humano.application.dto.ItemOrdenMeritoDTO;
import com.grupo_3.tp_capital_humano.application.dto.OrdenMeritoDTO;
import com.grupo_3.tp_capital_humano.application.dto.PuestoResumenOrdenDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.PonderacionPuesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoCompetencia;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import jakarta.persistence.EntityNotFoundException;

@ExtendWith(MockitoExtension.class)
@DisplayName("CU 28 - OrdenMeritoServiceImpl - Tests Unitarios")
class OrdenMeritoServiceTest {

    @Mock
    private PuestoDAO puestoDAO;

    @Mock
    private EvaluacionDAO evaluacionDAO;

    @InjectMocks
    private OrdenMeritoServiceImpl service;

    @Test
    @DisplayName("Busca puestos con resumen calculando cantidad de evaluaciones, candidatos y completos")
    void buscarPuestosConResumen_calculaTotalesYOrdenaPorNombre() {
        Puesto puestoConEval = Puesto.builder().codigo("PUE-DEV-JR").nombre("Desarrollador Jr").empresa("Tech").activo(true).build();
        Puesto puestoSinEval = Puesto.builder().codigo("PUE-ARCH").nombre("Arquitecto").empresa("Tech").activo(true).build();
        Evaluacion ev = Evaluacion.builder().id(UUID.randomUUID()).puesto(puestoConEval).fechaCreacion(LocalDate.now()).build();

        Cuestionario qCompleto = Cuestionario.builder().nombreEstado(NombreEstadoCuestionario.COMPLETO).build();
        Cuestionario qActivo = Cuestionario.builder().nombreEstado(NombreEstadoCuestionario.ACTIVO).build();

        when(puestoDAO.buscarPorFiltros("", "", "")).thenReturn(List.of(puestoConEval, puestoSinEval));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puestoConEval)).thenReturn(List.of(ev));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puestoSinEval)).thenReturn(List.of());
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(ev)).thenReturn(List.of(qCompleto, qActivo));

        List<PuestoResumenOrdenDTO> resultado = service.buscarPuestosConResumen(null, null, null);

        assertAll(
                () -> assertEquals(2, resultado.size()),
                () -> assertEquals("Arquitecto", resultado.get(0).getNombre()),
                () -> assertEquals(0, resultado.get(0).getCantidadCandidatos()),
                () -> assertEquals("Desarrollador Jr", resultado.get(1).getNombre()),
                () -> assertEquals(1, resultado.get(1).getCantidadEvaluaciones()),
                () -> assertEquals(2, resultado.get(1).getCantidadCandidatos()),
                () -> assertEquals(1, resultado.get(1).getEvaluacionesCompletas())
        );

        when(puestoDAO.buscarPorFiltros("none", "", "")).thenReturn(null);
        assertTrue(service.buscarPuestosConResumen("none", null, null).isEmpty());
    }

    @Test
    @DisplayName("Obtiene evaluaciones del puesto ordenadas de más reciente a más antigua y dispara Flujo 6.A si no existen")
    void obtenerEvaluacionesDePuesto_ordenaYValidaFlujo6A() {
        Puesto puesto = Puesto.builder().codigo("PUE-DEV-JR").nombre("Backend Jr").empresa("Tech").activo(true).build();
        Evaluacion vieja = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto)
                .fechaCreacion(LocalDate.now().minusDays(10)).activa(true).build();
        Evaluacion nueva = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto)
                .fechaCreacion(LocalDate.now()).activa(true).build();

        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(List.of(vieja, nueva));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(vieja)).thenReturn(List.of(
                Cuestionario.builder().nombreEstado(NombreEstadoCuestionario.COMPLETO).build()));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(nueva)).thenReturn(List.of(
                Cuestionario.builder().nombreEstado(NombreEstadoCuestionario.ACTIVO).build()));

        List<EvaluacionResumenDTO> lista = service.obtenerEvaluacionesDePuesto("PUE-DEV-JR");

        assertAll(
                () -> assertEquals(2, lista.size()),
                () -> assertEquals(nueva.getId(), lista.get(0).getEvaluacionId()),
                () -> assertEquals(0, lista.get(0).getCuestionariosCompletos()),
                () -> assertEquals(vieja.getId(), lista.get(1).getEvaluacionId()),
                () -> assertEquals(1, lista.get(1).getCuestionariosCompletos())
        );

        // Flujo 6.A: sin evaluaciones
        Puesto sinEval = Puesto.builder().codigo("PUE-TL-SR").nombre("Tech Lead").empresa("Tech").activo(true).build();
        when(puestoDAO.obtenerConCompetencias("PUE-TL-SR")).thenReturn(Optional.of(sinEval));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(sinEval)).thenReturn(List.of());
        assertThrows(IllegalStateException.class, () -> service.obtenerEvaluacionesDePuesto("PUE-TL-SR"));

        // Errores de entrada y puesto inexistente
        assertThrows(IllegalArgumentException.class, () -> service.obtenerEvaluacionesDePuesto(" "));
        when(puestoDAO.obtenerConCompetencias("NO-EXISTE")).thenReturn(Optional.empty());
        assertThrows(EntityNotFoundException.class, () -> service.obtenerEvaluacionesDePuesto("NO-EXISTE"));
    }

    @Test
    @DisplayName("Clasifica correctamente Aprobados (orden descendente + posición), No Aprobados y No Completos")
    void generarOrdenMerito_clasificaTresBloquesYOrdenaAprobadosDescendente() {
        Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo");
        Competencia comp2 = crearCompetencia("COMP-02", "Resolución de Problemas");

        Puesto puesto = Puesto.builder().codigo("PUE-DEV-JR").nombre("Desarrollador Jr").empresa("TechSantaFe").activo(true).build();
        puesto.setPonderaciones(List.of(
                PonderacionPuesto.builder().puesto(puesto).competencia(comp1).ponderacionMinima(4.0).build(),
                PonderacionPuesto.builder().puesto(puesto).competencia(comp2).ponderacionMinima(5.0).build()
        ));

        Evaluacion eval = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto).fechaCreacion(LocalDate.now()).build();

        Cuestionario qAprobado2 = crearCuestionario(1001, "Gervasio", "Lucas", NombreEstadoCuestionario.COMPLETO, 1,
                LocalDateTime.now().minusHours(2), LocalDateTime.now().minusHours(1));
        Cuestionario qAprobado1 = crearCuestionario(1002, "Beltrán", "Bruno", NombreEstadoCuestionario.COMPLETO, 1,
                LocalDateTime.now().minusHours(2), LocalDateTime.now().minusHours(1));
        Cuestionario qNoAprobado = crearCuestionario(1003, "Blanco", "Facundo", NombreEstadoCuestionario.COMPLETO, 2,
                LocalDateTime.now().minusHours(2), LocalDateTime.now().minusHours(1));
        Cuestionario qIncompleto = crearCuestionario(1004, "Giupponi", "Tomás", NombreEstadoCuestionario.INCOMPLETO, 2,
                LocalDateTime.now().minusHours(1), null);
        Cuestionario qSinContestar = crearCuestionario(1005, "González", "María", NombreEstadoCuestionario.SIN_CONTESTAR, 0,
                null, null);
        Cuestionario qEnProceso = crearCuestionario(1006, "Fernández", "Sofía", NombreEstadoCuestionario.EN_PROCESO, 1,
                LocalDateTime.now().minusMinutes(10), null);
        Cuestionario qActivo = crearCuestionario(1007, "Pérez", "Juan", NombreEstadoCuestionario.ACTIVO, 0,
                null, null);

        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(List.of(eval));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(eval)).thenReturn(List.of(
                qAprobado2, qAprobado1, qNoAprobado, qIncompleto, qSinContestar, qEnProceso, qActivo));

        // COMPLE01 -> promedio 4.875 (2°)
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qAprobado2)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(4.5f).build(),
                ResultadoCompetencia.builder().competencia(comp2).puntajeObtenido(5.25f).build()));
        // COMPLE02 -> promedio 6.00 (1°)
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qAprobado1)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(6.0f).build(),
                ResultadoCompetencia.builder().competencia(comp2).puntajeObtenido(6.0f).build()));
        // COMPLE03 -> falla COMP-02 (3.00 < 5.00) -> No aprobado (3.75)
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qNoAprobado)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(4.5f).build(),
                ResultadoCompetencia.builder().competencia(comp2).puntajeObtenido(3.0f).build()));

        OrdenMeritoDTO reporte = service.generarOrdenMerito("PUE-DEV-JR");

        assertAll(
                () -> assertNotNull(reporte.getFechaEmision()),
                () -> assertEquals("PUE-DEV-JR", reporte.getPuestoCodigo()),
                () -> assertTrue(reporte.isIncluyeTodasLasEvaluaciones()),
                () -> assertEquals(7, reporte.getTotalCandidatos()),
                () -> assertEquals(2, reporte.getTotalAprobados()),
                () -> assertEquals(1, reporte.getTotalNoAprobados()),
                () -> assertEquals(4, reporte.getTotalNoCompletos()),
                () -> assertEquals(7, reporte.getItems().size()),

                // Orden de aprobados: 1° Beltrán (6.00), 2° Gervasio (4.875)
                () -> assertEquals(1, reporte.getAprobados().get(0).getPosicion()),
                () -> assertEquals(1002, reporte.getAprobados().get(0).getNroCandidato()),
                () -> assertEquals(6.0f, reporte.getAprobados().get(0).getPuntajeObtenido()),
                () -> assertEquals(OrdenMeritoServiceImpl.CATEGORIA_APROBADO, reporte.getAprobados().get(0).getCategoria()),

                () -> assertEquals(2, reporte.getAprobados().get(1).getPosicion()),
                () -> assertEquals(1001, reporte.getAprobados().get(1).getNroCandidato()),
                () -> assertEquals(4.875f, reporte.getAprobados().get(1).getPuntajeObtenido()),

                // No aprobado: Blanco con detalle de competencia fallada
                () -> assertNull(reporte.getNoAprobados().getFirst().getPosicion()),
                () -> assertEquals(3.75f, reporte.getNoAprobados().getFirst().getPuntajeObtenido()),
                () -> assertTrue(reporte.getNoAprobados().getFirst().getDatosAdicionales().contains("Resolución de Problemas")),

                // No completos: ordenados EN_PROCESO -> INCOMPLETO -> ACTIVO -> SIN_CONTESTAR
                () -> assertEquals(NombreEstadoCuestionario.EN_PROCESO, reporte.getNoCompletos().get(0).getEstadoCuestionario()),
                () -> assertEquals(NombreEstadoCuestionario.INCOMPLETO, reporte.getNoCompletos().get(1).getEstadoCuestionario()),
                () -> assertEquals(NombreEstadoCuestionario.ACTIVO, reporte.getNoCompletos().get(2).getEstadoCuestionario()),
                () -> assertEquals(NombreEstadoCuestionario.SIN_CONTESTAR, reporte.getNoCompletos().get(3).getEstadoCuestionario()),
                () -> assertNull(reporte.getNoCompletos().get(0).getPuntajeObtenido()),
                () -> assertTrue(reporte.getNoCompletos().get(3).getDatosAdicionales().contains("Sin ingresos"))
        );
    }

    @Test
    @DisplayName("Filtra por una evaluación específica y rechaza IDs que no pertenecen al puesto")
    void generarOrdenMerito_conEvaluacionEspecificaYErroresDeFiltro() {
        Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo");
        Puesto puesto = Puesto.builder().codigo("PUE-DEV-JR").nombre("Backend Jr").empresa("Tech").activo(true).build();
        puesto.setPonderaciones(List.of(
                PonderacionPuesto.builder().puesto(puesto).competencia(comp1).ponderacionMinima(4.0).build()));

        UUID eval1Id = UUID.randomUUID();
        UUID eval2Id = UUID.randomUUID();
        Evaluacion eval1 = Evaluacion.builder().id(eval1Id).puesto(puesto).fechaCreacion(LocalDate.now().minusDays(5)).build();
        Evaluacion eval2 = Evaluacion.builder().id(eval2Id).puesto(puesto).fechaCreacion(LocalDate.now()).build();

        Cuestionario q1 = crearCuestionario(1001, "Blanco", "Facundo", NombreEstadoCuestionario.COMPLETO, 1, null, null);
        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(List.of(eval1, eval2));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(eval1)).thenReturn(List.of(q1));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(q1)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(5.0f).build()));

        OrdenMeritoDTO filtrado = service.generarOrdenMerito("PUE-DEV-JR", List.of(eval1Id));

        assertAll(
                () -> assertFalse(filtrado.isIncluyeTodasLasEvaluaciones()),
                () -> assertEquals(eval1Id, filtrado.getEvaluacionId()),
                () -> assertEquals(1, filtrado.getTotalAprobados()),
                () -> assertTrue(filtrado.getAprobados().getFirst().getDatosAdicionales().contains("Cumple todas"))
        );

        UUID idAjeno = UUID.randomUUID();
        assertThrows(EntityNotFoundException.class,
                () -> service.generarOrdenMerito("PUE-DEV-JR", List.of(idAjeno)));
    }

    @Test
    @DisplayName("Desempata aprobados alfabéticamente y clasifica como no aprobado si falta resultado de una competencia")
    void generarOrdenMerito_empateYFaltaResultadoCompetencia() {
        Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo");
        Puesto puesto = Puesto.builder().codigo("PUE-DEV-JR").nombre("Backend Jr").empresa("Tech").activo(true).build();
        puesto.setPonderaciones(List.of(
                PonderacionPuesto.builder().puesto(puesto).competencia(comp1).ponderacionMinima(4.0).build()));

        Evaluacion eval = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto).fechaCreacion(LocalDate.now()).build();
        Cuestionario qZ = crearCuestionario(1001, "Zapata", "Carlos", NombreEstadoCuestionario.COMPLETO, 1, null, null);
        Cuestionario qA = crearCuestionario(1002, "Acosta", "Ana", NombreEstadoCuestionario.COMPLETO, 1, null, null);
        Cuestionario qSinResultados = crearCuestionario(1003, "SinDatos", "Luis", NombreEstadoCuestionario.COMPLETO, 1, null, null);

        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(List.of(eval));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(eval)).thenReturn(List.of(qZ, qA, qSinResultados));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qZ)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(5.0f).build()));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qA)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(5.0f).build()));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qSinResultados)).thenReturn(List.of());

        OrdenMeritoDTO reporte = service.generarOrdenMerito("PUE-DEV-JR");

        List<ItemOrdenMeritoDTO> aprobados = reporte.getAprobados();
        assertAll(
                () -> assertEquals(2, aprobados.size()),
                () -> assertEquals("Acosta", aprobados.get(0).getApellidoCandidato()),
                () -> assertEquals(1, aprobados.get(0).getPosicion()),
                () -> assertEquals("Zapata", aprobados.get(1).getApellidoCandidato()),
                () -> assertEquals(2, aprobados.get(1).getPosicion()),
                () -> assertEquals(1, reporte.getTotalNoAprobados()),
                () -> assertEquals(0.0f, reporte.getNoAprobados().getFirst().getPuntajeObtenido())
        );
    }

    @Test
    @DisplayName("Consolida múltiples evaluaciones (fecha más reciente, incluyeTodas=true) e ignora cuestionarios sin candidato")
    void generarOrdenMerito_consolidaMultiplesEvaluacionesYNormalizaFiltrosVacios() {
        Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo");
        Puesto puesto = Puesto.builder().codigo("PUE-DEV-JR").nombre("Backend Jr").empresa("Tech").activo(true).build();
        puesto.setPonderaciones(List.of(
                PonderacionPuesto.builder().puesto(puesto).competencia(comp1).ponderacionMinima(4.0).build()));

        LocalDate fechaVieja = LocalDate.of(2026, 11, 1);
        LocalDate fechaReciente = LocalDate.of(2026, 12, 10);
        Evaluacion eval1 = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto).fechaCreacion(fechaVieja).build();
        Evaluacion eval2 = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto).fechaCreacion(fechaReciente).build();
        Evaluacion eval3 = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto).fechaCreacion(null).build();

        Cuestionario qAprobado = crearCuestionario(1001, "Blanco", "Facundo", NombreEstadoCuestionario.COMPLETO, 1, null, null);
        Cuestionario qSinCandidato = Cuestionario.builder().id(UUID.randomUUID()).candidato(null)
                .nombreEstado(NombreEstadoCuestionario.COMPLETO).build();
        Cuestionario qEstadoNulo = crearCuestionario(1002, "López", "Nadia", null, 0, null, null);
        Cuestionario qEnProceso = crearCuestionario(1003, "Alvarez", "Matías", NombreEstadoCuestionario.EN_PROCESO, 1, null, null);

        when(puestoDAO.obtenerConCompetencias("PUE-DEV-JR")).thenReturn(Optional.of(puesto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(List.of(eval1, eval2, eval3));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(eval1)).thenReturn(Arrays.asList(qAprobado, qSinCandidato, null));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(eval2)).thenReturn(List.of(qEstadoNulo, qEnProceso));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(eval3)).thenReturn(null);
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qAprobado)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(5.5f).build()));

        // Con lista vacía
        OrdenMeritoDTO reporteListaVacia = service.generarOrdenMerito("PUE-DEV-JR", List.of());
        // Con lista que solo contiene null
        OrdenMeritoDTO reporteSoloNull = service.generarOrdenMerito("PUE-DEV-JR", Collections.singletonList(null));
        // Con todos los IDs explícitos
        OrdenMeritoDTO reporteTodosIds = service.generarOrdenMerito(
                "PUE-DEV-JR", List.of(eval1.getId(), eval2.getId(), eval3.getId()));

        assertAll(
                () -> assertTrue(reporteListaVacia.isIncluyeTodasLasEvaluaciones()),
                () -> assertNull(reporteListaVacia.getEvaluacionId()),
                () -> assertEquals(fechaReciente, reporteListaVacia.getFechaEvaluacion()),
                () -> assertEquals(3, reporteListaVacia.getTotalCandidatos()),
                () -> assertEquals(1, reporteListaVacia.getTotalAprobados()),
                () -> assertEquals(2, reporteListaVacia.getTotalNoCompletos()),
                () -> assertEquals(NombreEstadoCuestionario.EN_PROCESO, reporteListaVacia.getNoCompletos().get(0).getEstadoCuestionario()),
                () -> assertNull(reporteListaVacia.getNoCompletos().get(1).getEstadoCuestionario()),
                () -> assertTrue(reporteSoloNull.isIncluyeTodasLasEvaluaciones()),
                () -> assertTrue(reporteTodosIds.isIncluyeTodasLasEvaluaciones())
        );
    }

    @Test
    @DisplayName("Maneja puesto sin ponderaciones, competencias inactivas, resultados nulos y competencias duplicadas")
    void generarOrdenMerito_puestoSinPonderacionesCompetenciasInactivasYResultadosBorde() {
        Competencia comp1 = crearCompetencia("COMP-01", "Trabajo en Equipo");
        Competencia compInactiva = Competencia.builder().codigo("COMP-OLD").nombre("Obsoleta")
                .tipo(TipoCompetencia.TECNICA).activa(false).build();
        Competencia compSinCodigo = Competencia.builder().codigo(null).nombre("Sin Código").activa(true).build();

        // Escenario 1: puesto sin ponderaciones (null) -> promedia resultados presentes o clasifica no aprobado si null
        Puesto puestoSinPond = Puesto.builder().codigo("PUE-LIBRE").nombre("Puesto Libre").empresa("Tech").activo(true).build();
        puestoSinPond.setPonderaciones(null);
        Evaluacion evalLibre = Evaluacion.builder().id(UUID.randomUUID()).puesto(puestoSinPond).fechaCreacion(LocalDate.now()).build();

        Cuestionario qConResultados = crearCuestionario(2001, "Gómez", "Ana", NombreEstadoCuestionario.COMPLETO, 1, null, null);
        Cuestionario qResultadosNull = crearCuestionario(2002, "Díaz", "Pedro", NombreEstadoCuestionario.COMPLETO, 1, null, null);

        when(puestoDAO.obtenerConCompetencias("PUE-LIBRE")).thenReturn(Optional.of(puestoSinPond));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puestoSinPond)).thenReturn(List.of(evalLibre));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(evalLibre)).thenReturn(List.of(qConResultados, qResultadosNull));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qConResultados)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(4.0f).build(),
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(6.0f).build(), // duplicado: conserva último (6.0)
                ResultadoCompetencia.builder().competencia(null).puntajeObtenido(1.0f).build(),
                ResultadoCompetencia.builder().competencia(compSinCodigo).puntajeObtenido(2.0f).build()));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qResultadosNull)).thenReturn(null);

        OrdenMeritoDTO reporteLibre = service.generarOrdenMerito("PUE-LIBRE");

        assertAll(
                () -> assertEquals(1, reporteLibre.getTotalAprobados()),
                () -> assertEquals(6.0f, reporteLibre.getAprobados().getFirst().getPuntajeObtenido()),
                () -> assertEquals(1, reporteLibre.getTotalNoAprobados()),
                () -> assertEquals(0.0f, reporteLibre.getNoAprobados().getFirst().getPuntajeObtenido())
        );

        // Escenario 2: puesto con ponderaciones que incluyen competencia inactiva y competencia null
        Puesto puestoMixto = Puesto.builder().codigo("PUE-MIX").nombre("Puesto Mixto").empresa("Tech").activo(true).build();
        puestoMixto.setPonderaciones(List.of(
                PonderacionPuesto.builder().puesto(puestoMixto).competencia(null).ponderacionMinima(5.0).build(),
                PonderacionPuesto.builder().puesto(puestoMixto).competencia(compInactiva).ponderacionMinima(9.0).build(),
                PonderacionPuesto.builder().puesto(puestoMixto).competencia(comp1).ponderacionMinima(4.0).build()));
        Evaluacion evalMix = Evaluacion.builder().id(UUID.randomUUID()).puesto(puestoMixto).fechaCreacion(LocalDate.now()).build();
        Cuestionario qMix = crearCuestionario(2003, "Ruiz", "Lucía", NombreEstadoCuestionario.COMPLETO, 1, null, null);

        when(puestoDAO.obtenerConCompetencias("PUE-MIX")).thenReturn(Optional.of(puestoMixto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puestoMixto)).thenReturn(List.of(evalMix));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(evalMix)).thenReturn(List.of(qMix));
        when(evaluacionDAO.obtenerResultadosPorCuestionario(qMix)).thenReturn(List.of(
                ResultadoCompetencia.builder().competencia(comp1).puntajeObtenido(5.0f).build()));

        OrdenMeritoDTO reporteMix = service.generarOrdenMerito("PUE-MIX");

        assertAll(
                () -> assertEquals(1, reporteMix.getTotalAprobados()),
                () -> assertEquals(5.0f, reporteMix.getAprobados().getFirst().getPuntajeObtenido())
        );
    }

    @Test
    @DisplayName("Resiste respuestas nulas de DAO en resúmenes y valida código de puesto nulo")
    void manejaRespuestasNulasDeDAOyCodigoNulo() {
        Puesto puesto = Puesto.builder().codigo("PUE-NULL").nombre("Puesto Nulo").empresa("Tech").activo(true).build();
        Evaluacion ev = Evaluacion.builder().id(UUID.randomUUID()).puesto(puesto).fechaCreacion(LocalDate.now()).build();

        when(puestoDAO.buscarPorFiltros("PUE-NULL", "", "")).thenReturn(List.of(puesto));
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(null);

        List<PuestoResumenOrdenDTO> resumen = service.buscarPuestosConResumen(" PUE-NULL ", null, null);
        assertEquals(1, resumen.size());
        assertEquals(0, resumen.getFirst().getCantidadEvaluaciones());

        // Código de puesto null -> IllegalArgumentException
        assertThrows(IllegalArgumentException.class, () -> service.obtenerEvaluacionesDePuesto(null));

        // Evaluaciones null desde DAO -> IllegalStateException (Flujo 6.A)
        when(puestoDAO.obtenerConCompetencias("PUE-NULL")).thenReturn(Optional.of(puesto));
        assertThrows(IllegalStateException.class, () -> service.obtenerEvaluacionesDePuesto("PUE-NULL"));

        // Cuestionario null en la lista de evaluación no falla el predicado esCuestionarioCompleto
        when(evaluacionDAO.obtenerEvaluacionesPorPuesto(puesto)).thenReturn(List.of(ev));
        when(evaluacionDAO.obtenerCuestionariosPorEvaluacion(ev)).thenReturn(Arrays.asList(
                null,
                Cuestionario.builder().nombreEstado(NombreEstadoCuestionario.COMPLETO).build()));

        List<EvaluacionResumenDTO> evals = service.obtenerEvaluacionesDePuesto("PUE-NULL");
        assertEquals(1, evals.getFirst().getCuestionariosCompletos());
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    private Competencia crearCompetencia(String codigo, String nombre) {
        return Competencia.builder()
                .codigo(codigo)
                .nombre(nombre)
                .tipo(TipoCompetencia.TECNICA)
                .activa(true)
                .build();
    }

    private Cuestionario crearCuestionario(int nroCandidato, String apellido, String nombre,
            NombreEstadoCuestionario estado, int accesos, LocalDateTime ultimoIngreso, LocalDateTime fechaFin) {
        Candidato cand = Candidato.builder()
                .nroCandidato(nroCandidato)
                .apellido(apellido)
                .nombre(nombre)
                .tipoDocumento(TipoDocumento.DNI)
                .nroDocumento(String.valueOf(40000000 + nroCandidato))
                .build();
        return Cuestionario.builder()
                .id(UUID.randomUUID())
                .candidato(cand)
                .clave("CLV" + nroCandidato + "X")
                .nombreEstado(estado)
                .cantidadAccesos(accesos)
                .ultimoIngreso(ultimoIngreso)
                .fechaFin(fechaFin)
                .build();
    }
}
