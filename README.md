# Arborisis Mail Server

Service d'envoi d'emails via API Resend pour Arborisis.

## Architecture

- **API REST** : Endpoint `/send` pour envoyer des emails
- **Healthcheck** : Endpoint `/health`
- **Authentification** : Token API interne

## Endpoints

- `POST https://mail-server-production-xxxxx.up.railway.app/send` - Envoyer un email
- `GET https://mail-server-production-xxxxx.up.railway.app/health` - Health check

## Envoi d'email

```json
POST /send
Headers:
  Authorization: Bearer YOUR_INTERNAL_API_TOKEN
  Content-Type: application/json

Body:
{
  "to": "destinataire@example.com",
  "subject": "Sujet de l'email",
  "html": "<h1>Contenu HTML</h1>",
  "text": "Contenu texte"
}
```

## Variables d'environnement

```env
RESEND_API_KEY=your_resend_api_key
MAIL_FROM_ADDRESS=contact@arborisis.com
MAIL_FROM_NAME=Arborisis
INTERNAL_API_TOKEN=your_internal_token
```

## Déploiement Railway

```bash
cd mail-server
railway login
railway link
railway up
```
