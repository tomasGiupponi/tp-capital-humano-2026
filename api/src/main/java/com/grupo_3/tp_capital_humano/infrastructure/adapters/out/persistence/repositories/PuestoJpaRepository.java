package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PuestoJpaRepository extends JpaRepository<Puesto, String> {

    @Query("""
        SELECT p FROM Puesto p
        WHERE (CAST(:codigo AS string) IS NULL OR LOWER(p.codigo) LIKE LOWER(CONCAT('%', CAST(:codigo AS string), '%')))
        AND (CAST(:nombre AS string) IS NULL OR LOWER(p.nombre) LIKE LOWER(CONCAT('%', CAST(:nombre AS string), '%')))
        AND (CAST(:empresa AS string) IS NULL OR LOWER(p.empresa) LIKE LOWER(CONCAT('%', CAST(:empresa AS string), '%')))                        
        AND p.activo = true
        """)
    List<Puesto> findByFiltros(@Param("codigo") String codigo,
                               @Param("nombre") String nombre,
                               @Param("empresa") String empresa);

    @Query("""
        SELECT DISTINCT p FROM Puesto p
        LEFT JOIN FETCH p.ponderaciones pond
        LEFT JOIN FETCH pond.competencia
        WHERE p.codigo = :codigo
    """)
    Optional<Puesto> findByCodigoWithCompetencias(@Param("codigo") String codigo);
}
