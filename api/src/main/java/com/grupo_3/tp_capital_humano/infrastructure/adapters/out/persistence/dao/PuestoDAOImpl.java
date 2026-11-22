package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Repository;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PuestoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.PuestoJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class PuestoDAOImpl implements PuestoDAO {

    private final PuestoJpaRepository puestoRepo;

    @Override
    public void guardar(Puesto puesto) {
        puestoRepo.save(puesto);
    }

    @Override
    public List<Puesto> buscarPorFiltros(String codigo, String nombre, String empresa) {
        return puestoRepo.findByFiltros(codigo, nombre, empresa);
    }

    @Override
    public Optional<Puesto> obtenerConCompetencias(String codigo) {
        return puestoRepo.findByCodigoWithCompetencias(codigo.trim().toUpperCase());
    }

}
