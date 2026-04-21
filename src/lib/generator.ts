import JSZip from 'jszip';
import { ProjectConfig } from '../types';
import { generateInfrastructure } from './generators/infraGenerator';
import { generateAiModule } from './generators/aiGenerator';
import { generateSecurityModule } from './generators/securityGenerator';

export function generateJson(config: ProjectConfig): string {
  // We export exactly what we need to hydrate the project
  return JSON.stringify(config, null, 2);
}

export function generateFolderTree(config: ProjectConfig): string {
  const basePackage = config.project.groupId.replace(/\./g, '/') + '/' + config.project.artifactId;
  
  let tree = `${config.project.name}\n`;
  tree += `├── src/main/java/${basePackage}\n`;

  if (config.architecture.type === 'hexagonal' || config.architecture.type === 'clean') {
    tree += `│   ├── domain\n`;
    tree += `│   │   ├── model\n`;
    tree += `│   │   └── repository\n`;
    tree += `│   ├── application\n`;
    tree += `│   │   ├── dto\n`;
    tree += `│   │   ├── mapper\n`;
    tree += `│   │   └── service\n`;
    tree += `│   ├── infrastructure\n`;
    tree += `│   │   ├── config\n`;
    tree += `│   │   └── persistence\n`;
    tree += `│   └── presentation\n`;
    tree += `│       └── controller\n`;
    if (config.features.springAi) {
      tree += `│   ├── ai\n`;
      tree += `│   │   ├── core\n`;
      tree += `│   │   ├── inference\n`;
      tree += `│   │   ├── processing\n`;
      tree += `│   │   ├── prompts\n`;
      tree += `│   │   └── rag\n`;
    }
  } else {
    // Monolithic
    if (config.architecture.packageOrganization === 'feature') {
      config.entities.forEach(e => {
        const name = e.name.toLowerCase();
        tree += `│   ├── ${name}\n`;
        tree += `│   │   ├── ${e.name}Controller.java\n`;
        tree += `│   │   ├── ${e.name}Service.java\n`;
        tree += `│   │   ├── ${e.name}Repository.java\n`;
        tree += `│   │   ├── ${e.name}Mapper.java\n`;
        tree += `│   │   ├── ${e.name}RequestDTO.java\n`;
        tree += `│   │   ├── ${e.name}ResponseDTO.java\n`;
        tree += `│   │   └── ${e.name}.java\n`;
      });
    } else {
      tree += `│   ├── controller\n`;
      tree += `│   ├── service\n`;
      tree += `│   ├── repository\n`;
      tree += `│   ├── model\n`;
      tree += `│   ├── dto\n`;
      tree += `│   └── mapper\n`;
      if (config.features.springAi) {
        tree += `│   ├── ai\n`;
        tree += `│   │   ├── core\n`;
        tree += `│   │   ├── inference\n`;
        tree += `│   │   ├── processing\n`;
        tree += `│   │   ├── prompts\n`;
        tree += `│   │   └── rag\n`;
      }
    }
  }
  
  tree += `├── src/main/resources\n`;
  tree += `│   └── application.yml\n`;
  if (config.features.dockerCompose) {
    tree += `├── scripts\n`;
    tree += `│   ├── setup_env.sh\n`;
    tree += `│   ├── run_tests.sh\n`;
    tree += `│   └── build_docker.sh\n`;
    tree += `├── docker-compose.yml\n`;
  }
  tree += `└── pom.xml\n`;

  return tree;
}

export async function generateZip(config: ProjectConfig): Promise<Blob> {
  const zip = new JSZip();
  
  const basePackagePath = `src/main/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}`;
  const basePackage = `${config.project.groupId}.${config.project.artifactId}`;
  const testPackagePath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}`;

  // Dependencies
  let dependenciesXml = `
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>org.projectlombok</groupId>
      <artifactId>lombok</artifactId>
      <optional>true</optional>
    </dependency>
    <dependency>
      <groupId>org.mapstruct</groupId>
      <artifactId>mapstruct</artifactId>
      <version>1.5.5.Final</version>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-test</artifactId>
      <scope>test</scope>
    </dependency>
  `;

  if (config.features.logging) {
    dependenciesXml += `
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-aop</artifactId>
    </dependency>`;
  }

  if (config.project.dependencies.includes('PostgreSQL Driver')) {
    dependenciesXml += `
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
    </dependency>`;
  } else if (config.project.dependencies.includes('MySQL Driver')) {
    dependenciesXml += `
    <dependency>
      <groupId>com.mysql</groupId>
      <artifactId>mysql-connector-j</artifactId>
      <scope>runtime</scope>
    </dependency>`;
  } else {
    dependenciesXml += `
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>runtime</scope>
    </dependency>`;
  }

  if (config.features.security !== 'none' || config.project.dependencies.includes('Spring Security')) {
    dependenciesXml += `
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.security</groupId>
      <artifactId>spring-security-test</artifactId>
      <scope>test</scope>
    </dependency>`;
    
    if (config.features.security === 'jwt') {
      dependenciesXml += `
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-api</artifactId>
      <version>0.11.5</version>
    </dependency>`;
    } else if (config.features.security === 'oauth2') {
      dependenciesXml += `
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
    </dependency>`;
    }
  }

  if (config.features.tests === 'integration' || config.features.tests === 'both') {
    dependenciesXml += `
    <dependency>
      <groupId>org.testcontainers</groupId>
      <artifactId>junit-jupiter</artifactId>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>org.testcontainers</groupId>
      <artifactId>postgresql</artifactId>
      <scope>test</scope>
    </dependency>`;
  }

  if (config.project.dependencies.includes('Swagger/OpenAPI')) {
    dependenciesXml += `
    <dependency>
      <groupId>org.springdoc</groupId>
      <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
      <version>2.3.0</version>
    </dependency>`;
  }

  // Actuator for Observability
  dependenciesXml += `
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <dependency>
      <groupId>io.micrometer</groupId>
      <artifactId>micrometer-registry-prometheus</artifactId>
      <scope>runtime</scope>
    </dependency>`;
  
  if (config.entities.some(e => e.auditFields)) {
    dependenciesXml += `
    <dependency>
      <groupId>org.hibernate.orm</groupId>
      <artifactId>hibernate-envers</artifactId>
    </dependency>`;
  }

  if (config.features.springAi) {
    dependenciesXml += `
    <dependency>
      <groupId>org.springframework.ai</groupId>
      <artifactId>spring-ai-openai-spring-boot-starter</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.ai</groupId>
      <artifactId>spring-ai-pgvector-store-spring-boot-starter</artifactId>
    </dependency>`;
  }

  // Add pom.xml
  let dependencyManagement = '';
  if (config.features.springAi) {
    dependencyManagement = `
  <dependencyManagement>
    <dependencies>
      <dependency>
        <groupId>org.springframework.ai</groupId>
        <artifactId>spring-ai-bom</artifactId>
        <version>1.0.0-SNAPSHOT</version>
        <type>pom</type>
        <scope>import</scope>
      </dependency>
    </dependencies>
  </dependencyManagement>

  <repositories>
    <repository>
      <id>spring-snapshots</id>
      <name>Spring Snapshots</name>
      <url>https://repo.spring.io/snapshot</url>
      <releases>
        <enabled>false</enabled>
      </releases>
    </repository>
    <repository>
      <id>spring-milestones</id>
      <name>Spring Milestones</name>
      <url>https://repo.spring.io/milestone</url>
      <snapshots>
        <enabled>false</enabled>
      </snapshots>
    </repository>
  </repositories>`;
  }

  zip.file('pom.xml', `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>\${config.project.springBootVersion}</version>
    <relativePath/>
  </parent>
  <groupId>\${config.project.groupId}</groupId>
  <artifactId>\${config.project.artifactId}</artifactId>
  <version>0.0.1-SNAPSHOT</version>
  <name>\${config.project.name}</name>
  <properties>
    <java.version>17</java.version>
  </properties>
\${dependencyManagement}
  <dependencies>
\${dependenciesXml}
  </dependencies>
  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-compiler-plugin</artifactId>
        <version>3.11.0</version>
        <configuration>
          <annotationProcessorPaths>
            <path>
              <groupId>org.mapstruct</groupId>
              <artifactId>mapstruct-processor</artifactId>
              <version>1.5.5.Final</version>
            </path>
            <path>
              <groupId>org.projectlombok</groupId>
              <artifactId>lombok</artifactId>
              <version>1.18.30</version>
            </path>
            <path>
              <groupId>org.projectlombok</groupId>
              <artifactId>lombok-mapstruct-binding</artifactId>
              <version>0.2.0</version>
            </path>
          </annotationProcessorPaths>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>`);
  
  // Add application.yml
  let dbUrl = 'jdbc:h2:mem:testdb';
  let dbDriver = 'org.h2.Driver';
  let dbDialect = 'org.hibernate.dialect.H2Dialect';
  if (config.project.dependencies.includes('PostgreSQL Driver')) {
    dbUrl = 'jdbc:postgresql://localhost:5432/mydb';
    dbDriver = 'org.postgresql.Driver';
    dbDialect = 'org.hibernate.dialect.PostgreSQLDialect';
  }
  let loggingYaml = `
logging:
  level:
    root: INFO
    ${basePackage}: DEBUG`;
    
  if (config.features.springAi) {
    loggingYaml += `
spring:
  ai:
    openai:
      api-key: \${OPENAI_API_KEY}
    vectorstore:
      pgvector:
        index-type: HNSW
        distance-type: COSINE_DISTANCE
        dimensions: 1536`;
  }

  zip.file('src/main/resources/application.yml', `spring:\n  application:\n    name: ${config.project.name}\n  datasource:\n    url: ${dbUrl}\n    driverClassName: ${dbDriver}\n    username: sa\n    password: password\n  jpa:\n    database-platform: ${dbDialect}\n    hibernate:\n      ddl-auto: update\nmanagement:\n  endpoints:\n    web:\n      exposure:\n        include: health,info,prometheus\n  endpoint:\n    health:\n      show-details: always\n${loggingYaml}\n`);
  
  // Call AI and Infra Generators
  generateInfrastructure(zip, config);
  generateAiModule(zip, config, basePackagePath, basePackage);

  // Add Application.java
  zip.file(`${basePackagePath}/Application.java`, `package ${basePackage};\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class Application {\n    public static void main(String[] args) {\n        SpringApplication.run(Application.class, args);\n    }\n}\n`);

  // Swagger Config
  if (config.project.dependencies.includes('Swagger/OpenAPI')) {
    zip.file(`${basePackagePath}/config/OpenApiConfig.java`, `package ${basePackage}.config;\n\nimport io.swagger.v3.oas.models.OpenAPI;\nimport io.swagger.v3.oas.models.info.Info;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\n\n@Configuration\npublic class OpenApiConfig {\n    @Bean\n    public OpenAPI customOpenAPI() {\n        return new OpenAPI()\n                .info(new Info()\n                .title("${config.project.name} API")\n                .version("1.0")\n                .description("API documentation for ${config.project.name}"));\n    }\n}\n`);
  }

  // Global Exception Handler
  if (config.features.globalExceptionHandler) {
    zip.file(`${basePackagePath}/config/GlobalExceptionHandler.java`, `package ${basePackage}.config;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.security.access.AccessDeniedException;
${config.features.security !== 'none' ? 'import org.springframework.security.core.AuthenticationException;' : ''}
import jakarta.validation.ConstraintViolationException;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;
import ${basePackage}.common.dto.ApiResponse;

@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, String>>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = ex.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(FieldError::getField, FieldError::getDefaultMessage, (existing, replacement) -> existing));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error("Validation failed", "VALIDATION_ERROR", errors));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResponse<String>> handleConstraintViolation(ConstraintViolationException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error("Constraint violation: " + ex.getMessage(), "CONSTRAINT_VIOLATION", null));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<String>> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(ApiResponse.error("Access denied: " + ex.getMessage(), "ACCESS_DENIED", null));
    }
${config.features.security !== 'none' ? `
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiResponse<String>> handleAuthentication(AuthenticationException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiResponse.error("Authentication failed: " + ex.getMessage(), "UNAUTHORIZED", null));
    }
` : ''}
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<String>> handleAllExceptions(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(ApiResponse.error("An unexpected error occurred: " + ex.getMessage(), "INTERNAL_SERVER_ERROR", null));
    }
}
`);
  }

  // AOP Logging
  if (config.features.logging) {
    zip.file(`${basePackagePath}/config/LoggingAspect.java`, `package ${basePackage}.config;\n\nimport org.aspectj.lang.ProceedingJoinPoint;\nimport org.aspectj.lang.annotation.Around;\nimport org.aspectj.lang.annotation.Aspect;\nimport org.springframework.stereotype.Component;\nimport lombok.extern.slf4j.Slf4j;\n\n@Aspect\n@Component\n@Slf4j\npublic class LoggingAspect {\n\n    @Around("within(@org.springframework.web.bind.annotation.RestController *)")\n    public Object logAround(ProceedingJoinPoint joinPoint) throws Throwable {\n        log.info("Enter: {}.{}() with argument[s] = {}", joinPoint.getSignature().getDeclaringTypeName(),\n                joinPoint.getSignature().getName(), joinPoint.getArgs());\n        try {\n            Object result = joinPoint.proceed();\n            log.info("Exit: {}.{}() with result = {}", joinPoint.getSignature().getDeclaringTypeName(),\n                    joinPoint.getSignature().getName(), result);\n            return result;\n        } catch (IllegalArgumentException e) {\n            log.error("Illegal argument: {} in {}.{}()", joinPoint.getArgs(),\n                    joinPoint.getSignature().getDeclaringTypeName(), joinPoint.getSignature().getName());\n            throw e;\n        }\n    }\n}\n`);
  }

  // JpaAuditing
  const hasAudit = config.entities.some(e => e.auditFields);
  if (hasAudit) {
    zip.file(`${basePackagePath}/config/AuditConfig.java`, `package ${basePackage}.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
${config.features.security !== 'none' ? 'import org.springframework.security.core.Authentication;\nimport org.springframework.security.core.context.SecurityContextHolder;' : ''}
import java.util.Optional;

@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorAware")
public class AuditConfig {
    @Bean
    public AuditorAware<String> auditorAware() {
        return () -> {
${config.features.security !== 'none' ? `            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated() || auth.getPrincipal().equals("anonymousUser")) {
                return Optional.of("system");
            }
            return Optional.of(auth.getName());` : `            return Optional.of("system");`}
        };
    }
}
`);
  }

  // Security (Extracted)
  let userRepoPackage = '';
  let userEntityPackage = '';
  if (config.architecture.type === 'hexagonal' || config.architecture.type === 'clean') {
    userRepoPackage = `${basePackage}.domain.repository`;
    userEntityPackage = `${basePackage}.domain.model`;
  } else if (config.architecture.packageOrganization === 'feature' || config.architecture.type === 'vertical-slice') {
    userRepoPackage = `${basePackage}.user`;
    userEntityPackage = `${basePackage}.user`;
  } else {
    userRepoPackage = `${basePackage}.repository`;
    userEntityPackage = `${basePackage}.model`;
  }
  generateSecurityModule(zip, config, basePackagePath, basePackage, userRepoPackage, userEntityPackage);

  // Dynamic Filters
  if (config.features.dynamicFilters) {
    zip.file(`${basePackagePath}/repository/specification/BaseSpecification.java`, `package ${basePackage}.repository.specification;\n\nimport org.springframework.data.jpa.domain.Specification;\n\npublic class BaseSpecification<T> {\n    public static <T> Specification<T> hasField(String field, Object value) {\n        return (root, query, cb) -> cb.equal(root.get(field), value);\n    }\n}\n`);
  }

  // CORS Config
  zip.file(`${basePackagePath}/config/CorsConfig.java`, `package ${basePackage}.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig {
    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**")
                        .allowedOriginPatterns("*")
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH")
                        .allowedHeaders("*")
                        .allowCredentials(true);
            }
        };
    }
}
`);

  // Common Base Classes
  const commonPackagePath = `${basePackagePath}/common`;
  const commonPackage = `${basePackage}.common`;
  
  zip.file(`${commonPackagePath}/dto/ApiResponse.java`, `package ${commonPackage}.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ApiResponse<T> {
    private boolean success;
    private String message;
    private T data;
    private String errorCode;
    private String errorId;
    private java.time.LocalDateTime timestamp;

    public static <T> ApiResponse<T> success(T data) {
        return ApiResponse.<T>builder()
                .success(true)
                .message("Operation successful")
                .data(data)
                .timestamp(java.time.LocalDateTime.now())
                .build();
    }
    
    public static <T> ApiResponse<T> success(T data, String message) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .timestamp(java.time.LocalDateTime.now())
                .build();
    }

    public static <T> ApiResponse<T> error(String message, String errorCode, T data) {
        return ApiResponse.<T>builder()
                .success(false)
                .message(message)
                .errorCode(errorCode)
                .errorId(java.util.UUID.randomUUID().toString())
                .data(data)
                .timestamp(java.time.LocalDateTime.now())
                .build();
    }
}`);

  // Page Response
  zip.file(`${commonPackagePath}/dto/PageResponse.java`, `package ${commonPackage}.dto;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.Page;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PageResponse<T> {
    private List<T> content;
    private int pageNumber;
    private int pageSize;
    private long totalElements;
    private int totalPages;
    private boolean last;

    public static <T> PageResponse<T> of(Page<T> page) {
        return PageResponse.<T>builder()
                .content(page.getContent())
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }
}`);

  if (hasAudit) {
    zip.file(`${commonPackagePath}/entity/BaseAuditingEntity.java`, `package ${commonPackage}.entity;

import jakarta.persistence.Column;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
public abstract class BaseAuditingEntity {

    @CreatedBy
    @Column(updatable = false)
    private String createdBy;

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedBy
    private String lastModifiedBy;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}`);
  }

  // Integration Tests
  if (config.features.tests === 'integration' || config.features.tests === 'both') {
    zip.file(`${testPackagePath}/AbstractIntegrationTest.java`, `package ${basePackage};\n\nimport org.springframework.boot.test.context.SpringBootTest;\nimport org.springframework.test.context.DynamicPropertyRegistry;\nimport org.springframework.test.context.DynamicPropertySource;\nimport org.testcontainers.containers.PostgreSQLContainer;\nimport org.testcontainers.junit.jupiter.Container;\nimport org.testcontainers.junit.jupiter.Testcontainers;\n\n@SpringBootTest\n@Testcontainers\npublic abstract class AbstractIntegrationTest {\n\n    @Container\n    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine");\n\n    @DynamicPropertySource\n    static void configureProperties(DynamicPropertyRegistry registry) {\n        registry.add("spring.datasource.url", postgres::getJdbcUrl);\n        registry.add("spring.datasource.username", postgres::getUsername);\n        registry.add("spring.datasource.password", postgres::getPassword);\n    }\n}\n`);
  }

  // Generate entities
  config.entities.forEach(e => {
    let entityPath = '';
    let entityPackage = '';
    let repoPath = '';
    let repoPackage = '';
    let servicePath = '';
    let servicePackage = '';
    let controllerPath = '';
    let controllerPackage = '';
    let dtoReqPath = '';
    let dtoResPath = '';
    let dtoPackage = '';
    let mapperPath = '';
    let mapperPackage = '';
    
    if (config.architecture.type === 'hexagonal' || config.architecture.type === 'clean') {
      entityPath = `${basePackagePath}/domain/model/${e.name}.java`;
      entityPackage = `${basePackage}.domain.model`;
      repoPath = `${basePackagePath}/domain/repository/${e.name}Repository.java`;
      repoPackage = `${basePackage}.domain.repository`;
      servicePath = `${basePackagePath}/application/service/${e.name}Service.java`;
      servicePackage = `${basePackage}.application.service`;
      controllerPath = `${basePackagePath}/presentation/controller/${e.name}Controller.java`;
      controllerPackage = `${basePackage}.presentation.controller`;
      dtoReqPath = `${basePackagePath}/application/dto/${e.name}RequestDTO.java`;
      dtoResPath = `${basePackagePath}/application/dto/${e.name}ResponseDTO.java`;
      dtoPackage = `${basePackage}.application.dto`;
      mapperPath = `${basePackagePath}/application/mapper/${e.name}Mapper.java`;
      mapperPackage = `${basePackage}.application.mapper`;
    } else {
      if (config.architecture.packageOrganization === 'feature' || config.architecture.type === 'vertical-slice') {
        const feature = e.name.toLowerCase();
        entityPath = `${basePackagePath}/${feature}/${e.name}.java`;
        entityPackage = `${basePackage}.${feature}`;
        repoPath = `${basePackagePath}/${feature}/${e.name}Repository.java`;
        repoPackage = `${basePackage}.${feature}`;
        servicePath = `${basePackagePath}/${feature}/${e.name}Service.java`;
        servicePackage = `${basePackage}.${feature}`;
        controllerPath = `${basePackagePath}/${feature}/${e.name}Controller.java`;
        controllerPackage = `${basePackage}.${feature}`;
        dtoReqPath = `${basePackagePath}/${feature}/${e.name}RequestDTO.java`;
        dtoResPath = `${basePackagePath}/${feature}/${e.name}ResponseDTO.java`;
        dtoPackage = `${basePackage}.${feature}`;
        mapperPath = `${basePackagePath}/${feature}/${e.name}Mapper.java`;
        mapperPackage = `${basePackage}.${feature}`;
      } else {
        entityPath = `${basePackagePath}/model/${e.name}.java`;
        entityPackage = `${basePackage}.model`;
        repoPath = `${basePackagePath}/repository/${e.name}Repository.java`;
        repoPackage = `${basePackage}.repository`;
        servicePath = `${basePackagePath}/service/${e.name}Service.java`;
        servicePackage = `${basePackage}.service`;
        controllerPath = `${basePackagePath}/controller/${e.name}Controller.java`;
        controllerPackage = `${basePackage}.controller`;
        dtoReqPath = `${basePackagePath}/dto/${e.name}RequestDTO.java`;
        dtoResPath = `${basePackagePath}/dto/${e.name}ResponseDTO.java`;
        dtoPackage = `${basePackage}.dto`;
        mapperPath = `${basePackagePath}/mapper/${e.name}Mapper.java`;
        mapperPackage = `${basePackage}.mapper`;
      }
    }

    let imports = ['import jakarta.persistence.*;', 'import lombok.Data;', 'import jakarta.validation.constraints.*;'];
    if (e.auditFields) {
      imports.push('import org.springframework.data.annotation.CreatedDate;');
      imports.push('import org.springframework.data.annotation.LastModifiedDate;');
      imports.push('import org.springframework.data.jpa.domain.support.AuditingEntityListener;');
      imports.push('import java.time.LocalDateTime;');
    }
    
    let annotations = ['@Data', '@Entity', `@Table(name = "${e.name.toLowerCase()}s")`];
    let extendsClause = '';
    
    if (e.auditFields) {
      imports.push(`import ${commonPackage}.entity.BaseAuditingEntity;`);
      imports.push('import org.hibernate.envers.Audited;');
      extendsClause = ' extends BaseAuditingEntity';
      annotations.push('@Audited');
    }
    if (e.softDelete) {
      imports.push('import org.hibernate.annotations.SQLDelete;');
      imports.push('import org.hibernate.annotations.Where;');
      annotations.push(`@SQLDelete(sql = "UPDATE ${e.name.toLowerCase()}s SET deleted = true WHERE id=?")`);
      annotations.push('@Where(clause = "deleted=false")');
    }

    let fieldsCode = e.fields.map(f => {
      let fieldAnnos = [];
      let javadoc = f.description ? `    /**\n     * ${f.description}\n     */\n` : '';
      if (f.name === 'id') fieldAnnos.push('@Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)');
      else {
        let col = `@Column(name = "${f.name}"`;
        if (!f.nullable) {
          col += ', nullable = false';
          if (f.type === 'String') {
            if (f.notEmpty) {
              fieldAnnos.push('@NotEmpty');
              imports.push('import jakarta.validation.constraints.NotEmpty;');
            } else {
              fieldAnnos.push('@NotBlank');
              imports.push('import jakarta.validation.constraints.NotBlank;');
            }
          } else {
            fieldAnnos.push('@NotNull');
          }
        }
        
        if (f.type === 'String' && f.name.toLowerCase().includes('email')) {
          fieldAnnos.push('@Email(message = "Email should be valid")');
          imports.push('import jakarta.validation.constraints.Email;');
        }
        if (f.unique) col += ', unique = true';
        if (f.length) {
          col += `, length = ${f.length}`;
        }
        col += ')';
        fieldAnnos.push(col);

        if (f.type === 'String' && (f.minLength || f.maxLength || f.length)) {
          let min = f.minLength || 0;
          let max = f.maxLength || f.length || 255;
          fieldAnnos.push(`@Size(min = ${min}, max = ${max})`);
        }

        if (f.type === 'String' && f.pattern) {
          fieldAnnos.push(`@Pattern(regexp = "${f.pattern.replace(/\\/g, '\\\\')}")`);
          imports.push('import jakarta.validation.constraints.Pattern;');
        }

        if (f.type === 'Enum') {
          fieldAnnos.push('@Enumerated(EnumType.STRING)');
          imports.push('import jakarta.persistence.EnumType;');
          imports.push('import jakarta.persistence.Enumerated;');
        }
      }
      let defaultAssignment = f.defaultValue ? ` = ${f.defaultValue}` : '';
      let typeName = f.type === 'Enum' ? f.name.charAt(0).toUpperCase() + f.name.slice(1) : f.type;
      return `${javadoc}    ${fieldAnnos.join('\n    ')}\n    private ${typeName} ${f.name}${defaultAssignment};`;
    }).join('\n\n');

    let relationImports = new Set<string>();
    let relationsCode = e.relations.map(r => {
      if (r.type === 'OneToMany') {
        relationImports.add('import java.util.List;');
        relationImports.add('import lombok.ToString;');
        relationImports.add('import lombok.EqualsAndHashCode;');
        relationImports.add('import jakarta.persistence.CascadeType;');
        return `    @OneToMany(mappedBy = "${e.name.toLowerCase()}", cascade = CascadeType.ALL, orphanRemoval = true)\n    @ToString.Exclude\n    @EqualsAndHashCode.Exclude\n    private List<${r.targetEntity}> ${r.targetEntity.toLowerCase()}s;`;
      } else if (r.type === 'ManyToOne') {
        relationImports.add('import jakarta.persistence.JoinColumn;');
        return `    @ManyToOne(fetch = FetchType.LAZY)\n    @JoinColumn(name = "${r.targetEntity.toLowerCase()}_id")\n    private ${r.targetEntity} ${r.targetEntity.toLowerCase()};`;
      } else if (r.type === 'OneToOne') {
        relationImports.add('import jakarta.persistence.JoinColumn;');
        relationImports.add('import jakarta.persistence.CascadeType;');
        return `    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL)\n    @JoinColumn(name = "${r.targetEntity.toLowerCase()}_id")\n    private ${r.targetEntity} ${r.targetEntity.toLowerCase()};`;
      } else if (r.type === 'ManyToMany') {
        relationImports.add('import java.util.List;');
        relationImports.add('import jakarta.persistence.JoinTable;');
        relationImports.add('import jakarta.persistence.JoinColumn;');
        relationImports.add('import lombok.ToString;');
        relationImports.add('import lombok.EqualsAndHashCode;');
        return `    @ManyToMany\n    @JoinTable(\n        name = "${e.name.toLowerCase()}_${r.targetEntity.toLowerCase()}",\n        joinColumns = @JoinColumn(name = "${e.name.toLowerCase()}_id"),\n        inverseJoinColumns = @JoinColumn(name = "${r.targetEntity.toLowerCase()}_id")\n    )\n    @ToString.Exclude\n    @EqualsAndHashCode.Exclude\n    private List<${r.targetEntity}> ${r.targetEntity.toLowerCase()}s;`;
      }
      return '';
    }).join('\n\n');

    relationImports.forEach(imp => imports.push(imp));

    if (e.softDelete) {
      fieldsCode += `\n\n    private boolean deleted = false;`;
    }
    if (relationsCode) {
      fieldsCode += `\n\n${relationsCode}`;
    }

    let entityJavadoc = e.description ? `/**\n * ${e.description}\n */\n` : '';
    let entityCode = `package ${entityPackage};\n\n${imports.join('\n')}\n\n${entityJavadoc}${annotations.join('\n')}\npublic class ${e.name}${extendsClause} {\n${fieldsCode}\n}\n`;
    zip.file(entityPath, entityCode);

    e.fields.filter(f => f.type === 'Enum').forEach(f => {
      let enumName = f.name.charAt(0).toUpperCase() + f.name.slice(1);
      let defaultEnumVals = f.name.toLowerCase() === 'role' ? 'ADMIN, USER, VIEWER' : 'VALUE1, VALUE2';
      let enumValues = f.customEnumValues ? f.customEnumValues.split(',').map(v => v.trim()).join(', ') : defaultEnumVals;
      let enumCode = `package ${entityPackage};\n\npublic enum ${enumName} {\n    ${enumValues}\n}\n`;
      let enumPath = entityPath.replace(`${e.name}.java`, `${enumName}.java`);
      zip.file(enumPath, enumCode);
    });

    // DTOs
    let dtoFieldsCode = e.fields.filter(f => f.name !== 'id').map(f => {
      let fieldAnnos = [];
      let javadoc = f.description ? `    /**\n     * ${f.description}\n     */\n` : '';
      if (!f.nullable) fieldAnnos.push('@NotNull');
      if (f.type === 'String' && (f.minLength || f.maxLength || f.length)) {
        let min = f.minLength || 0;
        let max = f.maxLength || f.length || 255;
        fieldAnnos.push(`@Size(min = ${min}, max = ${max})`);
      }
      if (f.type === 'String' && f.notEmpty) fieldAnnos.push('@NotEmpty');
      
      if (f.type === 'String' && f.name.toLowerCase().includes('email')) {
        fieldAnnos.push('@Email(message = "Email should be valid")');
      }

      if (f.type === 'String' && f.pattern) {
        fieldAnnos.push(`@Pattern(regexp = "${f.pattern.replace(/\\/g, '\\\\')}")`);
      }
      
      let typeName = f.type === 'Enum' ? f.name.charAt(0).toUpperCase() + f.name.slice(1) : f.type;
      return `${javadoc}    ${fieldAnnos.join('\n    ')}\n    private ${typeName} ${f.name};`;
    }).join('\n\n');

    let dtoReqRelationCode = e.relations
      .filter(r => r.type === 'ManyToOne' || r.type === 'OneToOne')
      .map(r => `    private Long ${r.targetEntity.toLowerCase()}Id;`)
      .join('\n');
    if (dtoReqRelationCode) {
      dtoFieldsCode += `\n\n${dtoReqRelationCode}`;
    }

    let dtoReqCode = `package ${dtoPackage};\n\nimport lombok.Data;\nimport jakarta.validation.constraints.*;\n\n@Data\npublic class ${e.name}RequestDTO {\n${dtoFieldsCode}\n}\n`;
    zip.file(dtoReqPath, dtoReqCode);

    let dtoResFieldsCode = e.fields
      .filter(f => !['password', 'secret', 'token'].includes(f.name.toLowerCase()))
      .map(f => {
        let typeName = f.type === 'Enum' ? f.name.charAt(0).toUpperCase() + f.name.slice(1) : f.type;
        return `    private ${typeName} ${f.name};`;
      })
      .join('\n');
      
    let dtoResRelationCode = e.relations
      .filter(r => r.type === 'ManyToOne' || r.type === 'OneToOne')
      .map(r => `    private Long ${r.targetEntity.toLowerCase()}Id;`)
      .join('\n');
    if (dtoResRelationCode) {
      dtoResFieldsCode += `\n${dtoResRelationCode}`;
    }

    let dtoResCode = `package ${dtoPackage};\n\nimport lombok.Data;\n\n@Data\npublic class ${e.name}ResponseDTO {\n${dtoResFieldsCode}\n}\n`;
    zip.file(dtoResPath, dtoResCode);

    // Mapper
    let mapperMappings = e.relations
      .filter(r => r.type === 'ManyToOne' || r.type === 'OneToOne')
      .map(r => `    @org.mapstruct.Mapping(source = "${r.targetEntity.toLowerCase()}Id", target = "${r.targetEntity.toLowerCase()}.id")`)
      .join('\n');
    let mapperResMappings = e.relations
      .filter(r => r.type === 'ManyToOne' || r.type === 'OneToOne')
      .map(r => `    @org.mapstruct.Mapping(source = "${r.targetEntity.toLowerCase()}.id", target = "${r.targetEntity.toLowerCase()}Id")`)
      .join('\n');

    let mapperCode = `package ${mapperPackage};\n\nimport org.mapstruct.Mapper;\nimport org.mapstruct.ReportingPolicy;\nimport ${entityPackage}.${e.name};\nimport ${dtoPackage}.${e.name}RequestDTO;\nimport ${dtoPackage}.${e.name}ResponseDTO;\n\n@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)\npublic interface ${e.name}Mapper {\n${mapperMappings}\n    ${e.name} toEntity(${e.name}RequestDTO dto);\n${mapperResMappings}\n    ${e.name}ResponseDTO toDto(${e.name} entity);\n}\n`;
    zip.file(mapperPath, mapperCode);

    // Repository
    let idField = e.fields.find(f => f.name === 'id');
    let idType = idField ? idField.type : 'Long';
    let repoExtends = `JpaRepository<${e.name}, ${idType}>`;
    if (config.features.dynamicFilters) {
      repoExtends += `, JpaSpecificationExecutor<${e.name}>`;
    }
    let repoMethods = '';
    if (e.name === 'User') {
      repoMethods = `\n    java.util.Optional<${e.name}> findByUsername(String username);\n`;
    }
    let repoCode = `package ${repoPackage};\n\nimport ${entityPackage}.${e.name};\nimport org.springframework.data.jpa.repository.JpaRepository;\n${config.features.dynamicFilters ? 'import org.springframework.data.jpa.repository.JpaSpecificationExecutor;\n' : ''}\npublic interface ${e.name}Repository extends ${repoExtends} {\n${repoMethods}}\n`;
    zip.file(repoPath, repoCode);

    // Service Interface and Impl
    let serviceInterfacePath = servicePath;
    let serviceImplPath = servicePath.replace('.java', 'Impl.java');
    if (config.architecture.type === 'hexagonal' || config.architecture.type === 'clean') {
      serviceImplPath = servicePath.replace('application/service', 'application/service/impl');
    } else if (config.architecture.packageOrganization === 'feature' || config.architecture.type === 'vertical-slice') {
      serviceImplPath = servicePath.replace('.java', 'Impl.java');
    } else {
      serviceImplPath = servicePath.replace('service/', 'service/impl/');
    }

    let serviceInterfaceCode = `package ${servicePackage};

import org.springframework.data.domain.Pageable;
import ${commonPackage}.dto.PageResponse;
import ${dtoPackage}.${e.name}RequestDTO;
import ${dtoPackage}.${e.name}ResponseDTO;

public interface ${e.name}Service {
    ${e.name}ResponseDTO create(${e.name}RequestDTO dto);
    PageResponse<${e.name}ResponseDTO> findAll(Pageable pageable);
}
`;
    zip.file(serviceInterfacePath, serviceInterfaceCode);

    let serviceImplPackage = servicePackage + (config.architecture.packageOrganization === 'feature' || config.architecture.type === 'vertical-slice' ? '' : '.impl');
    let serviceImplCode = `package ${serviceImplPackage};

import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import lombok.RequiredArgsConstructor;
import ${repoPackage}.${e.name}Repository;
import ${entityPackage}.${e.name};
import ${commonPackage}.dto.PageResponse;
import ${dtoPackage}.${e.name}RequestDTO;
import ${dtoPackage}.${e.name}ResponseDTO;
import ${mapperPackage}.${e.name}Mapper;
import ${servicePackage}.${e.name}Service;

@Service
@RequiredArgsConstructor
public class ${e.name}ServiceImpl implements ${e.name}Service {
    private final ${e.name}Repository repository;
    private final ${e.name}Mapper mapper;

    @Override
    public ${e.name}ResponseDTO create(${e.name}RequestDTO dto) {
        ${e.name} entity = mapper.toEntity(dto);
        return mapper.toDto(repository.save(entity));
    }

    @Override
    public PageResponse<${e.name}ResponseDTO> findAll(Pageable pageable) {
        Page<${e.name}> page = repository.findAll(pageable);
        return PageResponse.of(page.map(mapper::toDto));
    }
}
`;
    zip.file(serviceImplPath, serviceImplCode);

    if (config.features.security !== 'none') {
      imports.push('import org.springframework.security.access.prepost.PreAuthorize;');
    }

    let controllerCode = `package ${controllerPackage};\n\nimport org.springframework.web.bind.annotation.*;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.data.domain.PageRequest;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.data.domain.Sort;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\n${imports.filter(i => i.includes('PreAuthorize')).join('\n')}\nimport ${servicePackage}.${e.name}Service;\nimport ${commonPackage}.dto.ApiResponse;\nimport ${commonPackage}.dto.PageResponse;\nimport ${dtoPackage}.${e.name}RequestDTO;\nimport ${dtoPackage}.${e.name}ResponseDTO;\n\n@RestController\n@RequestMapping("/api/v1/${e.name.toLowerCase()}s")\n@RequiredArgsConstructor\npublic class ${e.name}Controller {\n    private final ${e.name}Service service;\n\n${config.features.security !== 'none' ? '    @PreAuthorize("hasAnyRole(\'ADMIN\', \'USER\')")\n' : ''}    @PostMapping\n    public ResponseEntity<ApiResponse<${e.name}ResponseDTO>> create(@Valid @RequestBody ${e.name}RequestDTO dto) {\n        return ResponseEntity.ok(ApiResponse.success(service.create(dto), "${e.name} created successfully"));\n    }\n\n${config.features.security !== 'none' ? '    @PreAuthorize("hasAnyRole(\'ADMIN\', \'USER\', \'VIEWER\')")\n' : ''}    @GetMapping\n    public ResponseEntity<ApiResponse<PageResponse<${e.name}ResponseDTO>>> findAll(\n            @RequestParam(defaultValue = "0") int page,\n            @RequestParam(defaultValue = "10") int size,\n            @RequestParam(defaultValue = "id,desc") String[] sort) {\n        Sort.Direction direction = sort[1].equalsIgnoreCase("desc") ? Sort.Direction.DESC : Sort.Direction.ASC;\n        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sort[0]));\n        return ResponseEntity.ok(ApiResponse.success(service.findAll(pageable)));\n    }\n}\n`;
    zip.file(controllerPath, controllerCode);

    // Unit & Integration Tests
    if (config.features.tests === 'unit' || config.features.tests === 'both') {
      let testServicePath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/service/${e.name}ServiceTest.java`;
      let testControllerPath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/controller/${e.name}ControllerTest.java`;
      
      if (config.architecture.packageOrganization === 'feature' || config.architecture.type === 'vertical-slice') {
         testServicePath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/${e.name.toLowerCase()}/${e.name}ServiceTest.java`;
         testControllerPath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/${e.name.toLowerCase()}/${e.name}ControllerTest.java`;
      }

      let testServiceCode = `package ${servicePackage};\n\nimport org.junit.jupiter.api.Test;\nimport org.junit.jupiter.api.extension.ExtendWith;\nimport org.mockito.InjectMocks;\nimport org.mockito.Mock;\nimport org.mockito.junit.jupiter.MockitoExtension;\nimport static org.junit.jupiter.api.Assertions.*;\nimport ${repoPackage}.${e.name}Repository;\nimport ${mapperPackage}.${e.name}Mapper;\n\n@ExtendWith(MockitoExtension.class)\npublic class ${e.name}ServiceTest {\n\n    @Mock\n    private ${e.name}Repository repository;\n\n    @Mock\n    private ${e.name}Mapper mapper;\n\n    @InjectMocks\n    private ${e.name}Service service;\n\n    @Test\n    void testExample() {\n        assertNotNull(service);\n    }\n}\n`;
      zip.file(testServicePath, testServiceCode);

      let testControllerCode = `package ${controllerPackage};\n\nimport org.junit.jupiter.api.Test;\nimport org.springframework.beans.factory.annotation.Autowired;\nimport org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;\nimport org.springframework.boot.test.mock.mockito.MockBean;\nimport org.springframework.test.web.servlet.MockMvc;\nimport ${servicePackage}.${e.name}Service;\n\n@WebMvcTest(${e.name}Controller.class)\npublic class ${e.name}ControllerTest {\n\n    @Autowired\n    private MockMvc mockMvc;\n\n    @MockBean\n    private ${e.name}Service service;\n\n    @Test\n    void testExample() throws Exception {\n        assertNotNull(mockMvc);\n    }\n}\n`;
      zip.file(testControllerPath, testControllerCode);
    }

    if (config.features.tests === 'integration' || config.features.tests === 'both') {
      let testServiceITPath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/service/${e.name}ServiceIT.java`;
      let testControllerITPath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/controller/${e.name}ControllerIT.java`;
      
      if (config.architecture.packageOrganization === 'feature' || config.architecture.type === 'vertical-slice') {
         testServiceITPath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/${e.name.toLowerCase()}/${e.name}ServiceIT.java`;
         testControllerITPath = `src/test/java/${config.project.groupId.replace(/\./g, '/')}/${config.project.artifactId}/${e.name.toLowerCase()}/${e.name}ControllerIT.java`;
      }

      let testServiceITCode = `package ${servicePackage};\n\nimport ${basePackage}.AbstractIntegrationTest;\nimport org.junit.jupiter.api.Test;\nimport org.springframework.beans.factory.annotation.Autowired;\nimport org.springframework.boot.test.context.SpringBootTest;\nimport static org.junit.jupiter.api.Assertions.*;\n\n@SpringBootTest\npublic class ${e.name}ServiceIT extends AbstractIntegrationTest {\n\n    @Autowired\n    private ${e.name}Service service;\n\n    @Test\n    void testExample() {\n        assertNotNull(service);\n    }\n}\n`;
      zip.file(testServiceITPath, testServiceITCode);

      let testControllerITCode = `package ${controllerPackage};\n\nimport ${basePackage}.AbstractIntegrationTest;\nimport org.junit.jupiter.api.Test;\nimport org.springframework.beans.factory.annotation.Autowired;\nimport org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;\nimport org.springframework.boot.test.context.SpringBootTest;\nimport org.springframework.test.web.servlet.MockMvc;\nimport static org.junit.jupiter.api.Assertions.*;\n\n@SpringBootTest\n@AutoConfigureMockMvc\npublic class ${e.name}ControllerIT extends AbstractIntegrationTest {\n\n    @Autowired\n    private MockMvc mockMvc;\n\n    @Test\n    void testExample() {\n        assertNotNull(mockMvc);\n    }\n}\n`;
      zip.file(testControllerITPath, testControllerITCode);
    }
  });

  // Add CI/CD, Docker, and formatting files
  zip.file('Dockerfile', `FROM maven:3.9-eclipse-temurin-17 AS build\nWORKDIR /app\nCOPY pom.xml .\nCOPY src ./src\nRUN mvn clean package -DskipTests\n\nFROM eclipse-temurin:17-jre-alpine\nWORKDIR /app\nCOPY --from=build /app/target/*.jar app.jar\nEXPOSE 8080\nENTRYPOINT ["java", "-jar", "app.jar"]\n`);
  
  zip.file('.dockerignore', `target/\n!.mvn/wrapper/maven-wrapper.jar\n!target/*.jar\n*.class\n*.log\n.idea/\n.vscode/\n*.iml\nnode_modules/\ndist/\nbuild/\n`);
  
  zip.file('.github/workflows/ci.yml', `name: Java CI with Maven\n\non:\n  push:\n    branches: [ "main" ]\n  pull_request:\n    branches: [ "main" ]\n\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n    - uses: actions/checkout@v3\n    - name: Set up JDK 17\n      uses: actions/setup-java@v3\n      with:\n        java-version: '17'\n        distribution: 'temurin'\n        cache: maven\n    - name: Build with Maven\n      run: mvn -B package --file pom.xml\n`);
  
  zip.file('README.md', `# ${config.project.name}\n\nThis is a Spring Boot application generated with the Spring Boot Wizard.\n\n## Prerequisites\n- Java 17 or higher\n- Maven 3.8+\n- Docker (optional)\n- Node.js (optional, for frontend linting/formatting)\n\n## Setup and Run\n1. Build the project:\n   \`\`\`bash\n   mvn clean install\n   \`\`\`\n2. Run the application:\n   \`\`\`bash\n   mvn spring-boot:run\n   \`\`\`\n\n## Docker\nTo build and run using Docker:\n\`\`\`bash\ndocker build -t ${config.project.artifactId} .\ndocker run -p 8080:8080 ${config.project.artifactId}\n\`\`\`\n\n## Code Quality\nThis project includes ESLint and Prettier configurations for any frontend or Node.js scripts.\n\`\`\`bash\nnpm install\nnpm run lint\nnpm run format\n\`\`\`\n`);
  
  zip.file('package.json', `{\n  "name": "${config.project.artifactId}-frontend-tools",\n  "version": "1.0.0",\n  "description": "Linting and formatting tools for the project",\n  "scripts": {\n    "lint": "eslint . --ext .js,.jsx,.ts,.tsx",\n    "format": "prettier --write \\"**/*.{js,jsx,ts,tsx,json,css,md}\\""\n  },\n  "devDependencies": {\n    "eslint": "^8.56.0",\n    "prettier": "^3.2.4"\n  }\n}\n`);
  
  zip.file('.eslintrc.cjs', `module.exports = {\n  root: true,\n  env: { browser: true, es2020: true, node: true },\n  extends: [\n    'eslint:recommended'\n  ],\n  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },\n  rules: {\n  },\n}\n`);
  
  zip.file('.prettierrc.json', `{\n  "semi": true,\n  "trailingComma": "es5",\n  "singleQuote": true,\n  "printWidth": 100,\n  "tabWidth": 2\n}\n`);

  return await zip.generateAsync({ type: 'blob' });
}
