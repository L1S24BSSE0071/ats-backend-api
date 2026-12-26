const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Title is required"],
        trim: true,
        minlength: 3,
        maxlength: 100
    },
    company: {
        type: String,
        required: [true, "Company is required"],
        trim: true,
        minlength: 2,
        maxlength: 80
    },
    city: {
        type: String,
        required: [true, "City is required"],
        enum: ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Remote']
    },
    jobType: {
        type: String,
        enum: ['Full-time', 'Part-time', 'Internship', 'Remote'],
        default: 'Full-time'
    },
    salaryMin: {
        type: Number,
        required: [true, "Minimum salary is required"],
        min: 0
    },
    salaryMax: {
        type: Number,
        required: [true, "Maximum salary is required"],
        min: 0
    },
    description: {
        type: String,
        required: [true, "Description is required"],
        trim: true,
        minlength: 10,
        maxlength: 2000
    },
    isOpen: {
        type: Boolean,
        default: true
    },
    recruiterId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, "Recruiter ID is required"]
    }
}, { timestamps: true });

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;