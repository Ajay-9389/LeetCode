const Problem = require("../models/problem");
const Submission = require("../models/submission");
const User = require("../models/user");
const {getLanguageById,submitBatch,submitToken} = require("../utils/ProblemUtility");

const submitCode = async (req,res)=>{
   
    // 
    try{
      
       const userId = req.result._id;
       const problemId = req.params.id;

       let {code,language} = req.body;

      if(!userId||!code||!problemId||!language)
        return res.status(400).send("Some field missing");
      

      if(language==='cpp')
        language='c++'
      
      console.log(language);
      
    //    Fetch the problem from database
       const problem =  await Problem.findById(problemId);
       if(!problem)
         return res.status(404).send("Problem not found");
    //    testcases(Hidden)
    
    const languageId = getLanguageById(language);
    if(!languageId)
      return res.status(400).send("Unsupported language");

    if(!Array.isArray(problem.hiddenTestCases) || problem.hiddenTestCases.length === 0)
      return res.status(400).send("No hidden test cases configured for this problem");

    //   Kya apne submission store kar du pehle....
    const submittedResult = await Submission.create({
          userId,
          problemId,
          code,
          language,
          status:'pending',
          testCasesTotal:problem.hiddenTestCases.length
     })

    //    Judge0 code ko submit karna hai
    
    const submissions = problem.hiddenTestCases.map((testcase)=>({
        source_code:code,
        language_id: languageId,
        stdin: testcase.input,
        expected_output: testcase.output
    }));

    
    const submitResult = await submitBatch(submissions);
    
    const resultToken = submitResult.map((value)=> value.token);

    const testResult = await submitToken(resultToken);
    

    // submittedResult ko update karo
    let testCasesPassed = 0;
    let runtime = 0;
    let memory = 0;
    let status = 'accepted';
    let errorMessage = null;


    for(const test of testResult){
        if(test.status_id==3){
           testCasesPassed++;
           runtime = runtime+(parseFloat(test.time)||0);
           memory = Math.max(memory,test.memory||0);
        }else{
          if(test.status_id==4){
            if(status==='accepted') status = 'wrong';
            if(!errorMessage) errorMessage = test.stderr || test.compile_output || test.status?.description || 'Wrong Answer';
          }
          else{
            status = 'error';
            if(!errorMessage) errorMessage = test.stderr || test.compile_output || test.status?.description || 'Execution Error';
          }
        }
    }


    // Store the result in Database in Submission
    submittedResult.status   = status;
    submittedResult.testCasesPassed = testCasesPassed;
    submittedResult.errorMessage = errorMessage || '';
    submittedResult.runtime = runtime;
    submittedResult.memory = memory;

    await submittedResult.save();
    
    // ProblemId ko insert karenge userSchema ke problemSolved mein if it is not persent there.
    
    // req.result == user Information

    if(status === 'accepted' && !req.result.problemSolved.some((id)=>id.toString()===problemId.toString())){
      req.result.problemSolved.push(problemId);
      await req.result.save();
    }
    
    const accepted = (status == 'accepted')
    res.status(201).json({
      accepted,
      status,
      error: accepted ? null : (errorMessage || (status === 'wrong' ? 'Wrong Answer' : 'Execution Error')),
      totalTestCases: submittedResult.testCasesTotal,
      passedTestCases: testCasesPassed,
      runtime,
      memory
    });
       
    }
    catch(err){
      res.status(500).send("Internal Server Error "+ err);
    }
}


const runCode = async(req,res)=>{
    
     // 
     try{
      const userId = req.result._id;
      const problemId = req.params.id;

      let {code,language} = req.body;

     if(!userId||!code||!problemId||!language)
       return res.status(400).send("Some field missing");

   //    Fetch the problem from database
      const problem =  await Problem.findById(problemId);
      if(!problem)
        return res.status(404).send("Problem not found");
   //    testcases(Hidden)
      if(language==='cpp')
        language='c++'

   //    Judge0 code ko submit karna hai

   const languageId = getLanguageById(language);
   if(!languageId)
     return res.status(400).send("Unsupported language");

   if(!Array.isArray(problem.visibleTestCases) || problem.visibleTestCases.length === 0)
     return res.status(400).send("No visible test cases configured for this problem");

   const submissions = problem.visibleTestCases.map((testcase)=>({
       source_code:code,
       language_id: languageId,
       stdin: testcase.input,
       expected_output: testcase.output
   }));


   const submitResult = await submitBatch(submissions);
   
   const resultToken = submitResult.map((value)=> value.token);

   const testResult = await submitToken(resultToken);

    let testCasesPassed = 0;
    let runtime = 0;
    let memory = 0;
    let status = true;
    let errorMessage = null;

    for(const test of testResult){
        if(test.status_id==3){
           testCasesPassed++;
           runtime = runtime+(parseFloat(test.time)||0);
           memory = Math.max(memory,test.memory||0);
        }else{
          status = false;
          if(!errorMessage) errorMessage = test.stderr || test.compile_output || test.status?.description || 'Wrong Answer';
        }
    }

   
  
   res.status(201).json({
    success:status,
    error: status ? null : errorMessage,
    testCases: testResult,
    passedTestCases: testCasesPassed,
    totalTestCases: testResult.length,
    runtime,
    memory
   });
      
   }
   catch(err){
     res.status(500).send("Internal Server Error "+ err);
   }
}


module.exports = {submitCode,runCode};



//     language_id: 54,
//     stdin: '2 3',
//     expected_output: '5',
//     stdout: '5',
//     status_id: 3,
//     created_at: '2025-05-12T16:47:37.239Z',
//     finished_at: '2025-05-12T16:47:37.695Z',
//     time: '0.002',
//     memory: 904,
//     stderr: null,
//     token: '611405fa-4f31-44a6-99c8-6f407bc14e73',


// User.findByIdUpdate({
// })

//const user =  User.findById(id)
// user.firstName = "Mohit";
// await user.save();