package com.grupo_3.tp_capital_humano.application.ports.in;

import java.util.List;

import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

/**
 * Puerto de entrada para el caso de uso Evaluar Candidatos (CU 25).
 */
public interface EvaluacionCandidatos {

    /**
     * Genera y persiste una evaluación para el puesto y la lista de candidatos
     * seleccionados, construyendo un cuestionario inicial en estado ACTIVO para
     * cada candidato.
     *
     * @param candidatos lista de candidatos habilitados a evaluar.
     * @param puesto     puesto objetivo de la evaluación.
     * @return la evaluación generada y persistida.
     */
    Evaluacion generarEvaluacion(List<Candidato> candidatos, Puesto puesto);
}
