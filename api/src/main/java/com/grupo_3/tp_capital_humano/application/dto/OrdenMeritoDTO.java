package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

/**
 * DTO del reporte final de Orden de Mérito para un puesto (CU 28), incluyendo
 * los tres bloques de clasificación (aprobados, no aprobados y no completos),
 * la lista unificada de ítems y los totales del reporte.
 */
@Getter
@Setter
public class OrdenMeritoDTO extends Reporte {
    private String puestoCodigo;
    private String puestoNombre;
    private String empresa;
    private UUID evaluacionId;
    private LocalDate fechaEvaluacion;
    private boolean incluyeTodasLasEvaluaciones;
    private List<ItemOrdenMeritoDTO> aprobados = new ArrayList<>();
    private List<ItemOrdenMeritoDTO> noAprobados = new ArrayList<>();
    private List<ItemOrdenMeritoDTO> noCompletos = new ArrayList<>();
    private List<ItemOrdenMeritoDTO> items = new ArrayList<>();
    private int totalCandidatos;
    private int totalAprobados;
    private int totalNoAprobados;
    private int totalNoCompletos;
}
