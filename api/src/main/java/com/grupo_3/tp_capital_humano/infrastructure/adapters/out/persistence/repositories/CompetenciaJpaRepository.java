package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;

public interface CompetenciaJpaRepository extends JpaRepository<Competencia, String> {
    @Query("""
            SELECT c FROM Competencia c
            WHERE (CAST(:nombre AS string) IS NULL OR LOWER(c.nombre) LIKE LOWER(CONCAT('%', CAST(:nombre AS string), '%')))
            AND c.activa = true
            """)
    List<Competencia> buscarPorNombre(@Param("nombre") String nombre);
}
