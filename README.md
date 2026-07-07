# Projet Final — Déploiement Kubernetes (Frontend + Backend)

Projet réalisé dans le cadre du module Conteneurisation et Orchestration (Master 2 Ingénierie Logicielle, UNCHK).

Le principe : une petite application web en deux parties, chacune dans son conteneur Docker, déployée sur un cluster Kubernetes local (Minikube).

- le **backend** : une API en Node.js (j'ai volontairement utilisé le module `http` natif, sans Express, pour garder une image légère et éviter le npm install). Elle expose `/api/hello`, `/api/items` et `/api/health` pour les probes.
- le **frontend** : une page HTML servie par nginx, qui appelle l'API du backend et affiche le résultat. Petit bonus : l'API renvoie le nom du pod qui a répondu, donc en rafraîchissant la page on voit le load-balancing passer d'un réplica à l'autre.

## Architecture

```
                Navigateur
                    │  http://<IP_NOEUD>:30080
                    ▼
     [ Service frontend — NodePort 30080 ]
                    │
                    ▼
     [ Deployment frontend — 2 pods nginx ]
                    │  proxy /api/ → http://backend-service:3000
                    │  (DNS interne du cluster)
                    ▼
     [ Service backend — ClusterIP 3000 ]
                    │
                    ▼
     [ Deployment backend — 2 pods Node.js ]
```

Le point qui m'a demandé le plus de réflexion : le JavaScript de la page tourne dans le navigateur, donc EN DEHORS du cluster. Impossible pour lui de résoudre `backend-service` (ce nom n'existe que dans le DNS interne de Kubernetes). La solution : nginx, qui lui tourne dans le pod frontend, fait office de reverse proxy — le navigateur appelle `/api/...` sur le frontend, et nginx transmet au Service backend. Du coup le backend n'est jamais exposé à l'extérieur (ClusterIP uniquement) et il n'y a aucune IP en dur nulle part : l'adresse du backend est injectée par ConfigMap (`BACKEND_HOST=backend-service`) et substituée dans la config nginx au démarrage du conteneur.

## Structure du dépôt

```
projet-final/
├── app/
│   ├── backend/        server.js + package.json + Dockerfile
│   └── frontend/       index.html + default.conf.template + Dockerfile
├── k8s/                les 7 manifests, numérotés dans l'ordre d'application
├── screenshot.png
└── README.md
```

Remarque sur la numérotation : les ConfigMaps s'appellent `01-backend-configmap.yaml` et `03-frontend-configmap.yaml` pour passer AVANT les Deployments dans l'ordre alphabétique de `kubectl apply -f k8s/` (un Deployment qui référence une ConfigMap inexistante part en `CreateContainerConfigError`).

## Build et push des images

Les images sont publiées sur mon Docker Hub (`devilsguns`), en public pour que le cluster puisse les tirer :

```bash
docker login

docker build -t devilsguns/projet-final-backend:1.0 ./app/backend
docker build -t devilsguns/projet-final-frontend:1.0 ./app/frontend

docker push devilsguns/projet-final-backend:1.0
docker push devilsguns/projet-final-frontend:1.0
```

(Pour tester avec un autre compte, remplacer `devilsguns` par son propre username ici ET dans les champs `image:` de `01-backend-deployment.yaml` et `03-frontend-deployment.yaml`.)

## Déploiement

```bash
kubectl apply -f k8s/
```

Puis attendre que les 4 pods soient prêts :

```bash
kubectl get pods -n projet-final
```

```
NAME                        READY   STATUS    RESTARTS   AGE
backend-84d449fc48-9qvng    1/1     Running   0          2m
backend-84d449fc48-tjkmm    1/1     Running   0          2m
frontend-7d64889f4f-q7z6k   1/1     Running   0          2m
frontend-7d64889f4f-vxq2l   1/1     Running   0          2m
```

## Accès depuis un navigateur

```bash
minikube ip        # récupérer l'IP du nœud
```

Puis ouvrir `http://<IP_DU_NOEUD>:30080`.

Attention si vous êtes sur Windows avec Minikube en driver Docker (mon cas) : le NodePort n'est pas joignable directement depuis Windows. Il faut passer par un tunnel :

```bash
minikube service frontend-service -n projet-final
```

Cette commande ouvre directement le navigateur sur la bonne URL. C'est comme ça que j'ai testé.

## Résultat

![Application fonctionnelle](./screenshot.png)

La page appelle les deux endpoints et affiche le pod backend qui a répondu. En cliquant sur « Rappeler l'API », le nom du pod alterne entre les deux réplicas.

## Problèmes rencontrés pendant le projet

- Premier déploiement : tous les pods en `ImagePullBackOff`. Cause : le nom des images dans les Deployments ne correspondait pas à mon username Docker Hub, donc le cluster cherchait des images inexistantes. Corrigé avec `docker tag` + `docker push` sous le bon nom, puis mise à jour des manifests et `kubectl apply` — Kubernetes a remplacé les pods tout seul (rolling update).
- L'accès NodePort qui ne répondait pas sous Windows : résolu avec le tunnel `minikube service` (voir plus haut).

## Nettoyage

```bash
kubectl delete namespace projet-final
```

---

Sega Boubacar Sadio Fernandez — Master 2 Ingénierie Logicielle, UNCHK — 2025/2026
