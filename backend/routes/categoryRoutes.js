
async function categoryRoutes(fastify, options) {

  // Récupérer toutes les catégories
  fastify.get('/categories', async (request, reply) => {
    try {
      const categories = await fastify.mongo.db
        .collection('categories')
        .find()
        .toArray();

      return categories;

    } catch (error) {
      reply.code(500);
      return { message: 'Erreur lors de la récupération des catégories' };
    }
  });

}

module.exports = categoryRoutes;
