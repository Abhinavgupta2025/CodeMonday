require('dotenv').config();
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

const authRoutes = require('./Routes/authRoutes');
const problemRoutes = require('./Routes/problemRoutes');
const submissionRoutes = require('./Routes/submissionRoutes');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({ message: "Welcome to CodeMonday API server" });
});


app.use('/api/auth', authRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/submissions', submissionRoutes);

app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/HireMonday";

mongoose.connect(mongoUri)
  .then(() => {
    console.log("Connected to MongoDB database successfully");
    app.listen(port, () => {
      console.log(`Server is running and listening on port ${port}`);
    });
  })
  .catch((err) => {
    console.error("Error connecting to MongoDB database:", err.message);
    process.exit(1);
  });