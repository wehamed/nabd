FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
RUN npx prisma generate
COPY dist/ ./dist/
COPY prisma/ ./prisma/
EXPOSE 3000
CMD ["node", "dist/app.js"]
