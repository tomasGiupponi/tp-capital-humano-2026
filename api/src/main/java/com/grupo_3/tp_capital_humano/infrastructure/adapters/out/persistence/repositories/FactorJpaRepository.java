package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;

public interface FactorJpaRepository extends JpaRepository<Factor, String> {
    List<Factor> findByCompetenciaOrderByNroOrdenAsc(Competencia competencia);
}
