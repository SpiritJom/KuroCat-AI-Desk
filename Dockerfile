FROM node:22-alpine

WORKDIR /app

COPY package.json server.js ./
COPY lib ./lib
COPY providers ./providers
COPY kurocat ./kurocat

ENV HOST=0.0.0.0 \
    PORT=4455

EXPOSE 4455

CMD ["node", "server.js"]
