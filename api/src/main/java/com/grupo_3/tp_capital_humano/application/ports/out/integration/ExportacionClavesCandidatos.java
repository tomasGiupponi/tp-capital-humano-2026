package com.grupo_3.tp_capital_humano.application.ports.out.integration;

import java.util.List;

import com.grupo_3.tp_capital_humano.application.dto.ArchivoExportadoDTO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

/**
 * Puerto de salida de integración para la exportación de claves de acceso de
 * candidatos generadas en una evaluación (CU 25 — Pasos 14 a 18).
 */
public interface ExportacionClavesCandidatos {

    /**
     * Genera el archivo descargable con las claves alfanuméricas asignadas a los
     * candidatos de una evaluación para el puesto indicado.
     *
     * @param cuestionarios lista de cuestionarios generados en la evaluación.
     * @param puesto        puesto al que corresponde la evaluación.
     * @return archivo exportado con nombre, contentType y bytes del documento.
     */
    ArchivoExportadoDTO exportarClavesCandidatos(List<Cuestionario> cuestionarios, Puesto puesto);
}
