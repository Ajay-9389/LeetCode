const express = require('express'); 

const problemRouter = express.Router();
const adminMiddleware=require("../middleware/adminmiddleware");
const {CreateProblem,UpdateProblem,DeleteProblem, getProblemById,getAllProblem, solvedAllProblembyUser,submittedProblem} = require("../controllers/userProblem");
const userMiddleware= require("../middleware/usermiddleware");


problemRouter.post("/create",adminMiddleware,CreateProblem);
// TODO: uncomment once these handlers are implemented in controllers/userProblem.js
problemRouter.put("/update/:id",adminMiddleware , UpdateProblem);
problemRouter.delete("/delete/:id",adminMiddleware, DeleteProblem);
problemRouter.get("/problemById/:id", userMiddleware, getProblemById);
problemRouter.get("/getAllProblem", userMiddleware, getAllProblem);
problemRouter.get("/problemSolvedByUser",userMiddleware, solvedAllProblembyUser);
problemRouter.get("/submittedProblem/:pid",userMiddleware,submittedProblem)

module.exports = problemRouter;
