FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html 404.html style.css app.js infra.js theme.js analytics.js portrait.webp resume.pdf \
     favicon.svg apple-touch-icon.png og-image.png robots.txt sitemap.xml \
     /usr/share/nginx/html/
EXPOSE 80
