package com.grupo_3.tp_capital_humano.application.dto;

import java.time.LocalDate;

import com.grupo_3.tp_capital_humano.domain.model.enums.Genero;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de salida con el detalle completo de un candidato activo para el listado
 * y filtrado posterior a la importación masiva (CU 06).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidatoDTO {

    /** Número identificador único del candidato. */
    private Integer nroCandidato;

    /** Apellido del candidato. */
    private String apellido;

    /** Nombre del candidato. */
    private String nombre;

    /** Tipo de documento ({@code DNI}, {@code LE}, {@code LC}, {@code PP}). */
    private TipoDocumento tipoDocumento;

    /** Número de documento. */
    private String nroDocumento;

    /** Fecha de nacimiento en formato ISO ({@code yyyy-MM-dd}). */
    private LocalDate fechaNacimiento;

    /** Género ({@code H} o {@code M}). */
    private Genero genero;

    /** Nacionalidad del candidato. */
    private String nacionalidad;

    /** Correo electrónico del candidato. */
    private String email;

    /** Nivel de escolaridad alcanzado. */
    private String escolaridad;

    /** Indicador de baja lógica. */
    private boolean eliminado;
}
