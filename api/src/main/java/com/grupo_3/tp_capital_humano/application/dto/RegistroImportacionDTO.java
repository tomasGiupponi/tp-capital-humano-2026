package com.grupo_3.tp_capital_humano.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de resultado estadístico retornado tras ejecutar la importación masiva
 * de candidatos desde un archivo CSV (CU 06).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegistroImportacionDTO {

    /** Cantidad de candidatos nuevos creados en la base de datos. */
    private Integer creados;

    /** Cantidad de candidatos existentes cuyos datos fueron actualizados. */
    private Integer actualizados;

    /** Cantidad de candidatos marcados con baja lógica ({@code Eliminado = True}). */
    private Integer eliminados;
}
