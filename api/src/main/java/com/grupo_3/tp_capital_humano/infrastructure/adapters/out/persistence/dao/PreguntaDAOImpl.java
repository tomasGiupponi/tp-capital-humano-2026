package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.util.List;

import org.springframework.stereotype.Repository;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.PreguntaDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Competencia;
import com.grupo_3.tp_capital_humano.domain.model.entities.Factor;
import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;
import com.grupo_3.tp_capital_humano.domain.model.entities.Pregunta;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.OpcionDeRespuestaJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.PreguntaJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class PreguntaDAOImpl implements PreguntaDAO {
    private final PreguntaJpaRepository preguntaRepo;
    private final OpcionDeRespuestaJpaRepository opcionDeRespuestaRepo;

    @Override
    public void guardar(Pregunta pregunta) {
        preguntaRepo.save(pregunta);
    }

    @Override
    public List<Pregunta> buscar(Competencia competencia, Factor factor, String nombrePregunta) {
        return preguntaRepo.buscarByFiltros(competencia, factor, nombrePregunta);
    }

    @Override
    public List<Pregunta> obtenerPreguntasActivasPorFactor(Factor factor) {
        return preguntaRepo.findByFactorAndActivaTrue(factor);
    }

    @Override
    public void guardarOpcionDeRespuesta(OpcionDeRespuesta opcionDeRespuesta) {
        opcionDeRespuestaRepo.save(opcionDeRespuesta);
    }

    @Override
    public List<OpcionDeRespuesta> buscarOpcionesDeRespuesta(String nombre) {
        return opcionDeRespuestaRepo.findByNombreContainingIgnoreCaseAndActivaTrue(nombre);
    }

}
