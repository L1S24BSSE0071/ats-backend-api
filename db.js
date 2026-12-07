const mongoose = require('mongoose');

mongoose.connection.on('connected', () => {
    console.log('Mongoose connected to DB');
});

mongoose.connection.on('disconnected', () => {
    console.log('Mongoose disconnected from DB');
});

mongoose.connection.on('error', (err) => {
    console.log('Mongoose connection error: ' + err);
});

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
    } catch (err) {
        console.error('Error connecting to MongoDB:', err);
        process.exit(1);
    }
}

module.exports = connectDB;