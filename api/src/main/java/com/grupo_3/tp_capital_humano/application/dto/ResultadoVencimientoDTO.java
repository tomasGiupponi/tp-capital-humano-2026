package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO con el resumen de ejecución del proceso batch de cierre de cuestionarios vencidos (CU 32).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResultadoVencimientoDTO {

    private LocalDateTime fechaInicio;
    private LocalDateTime fechaFin;
    private int cantidadProcesados;
    private int pasadosASinContestar;
    private int pasadosAIncompleto;
    private String mensaje;
}
