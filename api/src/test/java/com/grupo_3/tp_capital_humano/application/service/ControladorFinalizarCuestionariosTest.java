package com.grupo_3.tp_capital_humano.application.service;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo_3.tp_capital_humano.application.dto.ResultadoVencimientoDTO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.AuditoriaDAO;
import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.enums.AccionEjecucion;
import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroEjecucion;

@ExtendWith(MockitoExtension.class)
@DisplayName("CU 32 - ControladorFinalizarCuestionarios - Tests Unitarios")
class ControladorFinalizarCuestionariosTest {

    @Mock
    private EvaluacionDAO evaluacionDAO;

    @Mock
    private AuditoriaDAO auditoriaDAO;

    @InjectMocks
    private ControladorFinalizarCuestionarios controlador;

    @Test
    @DisplayName("Cierra ACTIVO -> SIN_CONTESTAR y EN_PROCESO -> INCOMPLETO registrando INICIO y FIN")
    void ejecutarVencimiento_cierraVencidosYRegistraAuditoria() {
        // Simulamos un cuestionario ACTIVO vencido y uno EN_PROCESO vencido
        Cuestionario activoVencido = Cuestionario.builder()
                .id(UUID.randomUUID())
                .clave("VENCID01")
                .fechaCreacion(LocalDateTime.now().minusDays(10))
                .fechaFin(LocalDateTime.now().minusDays(2))
                .build();
        activoVencido.setNombreEstado(NombreEstadoCuestionario.ACTIVO);

        Cuestionario enProcesoVencido = Cuestionario.builder()
                .id(UUID.randomUUID())
                .clave("TARDE001")
                .fechaCreacion(LocalDateTime.now().minusDays(2))
                .fechaHoraInicio(LocalDateTime.now().minusHours(2))
                .fechaFin(LocalDateTime.now().minusHours(1))
                .build();
        enProcesoVencido.setNombreEstado(NombreEstadoCuestionario.EN_PROCESO);

        when(evaluacionDAO.obtenerVencidos(any(LocalDateTime.class)))
                .thenReturn(List.of(activoVencido, enProcesoVencido));

        ResultadoVencimientoDTO resultado = controlador.ejecutarVencimiento();

        ArgumentCaptor<RegistroEjecucion> ejecucionCaptor = ArgumentCaptor.forClass(RegistroEjecucion.class);
        verify(auditoriaDAO, times(2)).registrarEjecucion(ejecucionCaptor.capture());

        List<RegistroEjecucion> registros = ejecucionCaptor.getAllValues();

        assertAll(
                () -> assertEquals(2, resultado.getCantidadProcesados()),
                () -> assertEquals(1, resultado.getPasadosASinContestar()),
                () -> assertEquals(1, resultado.getPasadosAIncompleto()),
                () -> assertEquals(NombreEstadoCuestionario.SIN_CONTESTAR, activoVencido.getNombreEstado()),
                () -> assertEquals(NombreEstadoCuestionario.INCOMPLETO, enProcesoVencido.getNombreEstado()),
                () -> assertEquals(AccionEjecucion.INICIO, registros.get(0).getAccion()),
                () -> assertEquals(AccionEjecucion.FIN, registros.get(1).getAccion())
        );

        verify(evaluacionDAO).actualizarEstado(activoVencido);
        verify(evaluacionDAO).actualizarEstado(enProcesoVencido);
    }
}
