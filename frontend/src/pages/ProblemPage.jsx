import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useParams } from 'react-router';
import axiosClient from "../utils/axiosClient";
import SubmissionHistory from "./SubmissionHistory";
import ChatAi from './ChatAi';
import Editorial from './Editorial';

const findInitialCode = (startCode, language) => {
  if (!Array.isArray(startCode)) return '';
  const target = language === 'cpp' ? 'c++' : language.toLowerCase();
  return (
    startCode.find((sc) => {
      const scLang = sc.language?.toLowerCase();
      return scLang === target || scLang === language.toLowerCase();
    })?.initialCode || ''
  );
};

const getErrorMessage = (error, fallback = 'Internal server error') => {
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.error) return data.error;
  if (data?.message) return data.message;
  return error?.message || fallback;
};

const ProblemPage = () => {
  const [problem, setProblem] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [fetchingProblem, setFetchingProblem] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [submissionRefreshKey, setSubmissionRefreshKey] = useState(0);
  const [activeLeftTab, setActiveLeftTab] = useState('description');
  const [activeRightTab, setActiveRightTab] = useState('code');
  const editorRef = useRef(null);
  const selectedLanguageRef = useRef(selectedLanguage);
  const { problemId } = useParams();

  useEffect(() => {
    selectedLanguageRef.current = selectedLanguage;
  }, [selectedLanguage]);

  useEffect(() => {
    let cancelled = false;

    const fetchProblem = async () => {
      setFetchingProblem(true);
      setFetchError(null);
      setProblem(null);
      setRunResult(null);
      setSubmitResult(null);

      try {
        const response = await axiosClient.get(`/problem/problemById/${problemId}`);
        if (cancelled) return;
        const data = response.data;
        setProblem(data);
        setCode(findInitialCode(data?.startCode, selectedLanguageRef.current));
      } catch (error) {
        if (cancelled) return;
        console.error('Error fetching problem:', error);
        setProblem(null);
        setFetchError(getErrorMessage(error, 'Failed to load problem'));
      } finally {
        if (!cancelled) setFetchingProblem(false);
      }
    };

    fetchProblem();
    return () => {
      cancelled = true;
    };
  }, [problemId]);

  const handleEditorChange = (value) => {
    setCode(value || '');
  };

  const handleEditorDidMount = (editor) => {
    editorRef.current = editor;
  };

  const handleLanguageChange = (language) => {
    setSelectedLanguage(language);
    if (problem) {
      setCode(findInitialCode(problem.startCode, language));
    }
  };

  const handleRun = async () => {
    setIsRunning(true);
    setRunResult(null);

    try {
      const response = await axiosClient.post(`/submission/run/${problemId}`, {
        code,
        language: selectedLanguage
      });
      setRunResult(response.data);
    } catch (error) {
      console.error('Error running code:', error);
      setRunResult({
        success: false,
        error: getErrorMessage(error, 'Internal server error')
      });
    } finally {
      setIsRunning(false);
      setActiveRightTab('testcase');
    }
  };

  const handleSubmitCode = async () => {
    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const response = await axiosClient.post(`/submission/submit/${problemId}`, {
        code,
        language: selectedLanguage
      });
      setSubmitResult(response.data);
      setSubmissionRefreshKey((prev) => prev + 1);
    } catch (error) {
      console.error('Error submitting code:', error);
      setSubmitResult({
        accepted: false,
        error: getErrorMessage(error, 'Submission failed')
      });
    } finally {
      setIsSubmitting(false);
      setActiveRightTab('result');
    }
  };

  const getLanguageForMonaco = (lang) => {
    switch (lang) {
      case 'javascript': return 'javascript';
      case 'java': return 'java';
      case 'cpp': return 'cpp';
      default: return 'javascript';
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy': return 'text-green-500';
      case 'medium': return 'text-yellow-500';
      case 'hard': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const actionLoading = isRunning || isSubmitting;

  if (fetchingProblem) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (fetchError || !problem) {
    return (
      <div className="flex justify-center items-center min-h-screen p-6">
        <div className="alert alert-error max-w-lg shadow-lg">
          <span>{fetchError || 'Problem not found'}</span>
        </div>
      </div>
    );
  }

  const solutions = problem.referenceSolution || problem.referenceSolutin || [];

  return (
    <div className="h-screen flex bg-base-100">
      {/* Left Panel */}
      <div className="w-1/2 flex flex-col border-r border-base-300 min-h-0">
        {/* Left Tabs */}
        <div className="tabs tabs-bordered bg-base-200 px-4">
          <button
            className={`tab ${activeLeftTab === 'description' ? 'tab-active' : ''}`}
            onClick={() => setActiveLeftTab('description')}
          >
            Description
          </button>
          <button
            className={`tab ${activeLeftTab === 'editorial' ? 'tab-active' : ''}`}
            onClick={() => setActiveLeftTab('editorial')}
          >
            Editorial
          </button>
          <button
            className={`tab ${activeLeftTab === 'solutions' ? 'tab-active' : ''}`}
            onClick={() => setActiveLeftTab('solutions')}
          >
            Solutions
          </button>
          <button
            className={`tab ${activeLeftTab === 'submissions' ? 'tab-active' : ''}`}
            onClick={() => setActiveLeftTab('submissions')}
          >
            Submissions
          </button>
          <button
            className={`tab ${activeLeftTab === 'chatAI' ? 'tab-active' : ''}`}
            onClick={() => setActiveLeftTab('chatAI')}
          >
            ChatAI
          </button>
        </div>

        {/* Left Content */}
        <div
          className={`flex-1 min-h-0 p-6 ${
            activeLeftTab === 'chatAI' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'
          }`}
        >
          {activeLeftTab === 'description' && (
            <div>
              <div className="flex items-center gap-4 mb-6">
                <h1 className="text-2xl font-bold">{problem.title}</h1>
                {problem.difficulty && (
                  <div className={`badge badge-outline ${getDifficultyColor(problem.difficulty)}`}>
                    {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
                  </div>
                )}
                {problem.tags && <div className="badge badge-primary">{problem.tags}</div>}
              </div>

              <div className="prose max-w-none">
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {problem.description}
                </div>
              </div>

              <div className="mt-8">
                <h3 className="text-lg font-semibold mb-4">Examples:</h3>
                <div className="space-y-4">
                  {problem.visibleTestCases?.map((example, index) => (
                    <div key={index} className="bg-base-200 p-4 rounded-lg">
                      <h4 className="font-semibold mb-2">Example {index + 1}:</h4>
                      <div className="space-y-2 text-sm font-mono">
                        <div><strong>Input:</strong> {example.input}</div>
                        <div><strong>Output:</strong> {example.output}</div>
                        <div><strong>Explanation:</strong> {example.explanation ?? example.explaination}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeLeftTab === 'editorial' && (
            <div className="prose max-w-none">
              <h2 className="text-xl font-bold mb-4">Editorial</h2>
              <Editorial
                key={problem.secureUrl || problem._id}
                secureUrl={problem.secureUrl}
                thumbnailUrl={problem.thumbnailUrl}
                duration={problem.duration}
              />
            </div>
          )}

          {activeLeftTab === 'solutions' && (
            <div>
              <h2 className="text-xl font-bold mb-4">Solutions</h2>
              <div className="space-y-6">
                {solutions.length === 0 ? (
                  <p className="text-gray-500">Solutions will be available after you solve the problem.</p>
                ) : (
                  solutions.map((solution, index) => (
                    <div key={index} className="border border-base-300 rounded-lg">
                      <div className="bg-base-200 px-4 py-2 rounded-t-lg">
                        <h3 className="font-semibold">{problem?.title} - {solution?.language}</h3>
                      </div>
                      <div className="p-4">
                        <pre className="bg-base-300 p-4 rounded text-sm overflow-x-auto">
                          <code>{solution?.completeCode}</code>
                        </pre>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeLeftTab === 'submissions' && (
            <div>
              <h2 className="text-xl font-bold mb-4">My Submissions</h2>
              <SubmissionHistory problemId={problemId} refreshKey={submissionRefreshKey} />
            </div>
          )}

          <div
            className={activeLeftTab === 'chatAI' ? 'flex flex-col flex-1 min-h-0' : 'hidden'}
          >
            <h2 className="text-xl font-bold mb-4 shrink-0">CHAT with AI</h2>
            <ChatAi
              key={problem._id}
              problem={problem}
              code={code}
              language={selectedLanguage}
            />
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-1/2 flex flex-col min-h-0">
        {/* Right Tabs */}
        <div className="tabs tabs-bordered bg-base-200 px-4">
          <button
            className={`tab ${activeRightTab === 'code' ? 'tab-active' : ''}`}
            onClick={() => setActiveRightTab('code')}
          >
            Code
          </button>
          <button
            className={`tab ${activeRightTab === 'testcase' ? 'tab-active' : ''}`}
            onClick={() => setActiveRightTab('testcase')}
          >
            Testcase
          </button>
          <button
            className={`tab ${activeRightTab === 'result' ? 'tab-active' : ''}`}
            onClick={() => setActiveRightTab('result')}
          >
            Result
          </button>
        </div>

        {/* Right Content */}
        <div className="flex-1 flex flex-col min-h-0">
          {activeRightTab === 'code' && (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Language Selector */}
              <div className="flex justify-between items-center p-4 border-b border-base-300">
                <div className="flex gap-2">
                  {['javascript', 'java', 'cpp'].map((lang) => (
                    <button
                      key={lang}
                      className={`btn btn-sm ${selectedLanguage === lang ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => handleLanguageChange(lang)}
                    >
                      {lang === 'cpp' ? 'C++' : lang === 'javascript' ? 'JavaScript' : 'Java'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Monaco Editor */}
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  language={getLanguageForMonaco(selectedLanguage)}
                  value={code}
                  onChange={handleEditorChange}
                  onMount={handleEditorDidMount}
                  theme="vs-dark"
                  options={{
                    fontSize: 14,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    insertSpaces: true,
                    wordWrap: 'on',
                    lineNumbers: 'on',
                    glyphMargin: false,
                    folding: true,
                    lineDecorationsWidth: 10,
                    lineNumbersMinChars: 3,
                    renderLineHighlight: 'line',
                    selectOnLineNumbers: true,
                    roundedSelection: false,
                    readOnly: false,
                    cursorStyle: 'line',
                    mouseWheelZoom: true,
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div className="p-4 border-t border-base-300 flex justify-between">
                <div className="flex gap-2">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setActiveRightTab('testcase')}
                  >
                    Console
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={handleRun}
                    disabled={actionLoading}
                  >
                    {isRunning && <span className="loading loading-spinner loading-xs"></span>}
                    Run
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleSubmitCode}
                    disabled={actionLoading}
                  >
                    {isSubmitting && <span className="loading loading-spinner loading-xs"></span>}
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeRightTab === 'testcase' && (
            <div className="flex-1 p-4 overflow-y-auto">
              <h3 className="font-semibold mb-4">Test Results</h3>
              {runResult ? (
                <div className={`alert ${runResult.success ? 'alert-success' : 'alert-error'} mb-4`}>
                  <div className="w-full">
                    {runResult.success ? (
                      <div>
                        <h4 className="font-bold">✅ All test cases passed!</h4>
                        <p className="text-sm mt-2">Runtime: {runResult.runtime ?? 0} sec</p>
                        <p className="text-sm">Memory: {runResult.memory ?? 0} KB</p>

                        <div className="mt-4 space-y-2">
                          {runResult.testCases?.map((tc, i) => (
                            <div key={i} className="bg-base-100 text-base-content p-3 rounded text-xs">
                              <div className="font-mono">
                                <div><strong>Input:</strong> {tc.stdin}</div>
                                <div><strong>Expected:</strong> {tc.expected_output}</div>
                                <div><strong>Output:</strong> {tc.stdout}</div>
                                <div className="text-green-600">✓ Passed</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <h4 className="font-bold whitespace-pre-wrap">❌ {runResult.error || 'Error'}</h4>
                        {runResult.passedTestCases != null && runResult.totalTestCases != null && (
                          <p className="text-sm mt-1">
                            Passed: {runResult.passedTestCases}/{runResult.totalTestCases}
                          </p>
                        )}
                        {Array.isArray(runResult.testCases) && runResult.testCases.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {runResult.testCases.map((tc, i) => (
                              <div key={i} className="bg-base-100 text-base-content p-3 rounded text-xs">
                                <div className="font-mono space-y-1">
                                  <div><strong>Input:</strong> {tc.stdin}</div>
                                  <div><strong>Expected:</strong> {tc.expected_output}</div>
                                  <div><strong>Output:</strong> {tc.stdout}</div>
                                  {(tc.stderr || tc.compile_output) && (
                                    <div className="text-red-500 whitespace-pre-wrap">
                                      <strong>Error:</strong> {tc.stderr || tc.compile_output}
                                    </div>
                                  )}
                                  <div className={tc.status_id == 3 ? 'text-green-600' : 'text-red-600'}>
                                    {tc.status_id == 3 ? '✓ Passed' : '✗ Failed'}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-gray-500">
                  Click "Run" to test your code with the example test cases.
                </div>
              )}
            </div>
          )}

          {activeRightTab === 'result' && (
            <div className="flex-1 p-4 overflow-y-auto">
              <h3 className="font-semibold mb-4">Submission Result</h3>
              {submitResult ? (
                <div className={`alert ${submitResult.accepted ? 'alert-success' : 'alert-error'}`}>
                  <div>
                    {submitResult.accepted ? (
                      <div>
                        <h4 className="font-bold text-lg">🎉 Accepted</h4>
                        <div className="mt-4 space-y-2">
                          <p>Test Cases Passed: {submitResult.passedTestCases ?? 0}/{submitResult.totalTestCases ?? 0}</p>
                          <p>Runtime: {submitResult.runtime ?? 0} sec</p>
                          <p>Memory: {submitResult.memory ?? 0} KB</p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <h4 className="font-bold text-lg whitespace-pre-wrap">❌ {submitResult.error || 'Submission Failed'}</h4>
                        {submitResult.passedTestCases != null && submitResult.totalTestCases != null && (
                          <div className="mt-4 space-y-2">
                            <p>Test Cases Passed: {submitResult.passedTestCases}/{submitResult.totalTestCases}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-gray-500">
                  Click "Submit" to submit your solution for evaluation.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProblemPage;