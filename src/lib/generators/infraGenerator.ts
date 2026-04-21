import JSZip from 'jszip';
import { ProjectConfig } from '../../types';

export function generateDockerComposeString(config: ProjectConfig): string {
  const dbImage = config.features.springAi ? 'pgvector/pgvector:16' : 'postgres:15';
  
  return `version: '3.8'

services:
  db:
    image: ${dbImage}
    environment:
      POSTGRES_USER: root
      POSTGRES_PASSWORD: password
      POSTGRES_DB: ${config.project.name.toLowerCase().replace(/\s+/g, '_')}
    ports:
      - "5432:5432"
    volumes:
      - db-data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  db-data:
`;
}

export function generateInfrastructure(zip: JSZip, config: ProjectConfig) {
  if (!config.features.dockerCompose) return;

  const dockerCompose = generateDockerComposeString(config);
  zip.file('docker-compose.yml', dockerCompose);

  // Create scripts
  zip.file('scripts/setup_env.sh', `#!/bin/bash
# Setup Environment Script
echo "Setting up development environment..."

# Generate .env file if it doesn't exist
if [ ! -f .env ]; then
  echo "Creating .env from template..."
  cat << EOF > .env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/${config.project.name.toLowerCase()}
SPRING_DATASOURCE_USERNAME=root
SPRING_DATASOURCE_PASSWORD=password
EOF
  if [ "${config.features.springAi}" = "true" ]; then
    echo "OPENAI_API_KEY=your_api_key_here" >> .env
  fi
fi

# Start Docker dependencies
echo "Starting Docker containers..."
docker-compose up -d db

echo "Environment is ready! You can now run the application."
`);

  zip.file('scripts/run_tests.sh', `#!/bin/bash
# Run tests
echo "Running unit and integration tests..."
./mvnw clean test
`);

  zip.file('scripts/build_docker.sh', `#!/bin/bash
# Build Docker image
echo "Building Docker image..."
docker build -t ${config.project.artifactId}:latest .
`);
}
