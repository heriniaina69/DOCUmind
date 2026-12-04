
const bcrypt = require('bcryptjs');

// Inscrire un nouvel utilisateur
async function registerUser(fastify, request, reply) {
    try {
        const { name, email, password } = request.body;

        // Préparer l'adresse email
        const normalizedEmail = email.trim().toLowerCase();

        // Vérifier si l'utilisateur existe déjà
        const existingUser = await fastify.mongo.db
            .collection('users')
            .findOne({ email: normalizedEmail });

        if (existingUser) {
            return reply.code(409).send({
                message: 'Cette adresse email est déjà utilisée.'
            });
        }

        // Sécuriser le mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);

        // Enregistrer l'utilisateur dans MongoDB
        const result = await fastify.mongo.db
            .collection('users')
            .insertOne({
                name,
                email: normalizedEmail,
                password: hashedPassword,
                createdAt: new Date()
            });

        return reply.code(201).send({
            message: 'Utilisateur créé avec succès.',
            userId: result.insertedId
        });

    } catch (error) {
        request.log.error(error);

        return reply.code(500).send({
            message: 'Erreur lors de la création du compte.'
        });
    }
}

module.exports = { registerUser };
