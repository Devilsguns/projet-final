# ============================================================
# Dockerfile — Backend
# Image de base alpine = très légère (~50 Mo au lieu de ~1 Go)
# ============================================================
FROM node:20-alpine

# Répertoire de travail dans le conteneur
WORKDIR /app

# On copie le code (pas de npm install nécessaire : zéro dépendance)
COPY package.json server.js ./

# Bonne pratique sécurité : ne pas tourner en root
USER node

# Port d'écoute (documentation, le vrai port vient de la ConfigMap)
EXPOSE 3000

CMD ["node", "server.js"]
