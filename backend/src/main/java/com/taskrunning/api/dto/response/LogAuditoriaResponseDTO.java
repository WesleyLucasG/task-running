package com.taskrunning.api.dto.response;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.taskrunning.api.entity.LogAuditoriaBase;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class LogAuditoriaResponseDTO {

    private final Long id;
    private final String tabelaNome;
    private final String operacao;
    private final Long idRegistroAfetado;
    private final Long usuarioExecutorId;
    private final String emailExecutor;
    private final Long usuarioProprietarioId;
    private final String emailProprietario;

    @JsonRawValue
    private final String dadosAnteriores;

    @JsonRawValue
    private final String dadosNovos;

    private final LocalDateTime dataHora;

    private LogAuditoriaResponseDTO(LogAuditoriaBase log, String emailExecutor, String emailProprietario) {
        this.id                    = log.getId();
        this.tabelaNome            = log.getTabelaNome();
        this.operacao              = log.getOperacao();
        this.idRegistroAfetado     = log.getIdRegistroAfetado();
        this.usuarioExecutorId     = log.getUsuarioExecutorId();
        this.emailExecutor         = emailExecutor;
        this.usuarioProprietarioId = log.getUsuarioProprietarioId();
        this.emailProprietario     = emailProprietario;
        this.dadosAnteriores       = blankToNull(log.getDadosAnteriores());
        this.dadosNovos            = blankToNull(log.getDadosNovos());
        this.dataHora              = log.getDataHora();
    }

    public static LogAuditoriaResponseDTO from(LogAuditoriaBase log, String emailExecutor, String emailProprietario) {
        return new LogAuditoriaResponseDTO(log, emailExecutor, emailProprietario);
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }
}
