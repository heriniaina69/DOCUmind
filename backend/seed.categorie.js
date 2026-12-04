require('dotenv').config();

const { MongoClient } = require('mongodb');
const categories = require('./models/Category');

async function seedCategories() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db();
        const collection = db.collection('categories');

        for (const category of categories) {
            await collection.updateOne(
                { code: category.code },
                { $set: category },
                { upsert: true }
            );
        }

        console.log('Les 3 catégories ont été enregistrées.');

    } catch (error) {
        console.error('Erreur :', error.message);

    } finally {
        await client.close();
    }
}

seedCategories();