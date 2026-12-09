package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.ConfiguracionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.ConfiguracionCuestionario;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.ConfiguracionJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class ConfiguracionDAOImpl implements ConfiguracionDAO {
    private final ConfiguracionJpaRepository configuracionRepo;

    @Override
    public Optional<ConfiguracionCuestionario> obtenerConfiguracionCuestionario() {
        return configuracionRepo.findAll().stream().findFirst();
    }
}
