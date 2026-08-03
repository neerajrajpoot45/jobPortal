import "../config/env.js";
import dns from "dns";
import mongoose from "mongoose";

const configureDnsServers = () => {
    const dnsServers = process.env.DNS_SERVERS
        ?.split(",")
        .map((server) => server.trim())
        .filter(Boolean);

    if (dnsServers?.length) {
        dns.setServers(dnsServers);
    }
};

const mongoDB = async () => {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
        throw new Error("MONGO_URI is missing.");
    }

    try {
        configureDnsServers();

        await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 10000,
        });

        console.log("MongoDB connected successfully");
    } catch (error) {
        console.error(`MongoDB connection failed: ${error.message}`);
        throw error;
    }
};

export default mongoDB;
