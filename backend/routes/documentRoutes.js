
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { ObjectId } = require('mongodb');

const execFileAsync = promisify(execFile);

async function documentRoutes(fastify) {

    // 1. Récupérer tous les documents
    fastify.get('/api/documents', async (request, reply) => {
        try {
            const documents = await fastify.mongo.db
                .collection('documents')
                .find({})
                .sort({ dateImportation: -1 })
                .toArray();

            return reply.send({
                message: 'Documents récupérés avec succès',
                documents: documents
            });

        } catch (error) {
            fastify.log.error(error);

            return reply.code(500).send({
                message: 'Erreur lors de la récupération des documents'
            });
        }
    });

    // 2. Ouvrir le PDF original
    fastify.get('/api/documents/:id/pdf', async (request, reply) => {
        try {
            const { id } = request.params;

            if (!ObjectId.isValid(id)) {
                return reply.code(400).send({
                    message: 'Identifiant invalide'
                });
            }

            const document = await fastify.mongo.db
                .collection('documents')
                .findOne({ _id: new ObjectId(id) });

            if (!document) {
                return reply.code(404).send({
                    message: 'Document introuvable'
                });
            }

            if (!document.chemin || !fs.existsSync(document.chemin)) {
                return reply.code(404).send({
                    message: 'Fichier original introuvable'
                });
            }

            const extension = path.extname(document.fichier).toLowerCase();

            if (extension !== '.pdf') {
                return reply.code(400).send({
                    message: 'Ce document n’est pas un PDF'
                });
            }

            reply
            .type('application/pdf')
            .header(
                'Content-Disposition',
                `inline; filename="document.pdf"`
            )
            .header('X-Content-Type-Options', 'nosniff');

        return reply.send(fs.createReadStream(document.chemin));

        } catch (error) {
            fastify.log.error(error);

            return reply.code(500).send({
                message: 'Erreur lors de l’ouverture du PDF'
            });
        }
    });

    // 3. Importer et analyser un document
    fastify.post('/api/documents/upload', async (request, reply) => {
        let cheminFichier;

        try {
            const data = await request.file();

            if (!data) {
                return reply.code(400).send({
                    message: 'Aucun fichier envoyé'
                });
            }

            const extension = path.extname(data.filename).toLowerCase();
            const extensionsAutorisees = [
                '.pdf',
                '.jpg',
                '.jpeg',
                '.png'
            ];

            if (!extensionsAutorisees.includes(extension)) {
                return reply.code(400).send({
                    message: 'Format de fichier non accepté'
                });
            }

            const dossier = path.join(__dirname, '../uploads');

            fs.mkdirSync(dossier, { recursive: true });

            const nomFichier = `${Date.now()}-${path.basename(data.filename)}`;
            cheminFichier = path.join(dossier, nomFichier);

            // 1. Enregistrer le fichier
            await pipeline(
                data.file,
                fs.createWriteStream(cheminFichier)
            );

            // 2. Appeler le pipeline IA Python
            const racineProjet = path.resolve(__dirname, '../..');

            const scriptPython = path.join(
                racineProjet,
                'ai',
                'src',
                'api_analyser.py'
            );

            const { stdout } = await execFileAsync(
                'python',
                [scriptPython, cheminFichier],
                {
                    cwd: racineProjet,
                    maxBuffer: 10 * 1024 * 1024
                }
            );

            // 3. Récupérer le résultat JSON
            const analyse = JSON.parse(stdout);

            if (analyse.erreur) {
                throw new Error(analyse.erreur);
            }

            // 4. Enregistrer le document dans MongoDB
            const documentEnregistre = await fastify.mongo.db
                .collection('documents')
                .insertOne({
                    fichier: nomFichier,
                    chemin: cheminFichier,
                    texte: analyse.texte,
                    categorie: analyse.categorie,
                    probabilites: analyse.probabilites,
                    dateImportation: new Date()
                });

            // 5. Retourner le résultat
            return reply.send({
                message: 'Document importé et analysé avec succès',
                id: documentEnregistre.insertedId,
                fichier: nomFichier,
                texte: analyse.texte,
                categorie: analyse.categorie,
                probabilites: analyse.probabilites
            });

        } catch (error) {
            fastify.log.error(error);

            return reply.code(500).send({
                message: 'Erreur lors de l’importation ou de l’analyse du document',
                erreur: error.message
            });
        }
    });
}

module.exports = documentRoutes;
