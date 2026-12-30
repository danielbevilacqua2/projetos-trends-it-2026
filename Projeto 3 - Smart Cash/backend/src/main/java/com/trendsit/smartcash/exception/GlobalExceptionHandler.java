package com.trendsit.smartcash.exception;

import jakarta.validation.ConstraintViolationException;
import java.net.URI;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        ProblemDetail problem = createProblem(
                HttpStatus.BAD_REQUEST,
                "Dados de entrada inválidos",
                "Um ou mais campos estão inválidos. Verifique os dados informados.",
                "validacao-entrada");

        Map<String, String> errors = new LinkedHashMap<>();
        for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
            errors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
        }
        problem.setProperty("errors", errors);
        return problem;
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleConstraintViolation(ConstraintViolationException ex) {
        ProblemDetail problem = createProblem(
                HttpStatus.BAD_REQUEST,
                "Parâmetros inválidos",
                "Um ou mais parâmetros da requisição são inválidos.",
                "validacao-parametros");

        Map<String, String> errors = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(v ->
                errors.putIfAbsent(v.getPropertyPath().toString(), v.getMessage()));
        problem.setProperty("errors", errors);
        return problem;
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleMessageNotReadable(HttpMessageNotReadableException ex) {
        return createProblem(
                HttpStatus.BAD_REQUEST,
                "Corpo da requisição inválido",
                "JSON malformado ou valor incompatível com o tipo esperado (verifique datas YYYY-MM-DD, números e enums).",
                "requisicao-ilegivel");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String paramName = ex.getName();
        return createProblem(
                HttpStatus.BAD_REQUEST,
                "Parâmetro com formato inválido",
                "O parâmetro '" + paramName + "' possui um valor inválido.",
                "parametro-invalido");
    }

    @ExceptionHandler(PeriodoInvalidoException.class)
    public ProblemDetail handlePeriodoInvalido(PeriodoInvalidoException ex) {
        return createProblem(
                HttpStatus.BAD_REQUEST,
                "Período inválido",
                ex.getMessage(),
                "periodo-invalido");
    }

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ProblemDetail handleNotFound(RecursoNaoEncontradoException ex) {
        return createProblem(
                HttpStatus.NOT_FOUND,
                "Recurso não encontrado",
                ex.getMessage(),
                "recurso-nao-encontrado");
    }

    @ExceptionHandler(RegraNegocioException.class)
    public ProblemDetail handleRegraNegocio(RegraNegocioException ex) {
        return createProblem(
                HttpStatus.UNPROCESSABLE_ENTITY,
                "Violação de regra de negócio",
                ex.getMessage(),
                "regra-de-negocio");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrity(DataIntegrityViolationException ex) {
        return createProblem(
                HttpStatus.CONFLICT,
                "Conflito de integridade de dados",
                "Não foi possível concluir a operação devido a uma restrição de integridade dos dados.",
                "conflito-integridade");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleGeneric(Exception ex) {
        LOGGER.error("Erro interno inesperado", ex);
        return createProblem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Erro interno do servidor",
                "Ocorreu um erro interno inesperado. Tente novamente mais tarde.",
                "erro-interno");
    }

    private ProblemDetail createProblem(HttpStatus status, String title, String detail, String slug) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setType(URI.create("https://smartcash.trendsit.local/errors/" + slug));
        problem.setProperty("timestamp", Instant.now().toString());
        return problem;
    }
}
