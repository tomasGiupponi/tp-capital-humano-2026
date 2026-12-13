package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;

public interface EvaluacionJpaRepository extends JpaRepository<Evaluacion, UUID> {
    List<Evaluacion> findByPuesto(Puesto puesto);

    @Query("""
            SELECT e FROM Evaluacion e
            JOIN FETCH e.puesto
            WHERE e.id = :id
            """)
    Optional<Evaluacion> findByIdWithPuesto(@Param("id") UUID id);
}
