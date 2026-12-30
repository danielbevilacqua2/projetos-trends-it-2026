# Stage 1: Build da aplicação com Maven + Eclipse Temurin 25 LTS (alinhado ao pom.xml)
FROM maven:3.9-eclipse-temurin-25-alpine AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B package -DskipTests

# Stage 2: Runtime enxuto com usuário não-root
FROM eclipse-temurin:25-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S smartcash && adduser -S smartcash -G smartcash

COPY --from=build /app/target/*.jar /app/app.jar
RUN chown smartcash:smartcash /app/app.jar

USER smartcash

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://localhost:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
