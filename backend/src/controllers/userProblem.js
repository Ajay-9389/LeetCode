const mongoose = require("mongoose");
const {getLanguageById,submitBatch,submitToken} = require("../utils/ProblemUtility");
const Problem = require("../models/problem");
const User = require("../models/user");
const Submission = require("../models/submission");
const SolutionVideo = require("../models/solutionVideo");

const CreateProblem = async (req,res)=> 
    {
    const {title,description,difficulty,
        tags,visibleTestCases,hiddenTestCases,
        startCode,referenceSolution,
        problemCreator 
    } = req.body;
    
     try{
        const normalizedVisibleTestCases = Array.isArray(visibleTestCases)
           ? visibleTestCases.map((tc) => ({
                ...tc,
                explaination: tc.explaination ?? tc.explanation,
             }))
           : [];

        if (Array.isArray(referenceSolution)) {
           for(const {language,completeCode} of referenceSolution){
              if (!completeCode?.trim()) continue;
              const languageId = getLanguageById(language);
              
              const submissions = normalizedVisibleTestCases.map((testcases)=>({
                 source_code:completeCode,
                 language_id: languageId,
                 stdin:testcases.input,
                 expected_output:testcases.output
              }));

              const submitResult = await submitBatch(submissions);
              const resultToken = submitResult.map((value)=>value.token); 
             
              const testResult = await submitToken(resultToken);
              
              for(const test of testResult){
                 if(test.status_id!=3){
                    return res.status(400).send("Error Occured");
                 }
              }
           }
        }

        const userProblem = await Problem.create({
         ...req.body,
         visibleTestCases: normalizedVisibleTestCases,
         referenceSolutin: req.body.referenceSolutin ?? referenceSolution ?? [],
         problemCreator:req.result._id
        });
        res.status(201).send("Problem Saved succesfully");
      
      } 
     catch(err){
      res.status(400).send("Error:"+err);
     }  
}

const UpdateProblem = async (req,res)=>{
   const {id} = req.params;
    const {title,description,difficulty,
        tags,visibleTestCases,hiddenTestCases,
        startCode,referenceSolution,
        problemCreator 
    } = req.body;

    try{
      if (!id || !mongoose.Types.ObjectId.isValid(id)){
         return res.status(400).send("Invalid problem ID");
      }

      const dsaProblem = await Problem.findById(id);
      if(!dsaProblem)
      {
         return res.status(404).send("Id is not present in server");
      }

      const normalizedVisibleTestCases = Array.isArray(visibleTestCases)
         ? visibleTestCases.map((tc) => ({
              ...tc,
              explaination: tc.explaination ?? tc.explanation,
           }))
         : dsaProblem.visibleTestCases;

      if (Array.isArray(referenceSolution)) {
         for(const {language,completeCode} of referenceSolution){
            if (!completeCode?.trim()) continue;
            const languageId = getLanguageById(language); 
            
            const submissions = normalizedVisibleTestCases.map((testcases)=>({
               source_code:completeCode,
               language_id: languageId,
               stdin:testcases.input,
               expected_output:testcases.output
            }));

            const submitResult = await submitBatch(submissions);
            const resultToken = submitResult.map((value)=>value.token); 
            const testResult = await submitToken(resultToken);
            
            for(const test of testResult){
               if(test.status_id!=3){
                  return res.status(400).send("Error Occured");
               }
            }
         }
      }

      const newProblem = await Problem.findByIdAndUpdate(
         id,
         {
            ...req.body,
            visibleTestCases: normalizedVisibleTestCases,
            referenceSolutin: req.body.referenceSolutin ?? referenceSolution ?? dsaProblem.referenceSolutin,
         },
         {runValidators:true,new:true}
      );

      res.status(200).send(newProblem);

     }
    catch(err){
      res.status(404).send("Error:"+err);

    }


}

const DeleteProblem = async (req,res)=>{
   const {id} = req.params;
   try{
      if(!id || !mongoose.Types.ObjectId.isValid(id)){
         return res.status(400).send("Invalid problem ID");
      }
      const deletedProblem = await Problem.findByIdAndDelete(id);
      if (!deletedProblem)
      return res.status(404).send("problem is Missing");

      await SolutionVideo.deleteMany({problemId:id});

      res.status(200).send("Successfully Deleted");
   }
   catch(err){
      res.status(404).send("Error:"+err);
   }
}

const getProblemById =  async (req,res)=>{
   const {id} = req.params;
   try{
      if(!id || !mongoose.Types.ObjectId.isValid(id)){
         return res.status(400).send("Invalid problem ID");
      }
      const fields = req.result?.role === 'admin'
         ? '_id title description difficulty tags visibleTestCases hiddenTestCases startCode referenceSolutin'
         : '_id title description difficulty tags visibleTestCases startCode referenceSolutin';
      const getProblem = await Problem.findById(id).select(fields);
      if (!getProblem)
      return res.status(404).send("problem is Missing");

      const videos = await SolutionVideo.findOne({problemId:id});

      if(videos){
         const responseData = {
            ...getProblem.toObject(),
            secureUrl: videos.secureUrl,
            cloudinaryPublicId: videos.cloudinaryPublicId,
            thumbnailUrl: videos.thumbnailUrl,
            duration: videos.duration,
         };
         return res.status(200).send(responseData);
      }

      res.status(200).send(getProblem);
   }
   catch(err){
      res.status(404).send("Error:"+err);
   }
}

const getAllProblem = async(req,res)=>{
   try{
      const getProblem = await Problem.find({}).select('_id title difficulty tags');
      if(getProblem.length === 0){
         return res.status(200).send([]);
      }

      res.status(200).send(getProblem);
   }
   catch(err){
      res.status(500).send("Error:"+err);
   }
}

const solvedAllProblembyUser = async (req,res)=>{
  try{

   const userId = req.result._id;
   const user = await User.findById(userId).populate({
      path:"problemSolved",
      select:"_id title difficulty tags"
   });
   const solvedProblems = (user?.problemSolved || []).filter(Boolean);
   res.status(200).send(solvedProblems);
  }
  catch(err){
   res.status(500).send("Server Error");
  } 
}

const submittedProblem = async (req,res)=>{
   try{
      const userId = req.result._id;
      const problemId = req.params.pid;
      const ans = await Submission.find({userId,problemId}).sort({createdAt:-1});

      return res.status(200).send(ans);
   }
   catch(err){
      return res.status(500).send("Internal server error");
   }
}




module.exports = {CreateProblem,UpdateProblem,DeleteProblem,getProblemById,getAllProblem,solvedAllProblembyUser,submittedProblem};
