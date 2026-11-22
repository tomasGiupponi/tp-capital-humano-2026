package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;

public interface ResultadoCompetenciaJpaRepository extends JpaRepository<ResultadoCompetencia, UUID> {

}
