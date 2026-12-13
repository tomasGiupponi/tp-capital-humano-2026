package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.BloqueCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.BloqueCuestionarioJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.CuestionarioJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.EvaluacionJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.ResultadoCompetenciaJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class EvaluacionDAOImpl implements EvaluacionDAO {
    private final EvaluacionJpaRepository evaluacionRepo;
    private final CuestionarioJpaRepository cuestionarioRepo;
    private final BloqueCuestionarioJpaRepository bloqueCuestionarioRepo;
    private final ResultadoCompetenciaJpaRepository resultadoCompetenciaRepo;

    @Override
    @Transactional
    public void crearEvaluacion(Evaluacion evaluacion, List<Cuestionario> cuestionarios) {
        evaluacionRepo.save(evaluacion);

        if (cuestionarios != null && !cuestionarios.isEmpty()) {
            cuestionarioRepo.saveAll(cuestionarios);
        }
    }

    @Override
    public Optional<Cuestionario> obtenerCuestionarioPorClave(String clave) {
        return cuestionarioRepo.findByClave(clave);
    }

    @Override
    public Optional<Cuestionario> obtenerCuestionarioPorId(UUID id) {
        return cuestionarioRepo.findById(id);
    }

    @Override
    public List<Cuestionario> obtenerCuestionariosActivosOEnProceso(Candidato candidato) {
        return cuestionarioRepo.findActivosOEnProceso(candidato);
    }

    @Override
    @Transactional
    public void guardarBloque(Cuestionario cuestionario, BloqueCuestionario bloque) {
        bloqueCuestionarioRepo.save(bloque);
        if (cuestionario != null) {
            cuestionarioRepo.save(cuestionario);
        }
    }

    @Override
    @Transactional
    public void guardarResultados(Cuestionario cuestionario, List<ResultadoCompetencia> resultados) {
        if (resultados != null && !resultados.isEmpty()) {
            resultadoCompetenciaRepo.saveAll(resultados);
        }
        if (cuestionario != null) {
            cuestionarioRepo.save(cuestionario);
        }
    }

    @Override
    public List<Cuestionario> obtenerVencidos(LocalDateTime fechaHora) {
        return cuestionarioRepo.findVencidos(fechaHora);
    }

    @Override
    public void actualizarEstado(Cuestionario cuestionario) {
        cuestionarioRepo.save(cuestionario);     
    }

    @Override
    public List<Evaluacion> obtenerEvaluacionesPorPuesto(Puesto puesto) {
        return evaluacionRepo.findByPuesto(puesto);
    }

    @Override
    public Optional<Evaluacion> obtenerEvaluacionPorId(UUID id) {
        return evaluacionRepo.findByIdWithPuesto(id);
    }

    @Override
    public List<Cuestionario> obtenerCuestionariosPorEvaluacion(Evaluacion evaluacion) {
        return cuestionarioRepo.findByEvaluacionWithCandidato(evaluacion);
    }

    @Override
    public List<ResultadoCompetencia> obtenerResultadosPorCuestionario(Cuestionario cuestionario) {
        return resultadoCompetenciaRepo.findByCuestionarioWithCompetencia(cuestionario);
    }

}
