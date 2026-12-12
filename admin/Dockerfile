FROM node:20-alpine

RUN apk add --no-cache docker-cli

WORKDIR /app
COPY package.json .
RUN npm install --production --quiet

COPY server.js .
COPY public/ ./public/

RUN mkdir -p /data

EXPOSE 3000
CMD ["node", "server.js"]
