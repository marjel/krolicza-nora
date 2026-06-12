FROM node:22-alpine AS builder
WORKDIR /repo
COPY . .
RUN npm ci
RUN npm run build --workspace @krolicza-nora/kn-frontend

FROM nginx:alpine AS runner
COPY apps/kn-frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /repo/apps/kn-frontend/dist/kn-frontend/browser /usr/share/nginx/html
EXPOSE 80
