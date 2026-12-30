package com.trendsit.smartcash;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class SmartCashApplicationTests {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void contextLoadsAndAppliesFlywayMigrationsWithElevenSeedCategories() {
        Integer totalCategorias = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM categoria", Integer.class);
        Integer totalEntradas = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM categoria WHERE tipo = 'ENTRADA'", Integer.class);
        Integer totalSaidas = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM categoria WHERE tipo = 'SAIDA'", Integer.class);

        assertThat(totalCategorias).isEqualTo(11);
        assertThat(totalEntradas).isEqualTo(4);
        assertThat(totalSaidas).isEqualTo(7);
    }
}
