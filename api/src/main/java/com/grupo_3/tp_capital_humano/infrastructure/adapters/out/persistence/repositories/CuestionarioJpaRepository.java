package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;

public interface CuestionarioJpaRepository extends JpaRepository<Cuestionario, UUID> {
    Optional<Cuestionario> findByClave(String clave);

    @Query("""
            SELECT c FROM Cuestionario c
            JOIN FETCH c.candidato
            WHERE c.evaluacion = :evaluacion
            """)
    List<Cuestionario> findByEvaluacionWithCandidato(@Param("evaluacion") Evaluacion evaluacion);

    @Query("""
            SELECT c FROM Cuestionario c
            WHERE c.candidato = :candidato
            AND c.nombreEstado IN (
                com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario.ACTIVO,
                com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario.EN_PROCESO
            )
            """)
    List<Cuestionario> findActivosOEnProceso(@Param("candidato") Candidato candidato);

    @Query("""
            SELECT c FROM Cuestionario c
            WHERE c.fechaFin < :fechaHora
            AND c.nombreEstado IN (
                com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario.ACTIVO,
                com.grupo_3.tp_capital_humano.domain.model.enums.NombreEstadoCuestionario.EN_PROCESO
            )
            """)
    List<Cuestionario> findVencidos(@Param("fechaHora") LocalDateTime fechaHora);
}
