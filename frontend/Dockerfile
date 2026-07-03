FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps
COPY . .
EXPOSE 3000
ENV CHOKIDAR_USEPOLLING=true
ENV WDS_SOCKET_PORT=0
CMD ["npm", "start"]
