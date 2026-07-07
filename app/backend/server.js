// ============================================================
// Backend API — Projet Kubernetes
// Node.js pur (aucune dépendance externe → image très légère)
// Endpoints :
//   GET /api/hello   → endpoint métier (JSON)
//   GET /api/items   → deuxième endpoint métier (JSON)
//   GET /api/health  → health check pour les probes Kubernetes
// ============================================================

const http = require('http');
const os = require('os');

// Le port est injecté par la ConfigMap (variable d'environnement),
// jamais codé en dur : valeur par défaut uniquement en secours.
const PORT = process.env.PORT || 3000;
const APP_MESSAGE = process.env.APP_MESSAGE || 'Salut depuis le backend !';

const startedAt = new Date();

function json(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    // CORS : utile si le frontend appelle directement (pas nécessaire
    // avec le reverse proxy nginx, mais inoffensif)
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data, null, 2));
}

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];

  // ---- Endpoint métier n°1 ----
  if (url === '/api/hello') {
    return json(res, 200, {
      message: APP_MESSAGE,
      // os.hostname() = nom du pod → permet de VOIR le load-balancing
      // entre les réplicas quand on rafraîchit la page
      pod: os.hostname(),
      timestamp: new Date().toISOString(),
    });
  }

  // ---- Endpoint métier n°2 ----
  if (url === '/api/items') {
    return json(res, 200, {
      items: [
        { id: 1, nom: 'Thiéboudienne', prix: 2500 },
        { id: 2, nom: 'Yassa poulet', prix: 2000 },
        { id: 3, nom: 'Mafé', prix: 1800 },
      ],
      pod: os.hostname(),
    });
  }

  // ---- Health check (utilisé par readinessProbe et livenessProbe) ----
  if (url === '/api/health') {
    return json(res, 200, {
      status: 'ok',
      uptimeSeconds: Math.floor((Date.now() - startedAt.getTime()) / 1000),
    });
  }

  json(res, 404, { error: 'Route inconnue' });
});

server.listen(PORT, () => {
  console.log(`Backend démarré sur le port ${PORT} (pod: ${os.hostname()})`);
});

// Arrêt propre quand Kubernetes envoie SIGTERM (bonne pratique)
process.on('SIGTERM', () => {
  console.log('SIGTERM reçu, arrêt du serveur...');
  server.close(() => process.exit(0));
});
