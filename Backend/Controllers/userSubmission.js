const Problem = require("../Models/problem");
const Submission = require("../Models/submission");
const User = require("../Models/user");
const { getLanguageById, submitBatch, submitToken } = require("../utils/problemUtility");

const submitCode = async (req, res) => {
  try {
    // Bug Fix: req.result -> req.user
    const userId = req.user._id;
    const problemId = req.params.id;
    const { code, language } = req.body;

    if (!userId || !code || !problemId || !language) {
      return res.status(400).json({ success: false, message: "Required fields are missing" });
    }

    // Fetch the problem from database
    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ success: false, message: "Problem not found" });
    }

    if (!problem.hiddenTestCases || problem.hiddenTestCases.length === 0) {
      return res.status(400).json({ success: false, message: "Problem has no hidden test cases configured" });
    }

    // Create the initial submission record
    const submittedResult = await Submission.create({
      userId,
      problemId,
      code,
      language,
      status: 'pending',
      testCasesTotal: problem.hiddenTestCases.length
    });

    // Submit batch to Judge0
    const languageId = getLanguageById(language);
    const submissions = problem.hiddenTestCases.map((testcase) => ({
      source_code: code,
      language_id: languageId,
      stdin: testcase.input,
      expected_output: testcase.output
    }));

    const submitResult = await submitBatch(submissions);
    const resultToken = submitResult.map((value) => value.token);
    const testResult = await submitToken(resultToken);

    // Process results
    let testCasesPassed = 0;
    let runtime = 0;
    let memory = 0;
    let status = 'accepted';
    let errorMessage = null;

    for (const test of testResult) {
      const timeVal = parseFloat(test.time) || 0;
      runtime += timeVal * 1000; // Convert to milliseconds
      memory = Math.max(memory, test.memory || 0);

      if (test.status_id === 3) {
        testCasesPassed++;
      } else {
        // Mark failed if any test case is not Accepted (3)
        if (status === 'accepted') {
          if (test.status_id === 4) {
            status = 'wrong';
            errorMessage = `Wrong Answer. Test case failed.`;
          } else {
            status = 'error';
            errorMessage = test.stderr || test.compile_output || `Execution Error (status_id: ${test.status_id})`;
          }
        }
      }
    }

    // Store the processed result in database
    submittedResult.status = status;
    submittedResult.testCasesPassed = testCasesPassed;
    submittedResult.errorMessage = errorMessage || '';
    submittedResult.runtime = Math.round(runtime);
    submittedResult.memory = memory;

    await submittedResult.save();

    // Update user's problemSolved list if and only if the submission is accepted
    if (status === 'accepted') {
      const user = await User.findById(userId);
      if (user) {
        // Avoid inserting duplicates
        if (!user.problemSolved.includes(problemId)) {
          user.problemSolved.push(problemId);
          await user.save();
        }
      }
    }

    res.status(201).json(submittedResult);
  } catch (err) {
    res.status(500).json({ success: false, message: "Internal Server Error: " + err.message });
  }
};

const runCode = async (req, res) => {
  try {
    const userId = req.user._id;
    const problemId = req.params.id;
    const { code, language } = req.body;

    if (!userId || !code || !problemId || !language) {
      return res.status(400).json({ success: false, message: "Required fields are missing" });
    }

    // Fetch the problem from database
    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ success: false, message: "Problem not found" });
    }

    if (!problem.visibleTestCases || problem.visibleTestCases.length === 0) {
      return res.status(400).json({ success: false, message: "Problem has no visible test cases configured" });
    }

    // Submit visible test cases to Judge0
    const languageId = getLanguageById(language);
    const submissions = problem.visibleTestCases.map((testcase) => ({
      source_code: code,
      language_id: languageId,
      stdin: testcase.input,
      expected_output: testcase.output
    }));

    const submitResult = await submitBatch(submissions);
    const resultToken = submitResult.map((value) => value.token);
    const testResult = await submitToken(resultToken);

    res.status(201).json(testResult);
  } catch (err) {
    res.status(500).json({ success: false, message: "Internal Server Error: " + err.message });
  }
};

module.exports = {
  submitCode,
  runCode
};