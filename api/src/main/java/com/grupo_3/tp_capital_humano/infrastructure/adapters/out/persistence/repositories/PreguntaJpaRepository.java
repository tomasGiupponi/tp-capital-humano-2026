package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;

public interface PreguntaJpaRepository extends JpaRepository<Pregunta, UUID> {
    @Query("""
            SELECT p FROM Pregunta p
                WHERE (:competencia IS NULL OR p.factor.competencia = :competencia)
                AND (:factor IS NULL OR p.factor = :factor)
                AND (CAST(:nombrePregunta AS string) IS NULL OR LOWER(p.nombre) LIKE LOWER(CONCAT('%', CAST(:nombrePregunta AS string), '%')))
                AND p.activa = true
                """)
    List<Pregunta> buscarByFiltros(@Param("competencia") Competencia competencia,
            @Param("factor") Factor factor,
            @Param("nombrePregunta") String nombrePregunta);

    List<Pregunta> findByFactorAndActivaTrue(Factor factor);
}
