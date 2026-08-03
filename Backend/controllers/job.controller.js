
import mongoose from "mongoose";
import { Application } from "../models/application.model.js";
import { Company } from "../models/company.model.js";
import { Job } from "../models/job.model.js";

const sendServerError = (res, error) => {
    console.log(error);
    return res.status(500).json({
        message: "Internal server error",
        success: false
    });
};

// admin post krega job
export const postJob = async (req, res) => {
    try {
        const { title, description, requirements, salary, location, jobType, experience, position, companyId } = req.body;
        const userId = req.id;

        if (!title || !description || !requirements || !salary || !location || !jobType || experience === "" || !position || !companyId) {
            return res.status(400).json({
                message: "Something is missing.",
                success: false
            })
        };

        const salaryNumber = Number(salary);
        const experienceNumber = Number(experience);
        const positionNumber = Number(position);

        if (Number.isNaN(salaryNumber) || Number.isNaN(experienceNumber) || Number.isNaN(positionNumber)) {
            return res.status(400).json({
                message: "Salary, experience and position must be numbers.",
                success: false
            });
        }

        if (salaryNumber <= 0 || experienceNumber < 0 || positionNumber <= 0) {
            return res.status(400).json({
                message: "Enter valid salary, experience and position values.",
                success: false
            });
        }

        if (!mongoose.Types.ObjectId.isValid(companyId)) {
            return res.status(400).json({
                message: "Please select a valid company.",
                success: false
            });
        }

        const job = await Job.create({
            title,
            description,
            requirements: requirements.split(",").map((requirement) => requirement.trim()).filter(Boolean),
            salary: salaryNumber,
            location,
            jobType,
            experienceLevel: experienceNumber,
            position: positionNumber,
            company: companyId,
            created_by: userId
        });
        return res.status(201).json({
            message: "New job created successfully.",
            job,
            success: true
        });
    } catch (error) {
        return sendServerError(res, error);
    }
}
// For Students
export const getAllJobs = async (req, res) => {
    try {
        const keyword = req.query.keyword || "";
        const query = {
            $or: [
                { title: { $regex: keyword, $options: "i" } },
                { description: { $regex: keyword, $options: "i" } },
            ]
        };
        const jobs = await Job.find(query).populate({
            path: "company"
        }).sort({ createdAt: -1 });
        if (!jobs) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({
            jobs,
            success: true
        })
    } catch (error) {
        return sendServerError(res, error);
    }
}
// student
export const getJobById = async (req, res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:"applications"
        });
        if (!job) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({ job, success: true });
    } catch (error) {
        return sendServerError(res, error);
    }
}
// admin kitne job create kra hai abhi tk
export const getAdminJobs = async (req, res) => {
    try {
        const adminId = req.id;
        const jobs = await Job.find({ created_by: adminId }).populate({
            path:'company',
            createdAt:-1
        });
        if (!jobs) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({
            jobs,
            success: true
        })
    } catch (error) {
        return sendServerError(res, error);
    }
}

// admin job update
export const updateJob = async (req, res) => {
    try {
        const jobId = req.params.id;
        const userId = req.id;
        const { title, description, requirements, salary, location, jobType, experience, position, companyId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                message: "Invalid job id.",
                success: false
            });
        }

        if (!title || !description || !requirements || !salary || !location || !jobType || experience === "" || !position || !companyId) {
            return res.status(400).json({
                message: "Something is missing.",
                success: false
            });
        }

        const salaryNumber = Number(salary);
        const experienceNumber = Number(experience);
        const positionNumber = Number(position);

        if (Number.isNaN(salaryNumber) || Number.isNaN(experienceNumber) || Number.isNaN(positionNumber)) {
            return res.status(400).json({
                message: "Salary, experience and position must be numbers.",
                success: false
            });
        }

        if (salaryNumber <= 0 || experienceNumber < 0 || positionNumber <= 0) {
            return res.status(400).json({
                message: "Enter valid salary, experience and position values.",
                success: false
            });
        }

        if (!mongoose.Types.ObjectId.isValid(companyId)) {
            return res.status(400).json({
                message: "Please select a valid company.",
                success: false
            });
        }

        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({
                message: "Job not found.",
                success: false
            });
        }

        if (job.created_by.toString() !== userId) {
            return res.status(403).json({
                message: "You can only update jobs created by you.",
                success: false
            });
        }

        const company = await Company.findOne({ _id: companyId, userId });
        if (!company) {
            return res.status(404).json({
                message: "Company not found for your account.",
                success: false
            });
        }

        job.title = title;
        job.description = description;
        job.requirements = Array.isArray(requirements)
            ? requirements.map((requirement) => String(requirement).trim()).filter(Boolean)
            : requirements.split(",").map((requirement) => requirement.trim()).filter(Boolean);
        job.salary = salaryNumber;
        job.location = location;
        job.jobType = jobType;
        job.experienceLevel = experienceNumber;
        job.position = positionNumber;
        job.company = companyId;

        await job.save();
        await job.populate("company");

        return res.status(200).json({
            message: "Job updated successfully.",
            job,
            success: true
        });
    } catch (error) {
        return sendServerError(res, error);
    }
}

// admin job delete
export const deleteJob = async (req, res) => {
    try {
        const jobId = req.params.id;
        const userId = req.id;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                message: "Invalid job id.",
                success: false
            });
        }

        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({
                message: "Job not found.",
                success: false
            });
        }

        if (job.created_by.toString() !== userId) {
            return res.status(403).json({
                message: "You can only delete jobs created by you.",
                success: false
            });
        }

        await Application.deleteMany({ job: jobId });
        await Job.findByIdAndDelete(jobId);

        return res.status(200).json({
            message: "Job deleted successfully.",
            success: true
        });
    } catch (error) {
        return sendServerError(res, error);
    }
}
