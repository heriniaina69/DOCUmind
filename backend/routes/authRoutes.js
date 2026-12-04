
const userSchema = require('../models/user');
const { registerUser } = require('../controllers/authController');

async function authRoutes(fastify, options) {

    // Route pour créer un compte
    fastify.post('/auth/register', {
        schema: userSchema
    }, async (request, reply) => {
        return registerUser(fastify, request, reply);
    });

}

module.exports = authRoutes;
