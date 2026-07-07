# Projet Final — Déploiement Kubernetes d'une application Web (Frontend + Backend)

Application web à deux tiers, containerisée avec Docker et déployée sur Kubernetes :

- **Backend** : API Node.js (sans dépendances) exposant `/api/hello`, `/api/items` et `/api/health`
- **Frontend** : page HTML servie par nginx, qui consomme l'API du backend via le DNS interne du cluster

---

## 1. Architecture

```
                Navigateur
                    │  http://<IP_NOEUD>:30080
                    ▼
     ┌────────────────────────────────┐
     │  Service frontend (NodePort)   │  port 30080 → 8080
     └────────────────────────────────┘
                    │
                    ▼
     ┌────────────────────────────────┐
     │  Deployment frontend (2 pods)  │  nginx : page HTML
     │  proxy /api/ →                 │  + reverse proxy
     └────────────────────────────────┘
                    │  http://backend-service:3000  (DNS interne)
                    ▼
     ┌────────────────────────────────┐
     │  Service backend (ClusterIP)   │  port 3000
     └────────────────────────────────┘
                    │
                    ▼
     ┌────────────────────────────────┐
     │  Deployment backend (2 pods)   │  API Node.js
     └────────────────────────────────┘
```

Points clés :

- Le frontend **ne connaît jamais l'IP d'un pod** : il appelle `http://backend-service:3000`, résolu par le DNS interne de Kubernetes.
- Le navigateur appelle `/api/...` sur le frontend ; nginx (dans le pod frontend) fait le reverse proxy vers le Service backend. Le backend n'est donc **jamais exposé à l'extérieur** (ClusterIP uniquement).
- Toute la configuration (port du backend, hôte du backend pour nginx) est injectée via **ConfigMap**, rien n'est codé en dur dans les images.
- Tous les objets sont déployés dans le namespace dédié **`projet-final`**.

## 2. Structure du dépôt

```
projet-final/
├── app/
│   ├── backend/            # server.js + package.json + Dockerfile
│   └── frontend/           # index.html + default.conf.template + Dockerfile
├── k8s/                    # manifests YAML numérotés dans l'ordre d'application
│   ├── 00-namespace.yaml
│   ├── 01-backend-configmap.yaml
│   ├── 01-backend-deployment.yaml
│   ├── 02-backend-service.yaml
│   ├── 03-frontend-configmap.yaml
│   ├── 03-frontend-deployment.yaml
│   └── 04-frontend-service.yaml
└── README.md
```

## 3. Build et push des images

> Remplacer `devilsguns` par votre username Docker Hub (ici **et** dans les deux fichiers `*-deployment.yaml`).

```bash
# Connexion à Docker Hub
docker login

# Backend
docker build -t devilsguns/projet-final-backend:1.0 ./app/backend
docker push devilsguns/projet-final-backend:1.0

# Frontend
docker build -t devilsguns/projet-final-frontend:1.0 ./app/frontend
docker push devilsguns/projet-final-frontend:1.0
```

**Variante Minikube (sans registre)** : builder directement dans le démon Docker de Minikube.

```bash
eval $(minikube docker-env)
docker build -t devilsguns/projet-final-backend:1.0 ./app/backend
docker build -t devilsguns/projet-final-frontend:1.0 ./app/frontend
# imagePullPolicy: IfNotPresent → pas besoin de push
```

## 4. Déploiement

```bash
kubectl apply -f k8s/
```

Les fichiers sont appliqués dans l'ordre alphabétique : namespace d'abord, puis ConfigMaps, Deployments et Services.

Vérifier que tout est prêt :

```bash
kubectl get pods -n projet-final
# NAME                        READY   STATUS    RESTARTS
# backend-xxxxxxxxxx-xxxxx    1/1     Running   0
# backend-xxxxxxxxxx-xxxxx    1/1     Running   0
# frontend-xxxxxxxxxx-xxxxx   1/1     Running   0
# frontend-xxxxxxxxxx-xxxxx   1/1     Running   0

kubectl get svc -n projet-final
```

## 5. Accès depuis un navigateur

1. Récupérer l'IP d'un nœud :

```bash
kubectl get nodes -o wide        # colonne INTERNAL-IP
# ou avec Minikube :
minikube ip
```

2. Ouvrir dans le navigateur :

```
http://<IP_NOEUD>:30080
```

La page s'affiche, appelle `/api/hello` et `/api/items`, et montre le **nom du pod backend** qui a répondu : en rafraîchissant plusieurs fois, on voit le load-balancing alterner entre les 2 réplicas.

> Cas particulier : Minikube avec le driver Docker sur Windows/Mac peut nécessiter `minikube service frontend-service -n projet-final` pour ouvrir un tunnel.

## 6. Capture d'écran

![Application fonctionnelle](./screenshot.png)

*(Ajouter ici la capture de la page avec la réponse JSON du backend visible.)*

## 7. Tests rapides en local (avant Kubernetes)

```bash
# Backend seul
docker run -p 3000:3000 -e PORT=3000 devilsguns/projet-final-backend:1.0
curl http://localhost:3000/api/health

# Frontend seul (en pointant vers le backend local)
docker run -p 8080:8080 \
  -e BACKEND_HOST=host.docker.internal -e BACKEND_PORT=3000 \
  devilsguns/projet-final-frontend:1.0
```

## 8. Nettoyage

```bash
kubectl delete namespace projet-final
```
