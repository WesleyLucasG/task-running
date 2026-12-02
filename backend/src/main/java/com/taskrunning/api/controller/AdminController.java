package com.taskrunning.api.controller;

import com.taskrunning.api.dto.response.LogAuditoriaResponseDTO;
import com.taskrunning.api.entity.LogAuditoriaBase;
import com.taskrunning.api.entity.Usuario;
import com.taskrunning.api.repository.LogAuditoriaAtividadeRepository;
import com.taskrunning.api.repository.LogAuditoriaContaRepository;
import com.taskrunning.api.repository.LogAuditoriaEconomiaRepository;
import com.taskrunning.api.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final LogAuditoriaAtividadeRepository atividadeRepo;
    private final LogAuditoriaContaRepository contaRepo;
    private final LogAuditoriaEconomiaRepository economiaRepo;
    private final UsuarioRepository usuarioRepository;

    @GetMapping("/logs/atividade")
    public ResponseEntity<Page<LogAuditoriaResponseDTO>> logsAtividade(
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "50") int tamanho,
            @RequestParam(required = false) String operacao) {
        var pr = pageRequest(pagina, tamanho);
        var page = (operacao != null && !operacao.isBlank())
                ? atividadeRepo.findByOperacao(operacao.toUpperCase(), pr)
                : atividadeRepo.findAll(pr);
        return ResponseEntity.ok(enrich(page));
    }

    @GetMapping("/logs/conta")
    public ResponseEntity<Page<LogAuditoriaResponseDTO>> logsConta(
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "50") int tamanho,
            @RequestParam(required = false) String operacao) {
        var pr = pageRequest(pagina, tamanho);
        var page = (operacao != null && !operacao.isBlank())
                ? contaRepo.findByOperacao(operacao.toUpperCase(), pr)
                : contaRepo.findAll(pr);
        return ResponseEntity.ok(enrich(page));
    }

    @GetMapping("/logs/economia")
    public ResponseEntity<Page<LogAuditoriaResponseDTO>> logsEconomia(
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "50") int tamanho,
            @RequestParam(required = false) String operacao) {
        var pr = pageRequest(pagina, tamanho);
        var page = (operacao != null && !operacao.isBlank())
                ? economiaRepo.findByOperacao(operacao.toUpperCase(), pr)
                : economiaRepo.findAll(pr);
        return ResponseEntity.ok(enrich(page));
    }

    // Busca todos os emails dos usuários referenciados na página em uma única query
    private <T extends LogAuditoriaBase> Page<LogAuditoriaResponseDTO> enrich(Page<T> page) {
        Set<Long> ids = page.getContent().stream()
                .flatMap(l -> Stream.of(l.getUsuarioExecutorId(), l.getUsuarioProprietarioId()))
                .filter(id -> id != null)
                .collect(Collectors.toSet());

        Map<Long, String> emailPorId = usuarioRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Usuario::getId, Usuario::getEmail));

        List<LogAuditoriaResponseDTO> dtos = page.getContent().stream()
                .map(l -> LogAuditoriaResponseDTO.from(
                        l,
                        l.getUsuarioExecutorId() != null ? emailPorId.get(l.getUsuarioExecutorId()) : null,
                        l.getUsuarioProprietarioId() != null ? emailPorId.get(l.getUsuarioProprietarioId()) : null
                ))
                .toList();

        return new PageImpl<>(dtos, page.getPageable(), page.getTotalElements());
    }

    private PageRequest pageRequest(int pagina, int tamanho) {
        return PageRequest.of(pagina, Math.min(tamanho, 100),
                Sort.by(Sort.Direction.DESC, "dataHora"));
    }
}
