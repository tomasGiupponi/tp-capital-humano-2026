package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;

public interface ResultadoCompetenciaJpaRepository extends JpaRepository<ResultadoCompetencia, UUID> {

    @Query("""
            SELECT rc FROM ResultadoCompetencia rc
            JOIN FETCH rc.competencia
            WHERE rc.cuestionario = :cuestionario
            """)
    List<ResultadoCompetencia> findByCuestionarioWithCompetencia(@Param("cuestionario") Cuestionario cuestionario);
}
