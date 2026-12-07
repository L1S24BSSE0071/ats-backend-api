const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({

}, { timestamps: true });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;