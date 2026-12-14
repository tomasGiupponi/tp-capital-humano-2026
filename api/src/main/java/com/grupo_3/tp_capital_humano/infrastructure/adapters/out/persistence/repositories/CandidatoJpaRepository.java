package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;

public interface CandidatoJpaRepository extends JpaRepository<Candidato, Integer> {
    @Query("""
            SELECT c FROM Candidato c
            WHERE (CAST(:apellido AS string) IS NULL OR LOWER(c.apellido) LIKE LOWER(CONCAT('%', CAST(:apellido AS string), '%')))
            AND (CAST(:nombre AS string) IS NULL OR LOWER(c.nombre) LIKE LOWER(CONCAT('%', CAST(:nombre AS string), '%')))
            AND (:nroCandidato IS NULL OR c.nroCandidato = :nroCandidato)
            AND c.eliminado = false
            """)
    List<Candidato> findByFiltros(
            @Param("apellido") String apellido,
            @Param("nombre") String nombre,
            @Param("nroCandidato") Integer nroCandidato);
}
