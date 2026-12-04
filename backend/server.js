
require('dotenv').config();

// Importer Fastify
const fastify = require('fastify')({
    logger: true
});

// Importer la connexion MongoDB
const connectDatabase = require('./config/database');

// Importer les routes
const categoryRoutes = require('./routes/categoryRoutes');
const authRoutes = require('./routes/authRoutes');

// Route principale
fastify.get('/', async (request, reply) => {
    return {
        message: 'Bienvenue sur DOCUMIND API'
    };
});

// Vérifier l'état de l'API
fastify.get('/api/health', async (request, reply) => {
    return {
        status: 'OK',
        message: 'DOCUMIND API fonctionne correctement'
    };
});

// Enregistrer les routes
fastify.register(categoryRoutes);
fastify.register(authRoutes);

// Démarrer le serveur
const start = async () => {
    try {
        await connectDatabase(fastify);

        await fastify.listen({
            port: 3000,
            host: '0.0.0.0'
        });

        console.log('DOCUMIND API est démarré');

    } catch (error) {
        fastify.log.error(error);
        process.exit(1);
    }
};

start();
