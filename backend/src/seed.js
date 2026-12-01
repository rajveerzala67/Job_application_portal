import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Job from "./models/Job.js";
import User from "./models/User.js";

const sampleJobs = [
  {
    title: "Node.js Developer Intern",
    company: "Northstar Labs",
    location: "Remote",
    description: "Help build REST APIs with Node.js, Express and MongoDB alongside experienced engineers.",
    salary: "$1,000 - $1,500 / month"
  },
  {
    title: "Frontend React Developer",
    company: "Brightline Studio",
    location: "Bengaluru, IN (Hybrid)",
    description: "Build accessible, responsive interfaces in React and integrate REST APIs using Axios.",
    salary: "$1,400 - $2,000 / month"
  },
  {
    title: "Full Stack MERN Intern",
    company: "HarborCloud Systems",
    location: "Remote",
    description: "Work across MongoDB, Express, React, and Node.js to ship customer-facing features.",
    salary: "$1,200 - $1,800 / month"
  },
  {
    title: "Junior Backend Engineer",
    company: "Clearpath Logistics",
    location: "Hyderabad, IN",
    description: "Design Mongoose schemas, authentication middleware, and file upload workflows.",
    salary: "$1,800 - $2,400 / month"
  },
  {
    title: "QA & API Automation Associate",
    company: "Summit FinTech",
    location: "Pune, IN (Remote-friendly)",
    description: "Validate REST endpoints using Postman collections and write automated regression checks.",
    salary: "$1,100 - $1,600 / month"
  }
];

const DEMO_USER = {
  name: "Recruiter Demo",
  email: "demo@jobportal.com",
  password: "Demo@1234"
};

const seedDatabase = async () => {
  await connectDB();

  try {
    for (const job of sampleJobs) {
      await Job.updateOne(
        { title: job.title, company: job.company },
        { $set: job },
        { upsert: true }
      );
    }

    const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);
    await User.updateOne(
      { email: DEMO_USER.email },
      {
        $set: {
          name: DEMO_USER.name,
          password: hashedPassword
        },
        $setOnInsert: {
          email: DEMO_USER.email,
          resume: ""
        }
      },
      { upsert: true }
    );

    console.log(`Seeded ${sampleJobs.length} sample job listings and demo account (${DEMO_USER.email}).`);
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
