const express = require('express');
const { Resend } = require('resend');
require('dotenv').config();

const app = express();
app.use(express.json());

// Configuration
const PORT = process.env.PORT || 3002;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const MAIL_FROM_ADDRESS = process.env.MAIL_FROM_ADDRESS || 'contact@arborisis.com';
const MAIL_FROM_NAME = process.env.MAIL_FROM_NAME || 'Arborisis';
const INTERNAL_API_TOKEN = process.env.INTERNAL_API_TOKEN;

if (!RESEND_API_KEY) {
    console.error('[Mail] ERROR: RESEND_API_KEY is required');
    process.exit(1);
}

if (!INTERNAL_API_TOKEN) {
    console.error('[Mail] WARNING: INTERNAL_API_TOKEN not set - API is unprotected!');
}

const resend = new Resend(RESEND_API_KEY);

// Middleware d'authentification
const authenticate = (req, res, next) => {
    if (!INTERNAL_API_TOKEN) return next(); // Pas de protection si pas de token
    
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized - Bearer token required' });
    }
    
    const token = auth.substring(7);
    if (token !== INTERNAL_API_TOKEN) {
        return res.status(403).json({ error: 'Forbidden - Invalid token' });
    }
    
    next();
};

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        service: 'arborisis-mail',
        timestamp: new Date().toISOString()
    });
});

// Envoyer un email
app.post('/send', authenticate, async (req, res) => {
    try {
        const { to, subject, html, text, replyTo } = req.body;
        
        if (!to || !subject || (!html && !text)) {
            return res.status(400).json({ 
                error: 'Bad Request',
                message: 'Required fields: to, subject, and (html or text)'
            });
        }
        
        const emailData = {
            from: `${MAIL_FROM_NAME} <${MAIL_FROM_ADDRESS}>`,
            to: Array.isArray(to) ? to : [to],
            subject,
            ...(html && { html }),
            ...(text && { text }),
            ...(replyTo && { replyTo })
        };
        
        console.log(`[Mail] Sending email to: ${to}, subject: ${subject}`);
        
        const result = await resend.emails.send(emailData);
        
        if (result.error) {
            console.error('[Mail] Resend error:', result.error);
            return res.status(500).json({ 
                error: 'Mail send failed',
                details: result.error
            });
        }
        
        console.log(`[Mail] Email sent successfully: ${result.data.id}`);
        
        res.json({
            success: true,
            messageId: result.data.id,
            to: to,
            subject: subject
        });
        
    } catch (error) {
        console.error('[Mail] Error:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Envoyer un email de template
app.post('/send-template', authenticate, async (req, res) => {
    try {
        const { to, template, data } = req.body;
        
        if (!to || !template) {
            return res.status(400).json({ 
                error: 'Bad Request',
                message: 'Required fields: to, template'
            });
        }
        
        // Templates simples
        const templates = {
            welcome: {
                subject: 'Bienvenue sur Arborisis !',
                html: `<h1>Bienvenue sur Arborisis ! 🌲</h1>
                       <p>Bonjour ${data?.name || ''},</p>
                       <p>Merci de rejoindre Arborisis. Découvrez les sons de la nature.</p>
                       <a href="https://arborisis.com">Accéder au site</a>`
            },
            password_reset: {
                subject: 'Réinitialisation de votre mot de passe',
                html: `<h1>Réinitialisation de mot de passe</h1>
                       <p>Cliquez sur le lien ci-dessous :</p>
                       <a href="${data?.resetUrl || '#'}">Réinitialiser</a>`
            },
            notification: {
                subject: data?.subject || 'Notification',
                html: `<h1>${data?.title || 'Notification'}</h1>
                       <p>${data?.message || ''}</p>`
            }
        };
        
        const selectedTemplate = templates[template];
        if (!selectedTemplate) {
            return res.status(400).json({ 
                error: 'Bad Request',
                message: `Template '${template}' not found`
            });
        }
        
        const emailData = {
            from: `${MAIL_FROM_NAME} <${MAIL_FROM_ADDRESS}>`,
            to: Array.isArray(to) ? to : [to],
            subject: selectedTemplate.subject,
            html: selectedTemplate.html
        };
        
        const result = await resend.emails.send(emailData);
        
        if (result.error) {
            return res.status(500).json({ 
                error: 'Mail send failed',
                details: result.error
            });
        }
        
        res.json({
            success: true,
            messageId: result.data.id,
            template: template,
            to: to
        });
        
    } catch (error) {
        console.error('[Mail] Error:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message
        });
    }
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
    console.log(`[Mail] Server running on port ${PORT}`);
    console.log(`[Mail] From: ${MAIL_FROM_NAME} <${MAIL_FROM_ADDRESS}>`);
    console.log(`[Mail] Health: http://localhost:${PORT}/health`);
    console.log(`[Mail] API Protected: ${INTERNAL_API_TOKEN ? 'Yes' : 'No'}`);
});
