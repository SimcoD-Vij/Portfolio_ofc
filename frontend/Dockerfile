FROM nginx:alpine
# Version 2 - Force Rebuild
LABEL version="2.0"
COPY . /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
