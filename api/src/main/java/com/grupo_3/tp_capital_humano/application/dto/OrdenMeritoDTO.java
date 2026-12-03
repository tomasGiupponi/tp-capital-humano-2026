package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OrdenMeritoDTO extends Reporte {
    private String puestoCodigo;
    private String puestoNombre;
    private UUID evaluacionId;
    private LocalDate fechaEvaluacion;
    private List<ItemOrdenMeritoDTO> items;
}
