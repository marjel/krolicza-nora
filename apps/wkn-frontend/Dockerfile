FROM node:22-alpine AS builder
WORKDIR /repo
COPY . .
RUN npm ci
RUN npm run build --workspace @krolicza-nora/wkn-frontend

FROM nginx:alpine AS runner
COPY apps/wkn-frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /repo/apps/wkn-frontend/dist/wkn-frontend/browser /usr/share/nginx/html
EXPOSE 80
