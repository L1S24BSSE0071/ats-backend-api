const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Title is required"],
        trim: true,
        minLength: 3,
        maxLength: 100
    },
    company: {
        type: String,
        required: [true, "Company is required"],
        trim: true,
        minLength: 2,
        maxLength: 80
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
        required: [true, "Minimum salary is required"],
        type: Number,
        min: 0
    },
    salaryMax: {
        required: [true, "Maximum salary is required"],
        type: Number,
        min: 0
    },
    description: {
        type: String,
        required: [true, "Description is required"],
        trim: true,
        minLength: 10,
        maxLength: 2000
    },
    isOpen: {
        type: Boolean,
        default: true
    },
    recruiterId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    }
}, { timestamps: true });

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;