

FROM nginx:1.27-alpine


RUN rm /etc/nginx/conf.d/default.conf


COPY default.conf.template /etc/nginx/templates/default.conf.template


COPY index.html /usr/share/nginx/html/index.html

EXPOSE 8080