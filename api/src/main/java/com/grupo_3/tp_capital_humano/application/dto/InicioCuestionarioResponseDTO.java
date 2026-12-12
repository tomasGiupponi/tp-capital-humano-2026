package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de respuesta al iniciar o retomar un cuestionario (CU 26).
 * Contiene los datos del candidato y puesto evaluado, las instrucciones oficiales,
 * el tiempo restante calculado con {@code java.time.Duration}, el conteo de accesos
 * y el primer bloque pendiente de resolución.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InicioCuestionarioResponseDTO {

    private UUID cuestionarioId;
    private String clave;
    private NombreEstadoCuestionario estado;
    private Integer nroCandidato;
    private String nombreCompletoCandidato;
    private String documentoCandidato;
    private String codigoPuesto;
    private String nombrePuesto;
    private String empresaPuesto;
    private String instrucciones;
    private long tiempoMaximoMinutos;
    private long tiempoRestanteSegundos;
    private String tiempoRestanteIso;
    private int cantidadAccesos;
    private int maximoAccesos;
    private int totalBloques;
    private int bloquesContestados;
    private LocalDateTime fechaHoraInicio;
    private BloqueCuestionarioDTO bloquePendiente;
}
