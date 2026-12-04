
const mongodb = require('@fastify/mongodb');

// Connexion à MongoDB Atlas
async function connectDatabase(fastify) {
  await fastify.register(mongodb, {
    url: process.env.MONGODB_URI
  });
}

module.exports = connectDatabase;
