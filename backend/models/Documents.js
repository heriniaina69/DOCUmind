
const documentSchema = {
    fichier: {
        type: 'string',
        required: true
    },
    chemin: {
        type: 'string',
        required: true
    },
    texte: {
        type: 'string',
        default: ''
    },
    categorie: {
        type: 'string',
        enum: ['facture', 'recu', 'document_administratif'],
        required: true
    },
    probabilites: {
        type: 'object'
    },
    dateImportation: {
        type: 'string'
    }
};

module.exports = documentSchema;
