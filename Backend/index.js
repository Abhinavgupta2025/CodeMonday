const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const mongoose = require("mongoose");

app.use(bodyParser.json());

app.get("/", (req, res) => {
  res.json({ message: "success" });
});

mongoose.connect("mongodb://localhost:27017/HireMonday")
.then(()=>{
    console.log("Connected to database");
    app.listen(3000,()=>{
    console.log("Server started");
    })
})
.catch(()=>{
    console.log("Error connecting to database");
})