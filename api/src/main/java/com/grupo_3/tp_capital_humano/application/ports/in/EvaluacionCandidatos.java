package com.grupo_3.tp_capital_humano.application.ports.in;

import java.util.List;

import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

public interface EvaluacionCandidatos {
    Evaluacion generarEvaluacion(List<Candidato> candidatos, Puesto puesto);
}
