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
    private final Long usuarioProprietarioId;

    @JsonRawValue
    private final String dadosAnteriores;

    @JsonRawValue
    private final String dadosNovos;

    private final LocalDateTime dataHora;

    private LogAuditoriaResponseDTO(LogAuditoriaBase log) {
        this.id                   = log.getId();
        this.tabelaNome           = log.getTabelaNome();
        this.operacao             = log.getOperacao();
        this.idRegistroAfetado    = log.getIdRegistroAfetado();
        this.usuarioExecutorId    = log.getUsuarioExecutorId();
        this.usuarioProprietarioId = log.getUsuarioProprietarioId();
        this.dadosAnteriores      = blankToNull(log.getDadosAnteriores());
        this.dadosNovos           = blankToNull(log.getDadosNovos());
        this.dataHora             = log.getDataHora();
    }

    public static LogAuditoriaResponseDTO from(LogAuditoriaBase log) {
        return new LogAuditoriaResponseDTO(log);
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }
}
