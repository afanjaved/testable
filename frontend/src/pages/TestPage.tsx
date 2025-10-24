import React, { useState, useEffect } from 'react';
import axios from 'axios';


const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';

interface Question {
  id: string;
  applicant_id: string;
  job_role_id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'written' | 'coding';
  weight: number;
  meta_data?: any;
  created_at: string;
  options?: QuestionOption[];
}

interface QuestionOption {
  id: string;
  option_text: string;
  option_order: number;
}

interface Answer {
  question_id: string;
  answer_text?: string;
  selected_option_id?: string;
}

interface TestSubmission {
  applicant_id: string;
  answers: Answer[];
}

export const TestPage: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(3600); // 1 hour in seconds
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [applicantId, setApplicantId] = useState<string>('');

  useEffect(() => {
    // Get applicant ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('applicantId');
    
    if (id) {
      setApplicantId(id);
      loadQuestions(id);
    } else {
      setError('No applicant ID provided in URL');
      setLoading(false);
    }
    
    // Timer countdown
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 0) {
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const loadQuestions = async (applicantId: string) => {
    try {
      setLoading(true);
      setError(null);
      console.log(applicantId);
      
      
      const response = await axios.get(`${API_BASE_URL}/api/questions/applicant/${applicantId}`);
      setQuestions(response.data);
    } catch (error: any) {
      console.error('Error loading questions:', error);
      setError(error.response?.data?.detail || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmitTest = async () => {
    if (submitted) return;
    
    setSubmitting(true);
    try {
      // Prepare answers for submission
      const answersArray: Answer[] = Object.entries(answers).map(([questionId, answerText]) => ({
        question_id: questionId,
        answer_text: answerText
      }));

      // Submit answers
      await axios.post(`${API_BASE_URL}/api/test/submit-answers`, {
        applicant_id: applicantId,
        answers: answersArray
      });

      // Evaluate test
      await axios.post(`${API_BASE_URL}/api/test/evaluate/${applicantId}`);

      setSubmitted(true);
      alert('Test submitted successfully! Your answers have been evaluated.');
    } catch (error: any) {
      console.error('Error submitting test:', error);
      alert(error.response?.data?.detail || 'Failed to submit test');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading test questions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-lg font-semibold mb-2">Error</div>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-600 text-lg font-semibold mb-2">No Questions Available</div>
          <p className="text-gray-500">No test questions found for this applicant.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-green-600 text-lg font-semibold mb-2">Test Submitted Successfully!</div>
          <p className="text-gray-600">Your answers have been submitted and evaluated.</p>
          <p className="text-sm text-gray-500 mt-2">You can close this window now.</p>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Timer and Progress */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="text-sm font-medium text-gray-700">Time Remaining:</div>
              <div className={`text-lg font-bold ${timeRemaining < 300 ? 'text-red-600' : 'text-gray-900'}`}>
                {formatTime(timeRemaining)}
              </div>
            </div>
            <div className="text-sm text-gray-600">
              {Math.round(progress)}% Complete
            </div>
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Question */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="mb-6">
            <div className="flex items-center space-x-3 mb-4">
              <span className="text-2xl">
                {currentQuestion.question_type === 'multiple_choice' ? '🔘' : 
                 currentQuestion.question_type === 'written' ? '✍️' : '💻'}
              </span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                currentQuestion.question_type === 'multiple_choice' ? 'bg-blue-100 text-blue-800' :
                currentQuestion.question_type === 'written' ? 'bg-green-100 text-green-800' :
                'bg-purple-100 text-purple-800'
              }`}>
                {currentQuestion.question_type.replace('_', ' ').toUpperCase()}
              </span>
              <span className="text-sm text-gray-500">
                {currentQuestion.weight} points
              </span>
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {currentQuestion.question_text}
            </h3>
            
            {currentQuestion.question_type === 'multiple_choice' && currentQuestion.options && (
              <div className="space-y-3">
                {currentQuestion.options
                  .sort((a, b) => a.option_order - b.option_order)
                  .map((option, optionIndex) => (
                  <label key={option.id} className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      value={option.id}
                      checked={answers[currentQuestion.id] === option.id}
                      onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                    />
                    <span className="ml-3 text-sm text-gray-700">{option.option_text}</span>
                  </label>
                ))}
              </div>
            )}
            
            {(currentQuestion.question_type === 'written' || currentQuestion.question_type === 'coding') && (
              <textarea
                value={answers[currentQuestion.id] || ''}
                onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                rows={8}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                placeholder={`Type your ${currentQuestion.question_type === 'coding' ? 'code' : 'answer'} here...`}
              />
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <button
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>
            
            <div className="flex space-x-2">
              {currentQuestionIndex === questions.length - 1 ? (
                <button
                  onClick={handleSubmitTest}
                  disabled={submitting}
                  className="px-6 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Test'}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 cursor-pointer"
                >
                  Next
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Navigation */}
        <div className="mt-6 bg-white rounded-lg shadow p-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Question Navigation</h4>
          <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestionIndex(index)}
                className={`p-2 text-xs rounded-md border ${
                  index === currentQuestionIndex
                    ? 'bg-blue-600 text-white border-blue-600'
                    : answers[questions[index].id]
                    ? 'bg-green-100 text-green-800 border-green-200'
                    : 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200'
                } cursor-pointer`}
              >
                {index + 1}
              </button>
            ))}
          </div>
          <div className="mt-3 text-xs text-gray-500">
            <span className="inline-block w-3 h-3 bg-blue-600 rounded mr-2"></span> Current
            <span className="inline-block w-3 h-3 bg-green-100 border border-green-200 rounded mr-2 ml-4"></span> Answered
            <span className="inline-block w-3 h-3 bg-gray-100 border border-gray-200 rounded mr-2 ml-4"></span> Not Answered
          </div>
        </div>
      </div>
    </div>
  );
};
