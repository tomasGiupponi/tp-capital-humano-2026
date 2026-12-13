package com.grupo_3.tp_capital_humano.application.ports.in;

import com.grupo_3.tp_capital_humano.application.dto.OrdenMeritoDTO;

/**
 * Puerto de entrada para el caso de uso Emitir Orden de Mérito (CU 28).
 */
public interface ServicioOrdenMerito {

    /**
     * Genera el reporte completo de orden de mérito para el puesto indicado,
     * clasificando a los candidatos en aprobados (ordenados de forma descendente
     * por puntaje), no aprobados y cuestionarios no completos.
     *
     * @param puestoCodigo código único del puesto objetivo.
     * @return reporte de orden de mérito listo para su visualización e impresión.
     */
    OrdenMeritoDTO generarOrdenMerito(String puestoCodigo);
}
