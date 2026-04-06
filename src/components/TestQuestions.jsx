import test from "../entities/test.jsx";
import scoreAPI from "../entities/score.jsx";
import { useParams, useNavigate } from "react-router-dom";
import React, { useEffect, useState, useRef, useCallback } from "react";
import {
   FiClock, FiCheckCircle, FiXCircle, FiAlertCircle,
   FiArrowLeft, FiArrowRight, FiCheck, FiX, FiMenu, FiActivity
} from "react-icons/fi";
import { MdFlag } from "react-icons/md";

const GOLD = '#D4AF37';
const DARK = '#1A0501';
const CREAM = '#FAEEEB';

const TestQuestions = () => {
   const [questions, setQuestions] = useState([]);
   const [userAnswers, setUserAnswers] = useState({});
   const [correctAnswers, setCorrectAnswers] = useState({});
   const [reviewedQuestions, setReviewedQuestions] = useState({});
   const [currentIndex, setCurrentIndex] = useState(0);
   const [score, setScore] = useState(null);
   const [loading, setLoading] = useState(true);
   const [examMeta, setExamMeta] = useState(null);
   const [remainingSeconds, setRemainingSeconds] = useState(null);
   const [totalSeconds, setTotalSeconds] = useState(null);  // for progress bar
   const [timerExpired, setTimerExpired] = useState(false);
   const [startedAt, setStartedAt] = useState(null);
   const [showSidebar, setShowSidebar] = useState(false);
   const [isSubmitting, setIsSubmitting] = useState(false);
   const [isResumed, setIsResumed] = useState(false);

   // Refs to avoid stale closures in timer callbacks
   const submitTestRef = useRef(null);
   const userAnswersRef = useRef({});
   const questionsRef = useRef([]);
   const examMetaRef = useRef(null);
   const startedAtRef = useRef(null);

   const { testId } = useParams();
   const student_id = localStorage.getItem("id");
   const navigate = useNavigate();

   const getStorageKey = (suffix) => `test_${testId}_${student_id}_${suffix}`;

   const checkIfSubmitted = async () => {
      try {
         const submittedFlag = localStorage.getItem(getStorageKey('submitted'));
         if (submittedFlag === 'true') {
            await fetchSubmittedResults();
            return true;
         }
         return false;
      } catch (err) {
         return false;
      }
   };

   const fetchSubmittedResults = async () => {
      try {
         setLoading(true);
         const res = await test.getQuestionsByTestId(testId);
         if (!res || !res.questions) {
            navigate('/student-dashboard');
            return;
         }
         setExamMeta(res);
         setQuestions(res.questions);
         const savedAnswers = localStorage.getItem(getStorageKey('answers'));
         if (savedAnswers) {
            const answers = JSON.parse(savedAnswers);
            setUserAnswers(answers);
            let result = 0;
            res.questions.forEach((q) => {
               if (answers[q.id] === q.answer) result++;
            });
            setScore(result);
         } else {
            navigate('/student-dashboard');
         }
      } catch (err) {
         navigate('/student-dashboard');
      } finally {
         setLoading(false);
      }
   };

   const loadSavedState = () => {
      try {
         const savedAnswers = localStorage.getItem(getStorageKey('answers'));
         const savedReviewed = localStorage.getItem(getStorageKey('reviewed'));
         const savedStartTime = localStorage.getItem(getStorageKey('startTime'));
         const savedCurrentIndex = localStorage.getItem(getStorageKey('currentIndex'));

         let hasState = false;
         if (savedAnswers) { setUserAnswers(JSON.parse(savedAnswers)); hasState = true; }
         if (savedReviewed) setReviewedQuestions(JSON.parse(savedReviewed));
         if (savedCurrentIndex) setCurrentIndex(parseInt(savedCurrentIndex));
         if (hasState && savedStartTime) setIsResumed(true);

         return savedStartTime ? new Date(savedStartTime) : null;
      } catch (err) { return null; }
   };

   const saveState = () => {
      try {
         localStorage.setItem(getStorageKey('answers'), JSON.stringify(userAnswers));
         localStorage.setItem(getStorageKey('reviewed'), JSON.stringify(reviewedQuestions));
         localStorage.setItem(getStorageKey('currentIndex'), currentIndex.toString());
      } catch (err) { }
   };

   const clearTestState = () => {
      try {
         localStorage.removeItem(getStorageKey('reviewed'));
         localStorage.removeItem(getStorageKey('startTime'));
         localStorage.removeItem(getStorageKey('currentIndex'));
         localStorage.setItem(getStorageKey('submitted'), 'true');
      } catch (err) { }
   };

   const startTest = async () => {
      try {
         setLoading(true);
         const alreadySubmitted = await checkIfSubmitted();
         if (alreadySubmitted) return;

         const res = await test.getQuestionsByTestId(testId);
         if (!res || !res.questions) { setQuestions([]); return; }

         setExamMeta(res);
         setQuestions(res.questions);
         questionsRef.current = res.questions;
         examMetaRef.current = res;

         const map = {};
         res.questions.forEach((q) => { if (q && q.id) map[q.id] = q.answer; });
         setCorrectAnswers(map);

         const savedStartTime = loadSavedState();
         let actualStartTime = savedStartTime || new Date();
         if (!savedStartTime) localStorage.setItem(getStorageKey('startTime'), actualStartTime.toISOString());

         setStartedAt(actualStartTime);
         startedAtRef.current = actualStartTime;
         handleExamTiming(res, actualStartTime);
      } catch (err) {
      } finally { setLoading(false); }
   };

   const handleExamTiming = (exam, startTime) => {
      if (exam.exam_type === "UNTIMED") return;
      if (exam.exam_type === "TIMED") {
         const total = (exam.duration_minutes || 0) * 60;
         const now = new Date();
         const elapsedSeconds = Math.floor((now - startTime) / 1000);
         const remaining = Math.max(0, total - elapsedSeconds);

         setTotalSeconds(total);
         setRemainingSeconds(remaining);
         if (remaining <= 0) {
            setTimerExpired(true);
            setTimeout(() => submitTestRef.current && submitTestRef.current(true), 100);
         }
      }
   };

   useEffect(() => {
      if (!loading && questions.length > 0) {
         userAnswersRef.current = userAnswers;
         saveState();
      }
   }, [userAnswers, reviewedQuestions, currentIndex]);

   useEffect(() => {
      if (remainingSeconds === null) return;
      if (remainingSeconds <= 0) {
         setTimerExpired(true);
         // Use ref to avoid stale closure — always calls latest submitTest
         if (submitTestRef.current) submitTestRef.current(true);
         return;
      }
      const interval = setInterval(() => {
         setRemainingSeconds(prev => {
            if (prev - 1 <= 0) {
               clearInterval(interval);
               setTimerExpired(true);
               // Auto-submit via ref
               setTimeout(() => submitTestRef.current && submitTestRef.current(true), 50);
               return 0;
            }
            return prev - 1;
         });
      }, 1000);
      return () => clearInterval(interval);
   }, [remainingSeconds]);

   useEffect(() => { startTest(); }, [testId]);

   useEffect(() => {
      if (score !== null) return;
      const preventBack = () => {
         window.history.pushState(null, null, window.location.href);
         alert("Test in progress. Please complete and submit your test.");
      };
      window.history.pushState(null, null, window.location.href);
      window.addEventListener("popstate", preventBack);
      const preventReload = (e) => { e.preventDefault(); e.returnValue = ""; };
      window.addEventListener("beforeunload", preventReload);

      const preventScreenshot = (e) => {
         if (e.key === 'PrintScreen' || e.keyCode === 44 || (e.ctrlKey && e.shiftKey && e.key === 'S') || (e.key === 'Meta' && e.shiftKey && e.key === 'S') || (e.ctrlKey && e.key === 'p')) {
            e.preventDefault(); alert('Screenshots/Printing disabled.'); return false;
         }
      };
      const preventContextMenu = (e) => { e.preventDefault(); return false; };

      document.addEventListener('keyup', preventScreenshot);
      document.addEventListener('keydown', preventScreenshot);
      document.addEventListener('contextmenu', preventContextMenu);
      document.body.style.userSelect = 'none';
      document.body.style.webkitUserSelect = 'none';

      return () => {
         window.removeEventListener("popstate", preventBack);
         window.removeEventListener("beforeunload", preventReload);
         document.removeEventListener('keyup', preventScreenshot);
         document.removeEventListener('keydown', preventScreenshot);
         document.removeEventListener('contextmenu', preventContextMenu);
         document.body.style.userSelect = '';
         document.body.style.webkitUserSelect = '';
      };
   }, [score]);

   const isFillBlankType = (qType, qOptions) => {
      if (!qType && (!qOptions || qOptions.length === 0)) return true;
      const t = (qType || "").toLowerCase();
      if (t.includes('fill') || t.includes('blank') || t === 'fitb') return true;
      if (t !== 'tf' && t !== 'true_false' && (!qOptions || qOptions.length === 0)) return true;
      return false;
   };

   const handleAnswerChange = (qid, choice) => { setUserAnswers(prev => ({ ...prev, [qid]: choice })); };
   const toggleReview = (qid) => { setReviewedQuestions(prev => ({ ...prev, [qid]: !prev[qid] })); };

   const submitTest = useCallback(async (autoSubmit = false) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
         // Use ref values to always get the latest answers/questions at call time
         const currentAnswers = userAnswersRef.current;
         const currentQuestions = questionsRef.current.length > 0 ? questionsRef.current : questions;
         const currentMeta = examMetaRef.current || examMeta;
         const currentStartedAt = startedAtRef.current || startedAt;

         let result = 0;
         const correctMap = {};
         currentQuestions.forEach((q) => { if (q && q.id) correctMap[q.id] = q.answer; });
         setCorrectAnswers(correctMap);
         currentQuestions.forEach((q) => {
            const userAns = currentAnswers[q.id];
            const correctAns = correctMap[q.id];
            if (isFillBlankType(q.question_type, q.options)) {
               if ((userAns || '').trim().toLowerCase() === (correctAns || '').trim().toLowerCase()) result++;
            } else {
               if (userAns === correctAns) result++;
            }
         });
         setScore(result);
         // Also sync state answers for review display
         if (Object.keys(currentAnswers).length > 0) setUserAnswers(currentAnswers);

         await scoreAPI.postScore({
            test_set_id: currentMeta?.test_set_id,
            student_id,
            score: result,
            total_questions: currentQuestions.length,
            started_at: currentStartedAt,
            submitted_at: new Date(),
            answers: currentAnswers,
         });

         clearTestState();
      } catch (error) {
         alert('Failed to submit test. Please try again.');
      } finally {
         setIsSubmitting(false);
      }
   }, [isSubmitting, questions, examMeta, startedAt, student_id]);

   // Keep ref in sync so timer callbacks always call latest version
   useEffect(() => { submitTestRef.current = submitTest; }, [submitTest]);
   // Keep answers ref in sync
   useEffect(() => { userAnswersRef.current = userAnswers; }, [userAnswers]);
   // Keep questions ref in sync
   useEffect(() => { questionsRef.current = questions; }, [questions]);
   // Keep examMeta ref in sync
   useEffect(() => { examMetaRef.current = examMeta; }, [examMeta]);
   // Keep startedAt ref in sync
   useEffect(() => { startedAtRef.current = startedAt; }, [startedAt]);

   const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, "0")}`;
   };

   if (loading) {
      return (
         <div className="min-h-screen flex items-center justify-center bg-[#FBF7F5]">
            <style>{`
          @keyframes spin3d { from { transform: rotate3d(1,1,0,0deg); } to { transform: rotate3d(1,1,0,360deg); } }
          .loader { width: 48px; height: 48px; border-radius: 50%; border: 3px solid rgba(26,5,1,0.1); border-top-color: #D4AF37; animation: spin3d 1s linear infinite; }
        `}</style>
            <div className="text-center">
               <div className="loader mx-auto mb-4" />
               <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1A0501]/40">Loading Assessment...</p>
            </div>
         </div>
      );
   }

   if (timerExpired && score === null) {
      return (
         <div className="min-h-screen flex items-center justify-center p-6 bg-[#FBF7F5]" style={{ fontFamily: "'Inter', sans-serif" }}>
            <div className="max-w-md w-full bg-white rounded-3xl border border-black/5 shadow-2xl p-8 text-center anim-slide-up">
               <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-100">
                  <FiClock size={28} className="text-red-500" />
               </div>
               <h2 className="text-2xl font-black text-[#1A0501] mb-2 uppercase tracking-tight">Time's Up!</h2>
               <p className="text-[10px] font-bold text-black/40 mb-8 uppercase tracking-widest">Test Auto-Submitted</p>
               <div className="p-4 bg-[#FAEEEB] rounded-2xl border border-[#D4AF37]/20 flex items-center justify-center gap-3">
                  <FiActivity size={14} className="text-[#D4AF37] animate-spin" />
                  <p className="text-[9px] font-black uppercase tracking-widest text-[#1A0501]">Processing Results...</p>
               </div>
            </div>
         </div>
      );
   }

   if (score !== null) {
      const percentage = Math.round((score / questions.length) * 100);
      const passed = score >= (examMeta?.pass_threshold || 5);

      return (
         <div className="min-h-screen p-8 bg-[#FBF7F5]" style={{ fontFamily: "'Inter', sans-serif" }}>
            <style>{`.anim-fade-in { animation: fadeIn 0.4s ease forwards; } @keyframes fadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }`}</style>
            <div className="max-w-4xl mx-auto anim-fade-in">

               <div className="bg-white rounded-[2rem] border border-black/5 shadow-2xl overflow-hidden mb-8">
                  <div className="p-10 text-center relative overflow-hidden">
                     <div className="absolute inset-0 opacity-5" style={{ background: `radial-gradient(circle at 50% -20%, ${passed ? '#10b981' : '#ef4444'}, transparent)` }} />

                     <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl ${passed ? 'bg-[#1A0501] text-[#D4AF37]' : 'bg-[#FAEEEB] text-red-500'}`}>
                        {passed ? <FiCheckCircle size={36} /> : <FiXCircle size={36} />}
                     </div>
                     <h2 className="text-3xl font-black text-[#1A0501] mb-2 tracking-tight uppercase">{passed ? 'Assessment Passed' : 'Assessment Failed'}</h2>
                     <p className="text-[11px] font-black uppercase tracking-widest text-black/30 mb-10">{examMeta?.test_title}</p>

                     <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
                        <div className="bg-[#FAEEEB]/50 border border-black/5 rounded-2xl p-5">
                           <p className="text-[9px] font-black uppercase tracking-[0.2em] text-black/40 mb-2">Final Score</p>
                           <p className="text-3xl font-black text-[#1A0501]">{score}<span className="text-base text-black/30">/{questions.length}</span></p>
                        </div>
                        <div className="bg-[#FAEEEB]/50 border border-black/5 rounded-2xl p-5">
                           <p className="text-[9px] font-black uppercase tracking-[0.2em] text-black/40 mb-2">Accuracy</p>
                           <p className="text-3xl font-black text-[#1A0501]">{percentage}%</p>
                        </div>
                        <div className={`border rounded-2xl p-5 ${passed ? 'bg-[#10b981]/10 border-[#10b981]/20' : 'bg-red-50 border-red-100'}`}>
                           <p className="text-[9px] font-black uppercase tracking-[0.2em] text-black/40 mb-2">Status</p>
                           <p className={`text-3xl font-black uppercase tracking-tight ${passed ? 'text-[#10b981]' : 'text-red-500'}`}>{passed ? 'PASS' : 'FAIL'}</p>
                        </div>
                     </div>

                     <button
                        onClick={() => window.location.replace('/student-dashboard')}
                        className="mt-10 px-8 py-3.5 bg-[#1A0501] text-[#D4AF37] rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl cursor-pointer relative z-50"
                     >
                        Return to Dashboard
                     </button>

                  </div>
               </div>

               <div className="space-y-6">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#1A0501] pl-4 border-l-4 border-[#D4AF37]">Detailed Review</h3>
                  {questions.map((q, idx) => {
                     const objAns = userAnswers[q.id];
                     const isFillBlank = isFillBlankType(q.question_type, q.options);
                     const correct = isFillBlank
                        ? (objAns || "").trim().toLowerCase() === (q.answer || "").trim().toLowerCase()
                        : objAns === q.answer;

                     return (
                        <div key={q.id} className="bg-white rounded-3xl border border-black/5 shadow-sm p-6 lg:p-8 relative overflow-hidden">
                           <div className={`absolute left-0 top-0 bottom-0 w-1 ${correct ? 'bg-[#10b981]' : 'bg-red-500'}`} />
                           <div className="flex items-start gap-5 mb-6">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-black ${correct ? 'bg-[#10b981] text-white shadow-lg shadow-[#10b981]/20' : 'bg-red-50 text-red-500'}`}>
                                 Q{idx + 1}
                              </div>
                              <div className="flex-1 pt-2">
                                 <h4 className="text-sm font-bold text-[#1A0501] leading-relaxed mb-4">{q.question_text}</h4>
                                 <div className="space-y-2">
                                    {q.options?.length > 0 && q.options.map(opt => {
                                       const isCorrectOpt = opt.key === q.answer;
                                       const isChosenOpt = objAns === opt.key;
                                       let stClass = "bg-[#FAEEEB]/30 border-transparent text-[#1A0501]/60";
                                       let Icon = null;

                                       if (isCorrectOpt) {
                                          stClass = "bg-[#10b981]/10 border-[#10b981]/30 text-[#059669] font-bold";
                                          Icon = <FiCheck className="text-[#10b981]" />;
                                       } else if (isChosenOpt) {
                                          stClass = "bg-red-50 border-red-200 text-red-600 font-bold";
                                          Icon = <FiX className="text-red-500" />;
                                       }

                                       return (
                                          <div key={opt.option_id} className={`p-4 rounded-2xl border flex items-center gap-3 transition-all ${stClass}`}>
                                             <div className="w-5 flex justify-center">{Icon}</div>
                                             <span className="text-xs"><strong>{opt.key})</strong> {opt.value}</span>
                                          </div>
                                       );
                                    })}

                                    {q.question_type === "tf" && ["True", "False"].map(val => {
                                       const isCorrectOpt = q.answer === val;
                                       const isChosenOpt = objAns === val;
                                       let stClass = "bg-[#FAEEEB]/30 border-transparent text-[#1A0501]/60";
                                       let Icon = null;

                                       if (isCorrectOpt) {
                                          stClass = "bg-[#10b981]/10 border-[#10b981]/30 text-[#059669] font-bold";
                                          Icon = <FiCheck className="text-[#10b981]" />;
                                       } else if (isChosenOpt) {
                                          stClass = "bg-red-50 border-red-200 text-red-600 font-bold";
                                          Icon = <FiX className="text-red-500" />;
                                       }

                                       return (
                                          <div key={val} className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${stClass}`}>
                                             <div className="w-5 flex justify-center">{Icon}</div>
                                             <span className="text-xs">{val}</span>
                                          </div>
                                       );
                                    })}

                                    {isFillBlank && (
                                       <div className="space-y-3 mt-2">
                                          <div className={`p-4 rounded-2xl border flex items-center gap-3 ${correct ? 'bg-[#10b981]/10 border-[#10b981]/30' : 'bg-red-50 border-red-200'}`}>
                                             <div className="w-5 flex justify-center">
                                                {correct ? <FiCheck className="text-[#10b981]" /> : <FiX className="text-red-500" />}
                                             </div>
                                             <div>
                                                <p className="text-[9px] font-black uppercase tracking-widest text-black/40 mb-1">Your Answer</p>
                                                <p className={`text-xs font-bold ${correct ? 'text-[#059669]' : 'text-red-600'}`}>{objAns || <span className="italic text-black/30">No answer given</span>}</p>
                                             </div>
                                          </div>
                                          {!correct && (
                                             <div className="p-4 rounded-2xl border bg-[#10b981]/10 border-[#10b981]/30 flex items-center gap-3">
                                                <div className="w-5 flex justify-center"><FiCheck className="text-[#10b981]" /></div>
                                                <div>
                                                   <p className="text-[9px] font-black uppercase tracking-widest text-black/40 mb-1">Correct Answer</p>
                                                   <p className="text-xs font-bold text-[#059669]">{q.answer}</p>
                                                </div>
                                             </div>
                                          )}
                                       </div>
                                    )}
                                 </div>
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>
            </div>
         </div>
      );
   }

   const answeredCount = Object.keys(userAnswers).length;
   const reviewedCount = Object.keys(reviewedQuestions).filter(k => reviewedQuestions[k]).length;
   const progressPercent = ((currentIndex) / (questions.length || 1)) * 100;
   const q = questions.length > 0 ? questions[currentIndex] : null;

   return (
      <div className="h-screen w-screen flex bg-[#FBF7F5] overflow-hidden" style={{ fontFamily: "'Inter', sans-serif" }}>

         <aside className={`flex flex-col bg-[#1A0501] transition-all duration-300 ${showSidebar ? 'w-72' : 'w-0 opacity-0'} overflow-hidden relative z-20`}>
            <div className="p-6 border-b border-white/5">
               <h3 className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37] mb-6 pt-2">Question Grid</h3>
               <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest text-white/50"><div className="w-2 h-2 rounded-full bg-[#D4AF37]" /> Answered ({answeredCount})</div>
                  <div className="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest text-white/50"><div className="w-2 h-2 rounded-full bg-white/10" /> Pending ({questions.length - answeredCount})</div>
                  <div className="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest text-white/50"><div className="w-2 h-2 rounded-full bg-[#10b981]" /> Reviewing ({reviewedCount})</div>
               </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
               <div className="grid grid-cols-4 gap-2.5">
                  {questions.map((question, idx) => {
                     let bg = "bg-white/5 text-white/40 hover:bg-white/10 border-transparent";
                     if (userAnswers[question.id]) bg = "bg-[#D4AF37] text-[#1A0501] border-[#D4AF37] font-black shadow-lg";
                     if (reviewedQuestions[question.id]) bg = "bg-[#10b981] text-white border-[#10b981] shadow-lg font-black";

                     const isActive = currentIndex === idx;

                     return (
                        <button key={question.id} onClick={() => setCurrentIndex(idx)}
                           className={`w-full aspect-square rounded-xl border flex items-center justify-center text-[10px] font-bold transition-all ${bg} ${isActive ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1A0501] scale-110 z-10' : ''}`}>
                           {idx + 1}
                        </button>
                     );
                  })}
               </div>
            </div>
         </aside>

         <main className="flex-1 flex flex-col relative z-10 overflow-hidden">

            <header className="px-6 lg:px-10 py-5 flex items-center justify-between border-b border-black/5 bg-white">
               <div className="flex items-center gap-4">
                  <button onClick={() => setShowSidebar(!showSidebar)} className="w-10 h-10 rounded-xl bg-[#FAEEEB] flex items-center justify-center text-[#1A0501] hover:bg-[#1A0501] hover:text-[#D4AF37] transition-all">
                     {showSidebar ? <FiX size={16} /> : <FiMenu size={16} />}
                  </button>
                  <div>
                     <h1 className="text-sm font-black text-[#1A0501] uppercase tracking-tight">{examMeta?.test_title || 'Assessment'}</h1>
                     <p className="text-[9px] font-black uppercase tracking-widest text-black/30 mt-0.5">
                        {examMeta?.exam_type} • {questions.length} Items
                        {examMeta?.exam_type === 'TIMED' && examMeta?.duration_minutes && (
                           <span className="ml-2 text-amber-600">⏱ {examMeta.duration_minutes} min total</span>
                        )}
                     </p>
                  </div>
               </div>

               {remainingSeconds !== null && (
                  <div className={`px-5 py-2.5 rounded-xl border flex items-center gap-3 shadow-sm transition-all ${
                     remainingSeconds < 60  ? 'bg-red-600 border-red-700 animate-pulse' :
                     remainingSeconds < 300 ? 'bg-red-50 border-red-100' :
                     'bg-[#1A0501] border-transparent'
                  }`}>
                     <FiClock size={14} className={remainingSeconds < 300 ? 'text-red-400' : 'text-[#D4AF37]'} />
                     <span className={`text-xs font-black tracking-wider ${
                        remainingSeconds < 60  ? 'text-white' :
                        remainingSeconds < 300 ? 'text-red-500' :
                        'text-[#FAEEEB]'
                     }`}>
                        {formatTime(remainingSeconds)}
                     </span>
                     {remainingSeconds < 300 && (
                        <span className={`text-[8px] font-black uppercase tracking-widest ${
                           remainingSeconds < 60 ? 'text-white/80' : 'text-red-400'
                        }`}>
                           {remainingSeconds < 60 ? 'EXPIRING!' : 'Low Time'}
                        </span>
                     )}
                  </div>
               )}
            </header>

            {/* Timer progress bar — only for TIMED exams */}
            {remainingSeconds !== null && totalSeconds !== null && (
               <div className="h-1.5 bg-[#FAEEEB] relative overflow-hidden">
                  <div
                     className={`h-full transition-all duration-1000 ease-linear ${
                        remainingSeconds < 60 ? 'bg-red-600' :
                        remainingSeconds < 300 ? 'bg-amber-500' :
                        'bg-[#D4AF37]'
                     }`}
                     style={{ width: `${(remainingSeconds / totalSeconds) * 100}%` }}
                  />
               </div>
            )}

            <div className="flex-1 overflow-y-auto p-6 lg:p-10 relative">
               <div className="max-w-3xl mx-auto w-full">

                  {isResumed && !score && (
                     <div className="mb-6 p-4 rounded-xl bg-[#FAEEEB] border border-[#D4AF37]/30 flex items-center gap-3">
                        <FiAlertCircle className="text-[#D4AF37]" size={16} />
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#1A0501]">Session Restored</p>
                     </div>
                  )}

                  <div className="bg-white rounded-[2rem] border border-black/5 shadow-xl p-8 lg:p-12 min-h-[50vh] flex flex-col">
                     {q ? (
                        <>
                           <div className="flex items-center gap-4 mb-8">
                              <div className="w-12 h-12 rounded-2xl bg-[#1A0501] text-[#D4AF37] flex items-center justify-center font-black text-sm shadow-xl">
                                 {currentIndex + 1}
                              </div>
                              <span className="text-[9px] font-black uppercase tracking-widest text-black/20">Question {currentIndex + 1} of {questions.length}</span>
                           </div>

                           <h2 className="text-lg lg:text-xl font-bold text-[#1A0501] leading-relaxed mb-10 flex-shrink-0">
                              {q.question_text}
                           </h2>

                           <div className="flex-1 space-y-4">
                              {q.options?.length > 0 && q.options.map((opt) => {
                                 const selected = userAnswers[q.id] === opt.key;
                                 return (
                                    <label key={opt.option_id}
                                       onClick={() => handleAnswerChange(q.id, opt.key)}
                                       className={`flex items-center p-5 rounded-2xl border-2 cursor-pointer transition-all ${selected ? 'border-[#D4AF37] bg-[#FAEEEB]/30' : 'border-black/5 hover:border-[#D4AF37]/40 hover:bg-black/[0.02]'}`}>
                                       <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mr-4 transition-all ${selected ? 'border-[#1A0501]' : 'border-black/20'}`}>
                                          {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#1A0501]" />}
                                       </div>
                                       <span className="flex-1 text-sm font-medium text-[#1A0501]">
                                          <strong className="mr-2 text-black/40">{opt.key})</strong> {opt.value}
                                       </span>
                                    </label>
                                 );
                              })}

                              {q.question_type === "tf" && ["True", "False"].map((val) => {
                                 const selected = userAnswers[q.id] === val;
                                 return (
                                    <label key={val}
                                       onClick={() => handleAnswerChange(q.id, val)}
                                       className={`flex items-center p-5 rounded-2xl border-2 cursor-pointer transition-all ${selected ? 'border-[#D4AF37] bg-[#FAEEEB]/30' : 'border-black/5 hover:border-[#D4AF37]/40 hover:bg-black/[0.02]'}`}>
                                       <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mr-4 transition-all ${selected ? 'border-[#1A0501]' : 'border-black/20'}`}>
                                          {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#1A0501]" />}
                                       </div>
                                       <span className="flex-1 text-sm font-bold text-[#1A0501]">{val}</span>
                                    </label>
                                 );
                              })}

                              {isFillBlankType(q.question_type, q.options) && (
                                 <div className="mt-4">
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-black/40 mb-3">Your Answer</label>
                                    <input
                                       type="text"
                                       value={userAnswers[q.id] || ""}
                                       onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                       placeholder="Type your answer here..."
                                       className="w-full px-5 py-4 rounded-2xl border-2 border-black/10 bg-[#FAEEEB]/20 text-sm font-medium text-[#1A0501] placeholder-black/25 focus:outline-none focus:border-[#D4AF37] focus:bg-[#FAEEEB]/40 transition-all"
                                       style={{ fontFamily: "'Inter', sans-serif" }}
                                    />
                                    {userAnswers[q.id] && (
                                       <p className="mt-2 text-[9px] font-black uppercase tracking-widest text-[#D4AF37]">
                                          “ Answer recorded
                                       </p>
                                    )}
                                 </div>
                              )}
                           </div>
                        </>
                     ) : (
                        <div className="flex-1 flex flex-col items-center justify-center">
                           <FiAlertCircle size={40} className="text-black/10 mb-4" />
                           <p className="text-[10px] font-black uppercase tracking-widest text-black/30">No active content</p>
                        </div>
                     )}
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                     <button onClick={() => setCurrentIndex(currentIndex - 1)} disabled={currentIndex === 0}
                        className={`px-6 py-3.5 flex items-center gap-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${currentIndex === 0 ? 'bg-black/5 text-black/20 cursor-not-allowed' : 'bg-white text-[#1A0501] border border-black/5 hover:bg-[#1A0501] hover:text-[#D4AF37] shadow-sm'}`}>
                        <FiArrowLeft size={14} /> Previous
                     </button>

                     {q && (
                        <button onClick={() => toggleReview(q.id)}
                           className={`px-6 py-3.5 flex items-center gap-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${reviewedQuestions[q.id] ? 'bg-[#10b981] text-white' : 'bg-white text-black/40 border border-black/5 hover:text-[#1A0501]'}`}>
                           <MdFlag size={14} /> {reviewedQuestions[q.id] ? 'Marked' : 'Review Later'}
                        </button>
                     )}

                     {currentIndex < questions.length - 1 ? (
                        <button onClick={() => setCurrentIndex(currentIndex + 1)}
                           className="px-8 py-3.5 bg-[#1A0501] text-[#D4AF37] flex items-center gap-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl">
                           Next <FiArrowRight size={14} />
                        </button>
                     ) : (
                        <button onClick={() => submitTest(false)} disabled={isSubmitting}
                           className="px-8 py-3.5 bg-[#10b981] text-white flex items-center gap-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl disabled:opacity-50">
                           {isSubmitting ? <FiActivity size={14} className="animate-spin" /> : <FiCheck size={14} />}
                           Finish & Submit
                        </button>
                     )}
                  </div>

               </div>
            </div>
         </main>
      </div>
   );
};

export default TestQuestions;