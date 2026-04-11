import JSZip from 'jszip';
import { ProjectConfig } from '../types';

export function generateJson(config: ProjectConfig): string {
  const output = {
    project: {
      name: config.project.name,
      groupId: config.project.groupId,
      artifactId: config.project.artifactId,
      architecture: config.architecture.type,
      packageOrganization: config.architecture.packageOrganization,
      language: config.project.language,
      dependencies: config.project.dependencies,
      features: config.features,
    },
    entities: config.entities.map(e => ({
      name: e.name,
      auditFields: e.auditFields,
      softDelete: e.softDelete,
      fields: e.fields.map(f => ({
        name: f.name,
        type: f.type,
        nullable: f.nullable,
        unique: f.unique,
        length: f.length,
      })),
      relations: e.relations.map(r => ({
        type: r.type,
        target: r.targetEntity,
      })),
    })),
    layers: {
      controller: config.entities.map(e => `${e.name}Controller`),
      service: config.entities.map(e => `${e.name}Service`),
      repository: config.entities.map(e => `${e.name}Repository`),
      dto: config.entities.flatMap(e => [`${e.name}RequestDTO`, `${e.name}ResponseDTO`]),
      mapper: config.entities.map(e => `${e.name}Mapper`),
    }
  };
  return JSON.stringify(output, null, 2);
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
    }
  }
  
  tree += `├── src/main/resources\n`;
  tree += `│   └── application.yml\n`;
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

  // Add pom.xml
  zip.file('pom.xml', `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>${config.project.springBootVersion}</version>
    <relativePath/>
  </parent>
  <groupId>${config.project.groupId}</groupId>
  <artifactId>${config.project.artifactId}</artifactId>
  <version>0.0.1-SNAPSHOT</version>
  <name>${config.project.name}</name>
  <properties>
    <java.version>17</java.version>
  </properties>
  <dependencies>
${dependenciesXml}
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
  zip.file('src/main/resources/application.yml', `spring:\n  application:\n    name: ${config.project.name}\n  datasource:\n    url: ${dbUrl}\n    driverClassName: ${dbDriver}\n    username: sa\n    password: password\n  jpa:\n    database-platform: ${dbDialect}\n    hibernate:\n      ddl-auto: update\n`);
  
  // Add Application.java
  zip.file(`${basePackagePath}/Application.java`, `package ${basePackage};\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class Application {\n    public static void main(String[] args) {\n        SpringApplication.run(Application.class, args);\n    }\n}\n`);

  // Swagger Config
  if (config.project.dependencies.includes('Swagger/OpenAPI')) {
    zip.file(`${basePackagePath}/config/OpenApiConfig.java`, `package ${basePackage}.config;\n\nimport io.swagger.v3.oas.models.OpenAPI;\nimport io.swagger.v3.oas.models.info.Info;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\n\n@Configuration\npublic class OpenApiConfig {\n    @Bean\n    public OpenAPI customOpenAPI() {\n        return new OpenAPI()\n                .info(new Info()\n                .title("${config.project.name} API")\n                .version("1.0")\n                .description("API documentation for ${config.project.name}"));\n    }\n}\n`);
  }

  // Global Exception Handler
  if (config.features.globalExceptionHandler) {
    zip.file(`${basePackagePath}/config/GlobalExceptionHandler.java`, `package ${basePackage}.config;\n\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.MethodArgumentNotValidException;\nimport org.springframework.web.bind.annotation.ControllerAdvice;\nimport org.springframework.web.bind.annotation.ExceptionHandler;\nimport java.util.HashMap;\nimport java.util.Map;\n\n@ControllerAdvice\npublic class GlobalExceptionHandler {\n\n    @ExceptionHandler(MethodArgumentNotValidException.class)\n    public ResponseEntity<Map<String, String>> handleValidationExceptions(MethodArgumentNotValidException ex) {\n        Map<String, String> errors = new HashMap<>();\n        ex.getBindingResult().getFieldErrors().forEach(error -> \n            errors.put(error.getField(), error.getDefaultMessage()));\n        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errors);\n    }\n\n    @ExceptionHandler(Exception.class)\n    public ResponseEntity<String> handleAllExceptions(Exception ex) {\n        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ex.getMessage());\n    }\n}\n`);
  }

  // AOP Logging
  if (config.features.logging) {
    zip.file(`${basePackagePath}/config/LoggingAspect.java`, `package ${basePackage}.config;\n\nimport org.aspectj.lang.ProceedingJoinPoint;\nimport org.aspectj.lang.annotation.Around;\nimport org.aspectj.lang.annotation.Aspect;\nimport org.springframework.stereotype.Component;\nimport lombok.extern.slf4j.Slf4j;\n\n@Aspect\n@Component\n@Slf4j\npublic class LoggingAspect {\n\n    @Around("within(@org.springframework.web.bind.annotation.RestController *)")\n    public Object logAround(ProceedingJoinPoint joinPoint) throws Throwable {\n        log.info("Enter: {}.{}() with argument[s] = {}", joinPoint.getSignature().getDeclaringTypeName(),\n                joinPoint.getSignature().getName(), joinPoint.getArgs());\n        try {\n            Object result = joinPoint.proceed();\n            log.info("Exit: {}.{}() with result = {}", joinPoint.getSignature().getDeclaringTypeName(),\n                    joinPoint.getSignature().getName(), result);\n            return result;\n        } catch (IllegalArgumentException e) {\n            log.error("Illegal argument: {} in {}.{}()", joinPoint.getArgs(),\n                    joinPoint.getSignature().getDeclaringTypeName(), joinPoint.getSignature().getName());\n            throw e;\n        }\n    }\n}\n`);
  }

  // JpaAuditing
  const hasAudit = config.entities.some(e => e.auditFields);
  if (hasAudit) {
    zip.file(`${basePackagePath}/config/AuditConfig.java`, `package ${basePackage}.config;\n\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.data.jpa.repository.config.EnableJpaAuditing;\n\n@Configuration\n@EnableJpaAuditing\npublic class AuditConfig {\n}\n`);
  }

  // Security
  if (config.features.security !== 'none') {
    if (config.features.security === 'jwt') {
      // JwtService
      zip.file(`${basePackagePath}/security/JwtService.java`, `package ${basePackage}.security;\n\nimport io.jsonwebtoken.Claims;\nimport io.jsonwebtoken.Jwts;\nimport io.jsonwebtoken.SignatureAlgorithm;\nimport io.jsonwebtoken.security.Keys;\nimport org.springframework.security.core.userdetails.UserDetails;\nimport org.springframework.stereotype.Service;\nimport java.security.Key;\nimport java.util.Date;\nimport java.util.HashMap;\nimport java.util.Map;\nimport java.util.function.Function;\n\n@Service\npublic class JwtService {\n    private static final Key SECRET_KEY = Keys.secretKeyFor(SignatureAlgorithm.HS256);\n\n    public String extractUsername(String token) {\n        return extractClaim(token, Claims::getSubject);\n    }\n\n    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {\n        final Claims claims = extractAllClaims(token);\n        return claimsResolver.apply(claims);\n    }\n\n    public String generateToken(UserDetails userDetails) {\n        return generateToken(new HashMap<>(), userDetails);\n    }\n\n    public String generateToken(Map<String, Object> extraClaims, UserDetails userDetails) {\n        return Jwts.builder()\n                .setClaims(extraClaims)\n                .setSubject(userDetails.getUsername())\n                .setIssuedAt(new Date(System.currentTimeMillis()))\n                .setExpiration(new Date(System.currentTimeMillis() + 1000 * 60 * 24))\n                .signWith(SECRET_KEY)\n                .compact();\n    }\n\n    public boolean isTokenValid(String token, UserDetails userDetails) {\n        final String username = extractUsername(token);\n        return (username.equals(userDetails.getUsername())) && !isTokenExpired(token);\n    }\n\n    private boolean isTokenExpired(String token) {\n        return extractExpiration(token).before(new Date());\n    }\n\n    private Date extractExpiration(String token) {\n        return extractClaim(token, Claims::getExpiration);\n    }\n\n    private Claims extractAllClaims(String token) {\n        return Jwts.parserBuilder().setSigningKey(SECRET_KEY).build().parseClaimsJws(token).getBody();\n    }\n}\n`);
      
      // JwtAuthenticationFilter
      zip.file(`${basePackagePath}/security/JwtAuthenticationFilter.java`, `package ${basePackage}.security;\n\nimport jakarta.servlet.FilterChain;\nimport jakarta.servlet.ServletException;\nimport jakarta.servlet.http.HttpServletRequest;\nimport jakarta.servlet.http.HttpServletResponse;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.lang.NonNull;\nimport org.springframework.security.authentication.UsernamePasswordAuthenticationToken;\nimport org.springframework.security.core.context.SecurityContextHolder;\nimport org.springframework.security.core.userdetails.UserDetails;\nimport org.springframework.security.core.userdetails.UserDetailsService;\nimport org.springframework.security.web.authentication.WebAuthenticationDetailsSource;\nimport org.springframework.stereotype.Component;\nimport org.springframework.web.filter.OncePerRequestFilter;\nimport java.io.IOException;\n\n@Component\n@RequiredArgsConstructor\npublic class JwtAuthenticationFilter extends OncePerRequestFilter {\n\n    private final JwtService jwtService;\n    private final UserDetailsService userDetailsService;\n\n    @Override\n    protected void doFilterInternal(\n            @NonNull HttpServletRequest request,\n            @NonNull HttpServletResponse response,\n            @NonNull FilterChain filterChain\n    ) throws ServletException, IOException {\n        final String authHeader = request.getHeader("Authorization");\n        final String jwt;\n        final String userEmail;\n        if (authHeader == null || !authHeader.startsWith("Bearer ")) {\n            filterChain.doFilter(request, response);\n            return;\n        }\n        jwt = authHeader.substring(7);\n        userEmail = jwtService.extractUsername(jwt);\n        if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {\n            UserDetails userDetails = this.userDetailsService.loadUserByUsername(userEmail);\n            if (jwtService.isTokenValid(jwt, userDetails)) {\n                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(\n                        userDetails, null, userDetails.getAuthorities()\n                );\n                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));\n                SecurityContextHolder.getContext().setAuthentication(authToken);\n            }\n        }\n        filterChain.doFilter(request, response);\n    }\n}\n`);

      // SecurityConfig
      let secCode = `package ${basePackage}.config;\n\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.config.annotation.web.builders.HttpSecurity;\nimport org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;\nimport org.springframework.security.web.SecurityFilterChain;\nimport lombok.RequiredArgsConstructor;\nimport ${basePackage}.security.JwtAuthenticationFilter;\nimport org.springframework.security.config.http.SessionCreationPolicy;\nimport org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;\nimport org.springframework.security.authentication.AuthenticationProvider;\n\n@Configuration\n@EnableWebSecurity\n@RequiredArgsConstructor\npublic class SecurityConfig {\n\n    private final JwtAuthenticationFilter jwtAuthFilter;\n    private final AuthenticationProvider authenticationProvider;\n\n    @Bean\n    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {\n        http.csrf(csrf -> csrf.disable())\n            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n            .authorizeHttpRequests(auth -> auth\n                .requestMatchers("/api/v1/auth/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()\n                .anyRequest().authenticated()\n            )\n            .authenticationProvider(authenticationProvider)\n            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);\n        return http.build();\n    }\n}\n`;
      zip.file(`${basePackagePath}/config/SecurityConfig.java`, secCode);

      // ApplicationConfig for Auth Beans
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

      zip.file(`${basePackagePath}/config/ApplicationConfig.java`, `package ${basePackage}.config;\n\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.authentication.AuthenticationManager;\nimport org.springframework.security.authentication.AuthenticationProvider;\nimport org.springframework.security.authentication.dao.DaoAuthenticationProvider;\nimport org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;\nimport org.springframework.security.core.userdetails.UserDetailsService;\nimport org.springframework.security.core.userdetails.UsernameNotFoundException;\nimport org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport lombok.RequiredArgsConstructor;\nimport ${userRepoPackage}.UserRepository;\n\n@Configuration\n@RequiredArgsConstructor\npublic class ApplicationConfig {\n\n    private final UserRepository userRepository;\n\n    @Bean\n    public UserDetailsService userDetailsService() {\n        return username -> userRepository.findByUsername(username)\n                .map(user -> org.springframework.security.core.userdetails.User.builder()\n                        .username(user.getUsername())\n                        .password(user.getPassword())\n                        .roles(String.valueOf(user.getRole()))\n                        .build())\n                .orElseThrow(() -> new UsernameNotFoundException("User not found"));\n    }\n\n    @Bean\n    public AuthenticationProvider authenticationProvider() {\n        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();\n        authProvider.setUserDetailsService(userDetailsService());\n        authProvider.setPasswordEncoder(passwordEncoder());\n        return authProvider;\n    }\n\n    @Bean\n    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {\n        return config.getAuthenticationManager();\n    }\n\n    @Bean\n    public PasswordEncoder passwordEncoder() {\n        return new BCryptPasswordEncoder();\n    }\n}\n`);

      // Auth Controller and DTOs
      zip.file(`${basePackagePath}/security/AuthRequest.java`, `package ${basePackage}.security;\n\nimport lombok.Data;\n\n@Data\npublic class AuthRequest {\n    private String username;\n    private String password;\n}\n`);
      zip.file(`${basePackagePath}/security/RegisterRequest.java`, `package ${basePackage}.security;\n\nimport lombok.Data;\n\n@Data\npublic class RegisterRequest {\n    private String username;\n    private String email;\n    private String password;\n}\n`);
      zip.file(`${basePackagePath}/security/AuthResponse.java`, `package ${basePackage}.security;\n\nimport lombok.AllArgsConstructor;\nimport lombok.Data;\n\n@Data\n@AllArgsConstructor\npublic class AuthResponse {\n    private String token;\n}\n`);

      let userEntity = config.entities.find(e => e.name === 'User');
      let roleField = userEntity?.fields.find(f => f.name === 'role' && f.type === 'Enum');
      let setRoleCode = roleField ? `user.setRole(${userEntityPackage}.Role.USER);` : `user.setRole("USER");`;

      zip.file(`${basePackagePath}/security/AuthController.java`, `package ${basePackage}.security;\n\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.*;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.security.authentication.AuthenticationManager;\nimport org.springframework.security.authentication.UsernamePasswordAuthenticationToken;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport ${userEntityPackage}.User;\nimport ${userRepoPackage}.UserRepository;\n\n@RestController\n@RequestMapping("/api/v1/auth")\n@RequiredArgsConstructor\npublic class AuthController {\n\n    private final AuthenticationManager authenticationManager;\n    private final JwtService jwtService;\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n\n    @PostMapping("/login")\n    public ResponseEntity<AuthResponse> login(@RequestBody AuthRequest request) {\n        authenticationManager.authenticate(\n                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())\n        );\n        var user = userRepository.findByUsername(request.getUsername()).orElseThrow();\n        var userDetails = org.springframework.security.core.userdetails.User.builder()\n                .username(user.getUsername())\n                .password(user.getPassword())\n                .roles(String.valueOf(user.getRole()))\n                .build();\n        var jwtToken = jwtService.generateToken(userDetails);\n        return ResponseEntity.ok(new AuthResponse(jwtToken));\n    }\n\n    @PostMapping("/register")\n    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) {\n        var user = new User();\n        user.setUsername(request.getUsername());\n        user.setEmail(request.getEmail());\n        user.setPassword(passwordEncoder.encode(request.getPassword()));\n        ${setRoleCode}\n        userRepository.save(user);\n        \n        var userDetails = org.springframework.security.core.userdetails.User.builder()\n                .username(user.getUsername())\n                .password(user.getPassword())\n                .roles(String.valueOf(user.getRole()))\n                .build();\n        var jwtToken = jwtService.generateToken(userDetails);\n        return ResponseEntity.ok(new AuthResponse(jwtToken));\n    }\n}\n`);
    } else {
      let secCode = `package ${basePackage}.config;\n\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.config.annotation.web.builders.HttpSecurity;\nimport org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;\nimport org.springframework.security.web.SecurityFilterChain;\n\n@Configuration\n@EnableWebSecurity\npublic class SecurityConfig {\n\n    @Bean\n    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {\n`;
      if (config.features.security === 'oauth2') {
        secCode += `        http.authorizeHttpRequests(auth -> auth.anyRequest().authenticated())\n            .oauth2ResourceServer(oauth2 -> oauth2.jwt());\n`;
      } else {
        secCode += `        http.authorizeHttpRequests(auth -> auth.anyRequest().authenticated())\n            .formLogin(form -> form.permitAll());\n`;
      }
      secCode += `        return http.build();\n    }\n}\n`;
      zip.file(`${basePackagePath}/config/SecurityConfig.java`, secCode);
    }
  }

  // Dynamic Filters
  if (config.features.dynamicFilters) {
    zip.file(`${basePackagePath}/repository/specification/BaseSpecification.java`, `package ${basePackage}.repository.specification;\n\nimport org.springframework.data.jpa.domain.Specification;\n\npublic class BaseSpecification<T> {\n    public static <T> Specification<T> hasField(String field, Object value) {\n        return (root, query, cb) -> cb.equal(root.get(field), value);\n    }\n}\n`);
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
    if (e.auditFields) {
      annotations.push('@EntityListeners(AuditingEntityListener.class)');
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

    if (e.auditFields) {
      fieldsCode += `\n\n    @CreatedDate\n    @Column(updatable = false)\n    private LocalDateTime createdAt;\n\n    @LastModifiedDate\n    private LocalDateTime updatedAt;`;
    }
    if (e.softDelete) {
      fieldsCode += `\n\n    private boolean deleted = false;`;
    }
    if (relationsCode) {
      fieldsCode += `\n\n${relationsCode}`;
    }

    let entityJavadoc = e.description ? `/**\n * ${e.description}\n */\n` : '';
    let entityCode = `package ${entityPackage};\n\n${imports.join('\n')}\n\n${entityJavadoc}${annotations.join('\n')}\npublic class ${e.name} {\n${fieldsCode}\n}\n`;
    zip.file(entityPath, entityCode);

    e.fields.filter(f => f.type === 'Enum').forEach(f => {
      let enumName = f.name.charAt(0).toUpperCase() + f.name.slice(1);
      let enumValues = f.customEnumValues ? f.customEnumValues.split(',').map(v => v.trim()).join(', ') : 'VALUE1, VALUE2';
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

    let mapperCode = `package ${mapperPackage};\n\nimport org.mapstruct.Mapper;\nimport ${entityPackage}.${e.name};\nimport ${dtoPackage}.${e.name}RequestDTO;\nimport ${dtoPackage}.${e.name}ResponseDTO;\n\n@Mapper(componentModel = "spring")\npublic interface ${e.name}Mapper {\n${mapperMappings}\n    ${e.name} toEntity(${e.name}RequestDTO dto);\n${mapperResMappings}\n    ${e.name}ResponseDTO toDto(${e.name} entity);\n}\n`;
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

    // Service
    let serviceCode = `package ${servicePackage};\n\nimport org.springframework.stereotype.Service;\nimport lombok.RequiredArgsConstructor;\nimport ${repoPackage}.${e.name}Repository;\nimport ${entityPackage}.${e.name};\nimport ${dtoPackage}.${e.name}RequestDTO;\nimport ${dtoPackage}.${e.name}ResponseDTO;\nimport ${mapperPackage}.${e.name}Mapper;\nimport java.util.List;\nimport java.util.stream.Collectors;\n\n@Service\n@RequiredArgsConstructor\npublic class ${e.name}Service {\n    private final ${e.name}Repository repository;\n    private final ${e.name}Mapper mapper;\n\n    public ${e.name}ResponseDTO create(${e.name}RequestDTO dto) {\n        ${e.name} entity = mapper.toEntity(dto);\n        return mapper.toDto(repository.save(entity));\n    }\n\n    public List<${e.name}ResponseDTO> findAll() {\n        return repository.findAll().stream().map(mapper::toDto).collect(Collectors.toList());\n    }\n}\n`;
    zip.file(servicePath, serviceCode);

    // Controller
    let controllerCode = `package ${controllerPackage};\n\nimport org.springframework.web.bind.annotation.*;\nimport org.springframework.http.ResponseEntity;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\nimport ${servicePackage}.${e.name}Service;\nimport ${dtoPackage}.${e.name}RequestDTO;\nimport ${dtoPackage}.${e.name}ResponseDTO;\nimport java.util.List;\n\n@RestController\n@RequestMapping("/api/v1/${e.name.toLowerCase()}s")\n@RequiredArgsConstructor\npublic class ${e.name}Controller {\n    private final ${e.name}Service service;\n\n    @PostMapping\n    public ResponseEntity<${e.name}ResponseDTO> create(@Valid @RequestBody ${e.name}RequestDTO dto) {\n        return ResponseEntity.ok(service.create(dto));\n    }\n\n    @GetMapping\n    public ResponseEntity<List<${e.name}ResponseDTO>> findAll() {\n        return ResponseEntity.ok(service.findAll());\n    }\n}\n`;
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
