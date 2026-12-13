package com.grupo_3.tp_capital_humano.application.ports.out.integration;

import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;

/**
 * Puerto de salida para la integración con el sistema externo de gestión de
 * candidatos y CV mediante importación masiva desde archivo CSV (CU 06).
 */
public interface ImportacionCandidatos {

    /**
     * Importa candidatos desde un archivo CSV delimitado por punto y coma ({@code ;}),
     * aplicando altas nuevas, actualizaciones y bajas lógicas según corresponda.
     *
     * @param rutaArchivo ruta del archivo CSV a procesar.
     * @return resumen estadístico con la cantidad de candidatos creados, actualizados y eliminados.
     */
    RegistroImportacionDTO importarCandidatos(String rutaArchivo);
}
