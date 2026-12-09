package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CompetenciaDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.CompetenciaJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.FactorJpaRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class CompetenciaDAOImpl implements CompetenciaDAO {
    private final CompetenciaJpaRepository competenciaRepo;
    private final FactorJpaRepository factorRepo;

    @Override
    public void guardar(Competencia competencia) {
        competenciaRepo.save(competencia);
    }

    @Override
    public List<Competencia> buscarPorNombre(String nombre) {
        return competenciaRepo.buscarPorNombre(nombre);
    }

    @Override
    public List<Factor> obtenerFactores(Competencia competencia) {
        return factorRepo.findByCompetenciaOrderByNroOrdenAsc(competencia);
    }

    @Override
    public void guardarFactor(Factor factor) {
        factorRepo.save(factor);
    }
}
