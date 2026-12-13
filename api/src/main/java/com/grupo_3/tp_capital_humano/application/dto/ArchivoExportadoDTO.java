package com.grupo_3.tp_capital_humano.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO que encapsula un archivo binario generado para su descarga desde la API
 * REST, junto con su nombre sugerido y tipo MIME (CU 25 — exportación Excel).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ArchivoExportadoDTO {

    private String nombreArchivo;
    private String contentType;
    private byte[] contenido;
}
