FROM eclipse-temurin:21-jdk

RUN apt-get update && apt-get install -y nodejs npm

WORKDIR /app
COPY . .

# Install frontend deps
WORKDIR /app/frontend
RUN npm install

# Build backend
WORKDIR /app/backend
RUN chmod +x gradlew
RUN ./gradlew shadowJar

# Back to root
WORKDIR /app

EXPOSE 3000
EXPOSE 9000

# Run both processes
CMD bash -c "cd backend && java -jar build/libs/*-all.jar & cd frontend && npm start"