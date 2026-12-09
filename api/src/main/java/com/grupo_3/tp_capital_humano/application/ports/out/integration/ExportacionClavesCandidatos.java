package com.grupo_3.tp_capital_humano.application.ports.out.integration;

import java.util.List;

import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

public interface ExportacionClavesCandidatos {
    void exportarClavesCandidatos(List<Candidato> candidatos, Puesto puesto, String carpeta);
}
