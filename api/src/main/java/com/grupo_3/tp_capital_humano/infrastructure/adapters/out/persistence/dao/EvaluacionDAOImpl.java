package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.EvaluacionDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.BloqueCuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;
import com.grupo_3.tp_capital_humano.domain.model.entities.Evaluacion;
import com.grupo_3.tp_capital_humano.domain.model.entities.Puesto;
import com.grupo_3.tp_capital_humano.domain.model.entities.ResultadoCompetencia;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.CuestionarioJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.EvaluacionJpaRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class EvaluacionDAOImpl implements EvaluacionDAO {
    private final EvaluacionJpaRepository evalaucionRepo;
    private final CuestionarioJpaRepository cuestionarioRepo;

    @Override
    @Transactional
    public void crearEvaluacion(Evaluacion evaluacion, List<Cuestionario> cuestionarios) {
        Evaluacion evaluacionGuardada = evalaucionRepo.save(evaluacion);

        if (cuestionarios != null && !cuestionarios.isEmpty()) {
            for (Cuestionario c : cuestionarios) {
                c.setEvaluacion(evaluacionGuardada);
            }
        }

        cuestionarioRepo.saveAll(cuestionarios);
    }

    @Override
    public Optional<Cuestionario> obtenerCuestionarioPorClave(String clave) {

    }

    @Override
    public List<Cuestionario> obtenerCuestionariosActivosOEnProceso(Candidato candidato) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'obtenerCuestionariosActivosOEnProceso'");
    }

    @Override
    public void guardarBloque(Cuestionario cuestionario, BloqueCuestionario bloque) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'guardarBloque'");
    }

    @Override
    public void guardarResultados(Cuestionario cuestionario, List<ResultadoCompetencia> resultados) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'guardarResultados'");
    }

    @Override
    public List<Cuestionario> obtenerVencidos(LocalDateTime fechaHora) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'obtenerVencidos'");
    }

    @Override
    public void actualizarEstado(Cuestionario cuestionario) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'actualizarEstado'");
    }

    @Override
    public List<Evaluacion> obtenerEvaluacionesPorPuesto(Puesto puesto) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'obtenerEvaluacionesPorPuesto'");
    }

}
