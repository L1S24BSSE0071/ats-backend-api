const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    jobId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
        required: [true, "Job ID is required"]
    },
    candidateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, "Candidate ID is required"]
    },
    applicantName: {
        type: String,
        required: [true, "Applicant name is required"],
        trim: true,
        minlength: 3,
        maxlength: 60
    },
    coverNote: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ''
    },
    resumeLink: {
        type: String,
        required: [true, "Resume link is required"],
        trim: true
    },
    status: {
        type: String,
        enum: ['applied', 'shortlisted', 'rejected'],
        default: 'applied'
    }
}, { timestamps: true });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;