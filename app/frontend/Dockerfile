# ============================================================
# Dockerfile — Frontend
# nginx:alpine = image très légère (~20 Mo)
# ============================================================
FROM nginx:1.27-alpine

# Supprime la config par défaut
RUN rm /etc/nginx/conf.d/default.conf

# Les fichiers *.template placés ici sont traités par envsubst
# au démarrage : ${BACKEND_HOST} et ${BACKEND_PORT} seront
# remplacés par les valeurs venant de la ConfigMap.
COPY default.conf.template /etc/nginx/templates/default.conf.template

# La page web
COPY index.html /usr/share/nginx/html/index.html

EXPOSE 8080