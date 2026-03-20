import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import scoreAPI from "../entities/score";
import {
   FiArrowLeft, FiCheckCircle, FiXCircle, FiInfo,
   FiCalendar, FiClock, FiAward
} from "react-icons/fi";
import { FaClipboardCheck } from "react-icons/fa";

const GOLD = '#D4AF37';
const DARK = '#1A0501';
const CREAM = '#FAEEEB';

const TestReview = () => {
   const navigate = useNavigate();
   const { test_set_id, student_id } = useParams();

   const [testReview, setTestReview] = useState(null);
   const [loading, setLoading] = useState(true);

   const fetchReview = async () => {
      try {
         setLoading(true);
         const data = await scoreAPI.getTestReview(student_id, test_set_id);
         setTestReview(data);
      } catch (error) {
         console.error("Error fetching test review:", error);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      if (student_id && test_set_id) {
         fetchReview();
      }
   }, [student_id, test_set_id]);

   if (loading) {
      return (
         <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: CREAM }}>
            <div className="text-center">
               <div className="animate-spin rounded-full h-10 w-10 border-b-2 mx-auto mb-3" style={{ borderColor: GOLD }}></div>
               <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Loading Review...</p>
            </div>
         </div>
      );
   }

   if (!testReview || !testReview.questions?.length) {
      return (
         <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: CREAM }}>
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border p-8 text-center" style={{ borderColor: 'rgba(26,5,1,0.06)' }}>
               <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: CREAM, color: DARK }}>
                  <FiInfo size={24} />
               </div>
               <h2 className="text-base font-black text-gray-800 mb-2" style={{ color: DARK }}>No Review Data Found</h2>
               <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-6">Detailed review is currently unavailable.</p>
               <button
                  onClick={() => navigate(-1)}
                  className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                  style={{ backgroundColor: DARK, color: GOLD }}
               >
                  <FiArrowLeft size={16} /> Go Back
               </button>
            </div>
         </div>
      );
   }

   const scorePercentage = testReview.total_questions > 0
      ? Math.round((testReview.score / testReview.total_questions) * 100)
      : 0;
   const passed = testReview.score >= (testReview.pass_threshold || 5);

   return (
      <div className="min-h-screen pb-16" style={{ backgroundColor: CREAM, fontFamily: "'Inter', sans-serif" }}>
         <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
            @keyframes slideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
            .slide-up { animation: slideUp 0.5s ease-out forwards; }
            .card { background:white; border-radius:16px; border:1.5px solid rgba(26,5,1,0.06); box-shadow:0 4px 24px rgba(26,5,1,0.06); }
            ::-webkit-scrollbar { width:4px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:rgba(26,5,1,0.15); border-radius:10px; }
         `}</style>
         
         {/* ── Sticky Header ── */}
         <div className="sticky top-0 z-20 border-b" style={{ backgroundColor: 'rgba(250,238,235,0.92)', backdropFilter: 'blur(16px)', borderColor: 'rgba(26,5,1,0.08)' }}>
             <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
                 <div className="flex items-center gap-4">
                     <button
                         onClick={() => navigate(-1)}
                         className="p-2.5 rounded-xl transition-all hover:scale-110 flex items-center justify-center"
                         style={{ backgroundColor: DARK, color: GOLD }}
                     >
                         <FiArrowLeft size={18} />
                     </button>
                     <div>
                         <h1 className="text-base font-black tracking-tight" style={{ color: DARK }}>Student Review</h1>
                         <p className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: 'rgba(26,5,1,0.35)' }}>{testReview.student_name || "Student"}</p>
                     </div>
                 </div>
                 <div className={`px-4 py-2 rounded-xl flex items-center gap-2 font-black text-[10px] uppercase tracking-wider ${passed ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                    {passed ? <FiCheckCircle size={14} /> : <FiXCircle size={14} />}
                    {passed ? 'Passed' : 'Failed'}
                 </div>
             </div>
         </div>

         <div className="max-w-4xl mx-auto px-6 mt-8 space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 slide-up" style={{ animationDelay: '50ms' }}>
               <div className="bg-white p-5 rounded-2xl flex flex-col justify-center border shadow-sm" style={{ borderColor: 'rgba(26,5,1,0.04)' }}>
                  <div className="flex items-center gap-2 mb-2">
                     <div className="p-1.5 rounded-lg" style={{ backgroundColor: CREAM, color: DARK }}><FiAward size={14} /></div>
                     <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Score</p>
                  </div>
                  <p className="text-2xl font-black" style={{ color: DARK }}>
                     {testReview?.score ?? 0}
                     <span className="text-sm font-bold ml-1 text-gray-400">/ {testReview?.total_questions ?? 0}</span>
                  </p>
               </div>
               
               <div className="bg-white p-5 rounded-2xl flex flex-col justify-center border shadow-sm" style={{ borderColor: 'rgba(26,5,1,0.04)' }}>
                  <div className="flex items-center gap-2 mb-2">
                     <div className="p-1.5 rounded-lg" style={{ backgroundColor: CREAM, color: DARK }}><FiAward size={14} /></div>
                     <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Percentage</p>
                  </div>
                  <p className="text-2xl font-black" style={{ color: DARK }}>{scorePercentage}%</p>
               </div>

               <div className="bg-white p-5 rounded-2xl flex flex-col justify-center border shadow-sm" style={{ borderColor: 'rgba(26,5,1,0.04)' }}>
                  <div className="flex items-center gap-2 mb-2">
                     <div className="p-1.5 rounded-lg" style={{ backgroundColor: CREAM, color: DARK }}><FiClock size={14} /></div>
                     <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Time Taken</p>
                  </div>
                  <p className="text-base font-black text-gray-800 mt-1">
                     {testReview.exam_type === 'UNTIMED' ? 'Untimed' : `${testReview.time_taken || "--"} mins`}
                  </p>
               </div>

               <div className="bg-white p-5 rounded-2xl flex flex-col justify-center border shadow-sm" style={{ borderColor: 'rgba(26,5,1,0.04)' }}>
                  <div className="flex items-center gap-2 mb-2">
                     <div className="p-1.5 rounded-lg" style={{ backgroundColor: CREAM, color: DARK }}><FiCalendar size={14} /></div>
                     <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Date</p>
                  </div>
                  <p className="text-base font-black text-gray-800 mt-1">
                     {testReview.submitted_at ? new Date(testReview.submitted_at).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '--'}
                  </p>
               </div>
            </div>

            {/* Questions Section */}
            <div className="space-y-4 slide-up" style={{ animationDelay: '100ms' }}>
               <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                     <FaClipboardCheck size={18} style={{ color: DARK }} />
                     <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: DARK }}>Question Analysis</h2>
                  </div>
               </div>

               <div className="space-y-4">
                  {testReview.questions.map((q, idx) => {
                     const isCorrect = q.selected_answer === q.correct_answer;

                     return (
                        <div key={q.id} className="card p-6 border-l-4" style={{ borderLeftColor: isCorrect ? '#22c55e' : '#ef4444' }}>
                           <div className="flex items-start gap-4">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs flex-shrink-0 ${isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                 {(idx + 1).toString().padStart(2, '0')}
                              </div>
                              <div className="flex-1 min-w-0">
                                 <h3 className="text-sm font-bold text-gray-800 leading-relaxed mb-4">
                                    {q.question_text}
                                 </h3>

                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {q.options?.length > 0 ? (
                                       q.options.map((opt) => {
                                          const isCorrectOption = opt.key === q.correct_answer;
                                          const isSelectedOption = q.selected_answer === opt.key;

                                          let bgStyle = "bg-gray-50 border-gray-100 text-gray-700";
                                          let icon = null;

                                          if (isCorrectOption) {
                                             bgStyle = "bg-green-50 border-green-500 text-green-900 shadow-sm";
                                             icon = <FiCheckCircle className="text-green-600" size={16} />;
                                          } else if (isSelectedOption && !isCorrectOption) {
                                             bgStyle = "bg-red-50 border-red-500 text-red-900 shadow-sm";
                                             icon = <FiXCircle className="text-red-600" size={16} />;
                                          }

                                          return (
                                             <div key={opt.option_id} className={`p-3 rounded-xl border-2 flex items-center justify-between transition-all ${bgStyle}`}>
                                                <div className="flex items-center gap-3">
                                                   <span className="w-6 h-6 bg-white rounded-lg flex items-center justify-center text-[10px] font-black shadow-sm">
                                                      {opt.key}
                                                   </span>
                                                   <span className="text-xs font-semibold leading-tight">{opt.value}</span>
                                                </div>
                                                {icon}
                                             </div>
                                          );
                                       })
                                    ) : (
                                       ["True", "False"].map((val) => {
                                          const isCorrectOption = val === q.correct_answer;
                                          const isSelectedOption = q.selected_answer === val;

                                          let bgStyle = "bg-gray-50 border-gray-100 text-gray-700";
                                          let icon = null;

                                          if (isCorrectOption) {
                                             bgStyle = "bg-green-50 border-green-500 text-green-900 shadow-sm";
                                             icon = <FiCheckCircle className="text-green-600" size={16} />;
                                          } else if (isSelectedOption && !isCorrectOption) {
                                             bgStyle = "bg-red-50 border-red-500 text-red-900 shadow-sm";
                                             icon = <FiXCircle className="text-red-600" size={16} />;
                                          }

                                          return (
                                             <div key={val} className={`p-4 rounded-xl border-2 flex items-center justify-between transition-all ${bgStyle}`}>
                                                <span className="text-xs font-bold">{val}</span>
                                                {icon}
                                             </div>
                                          );
                                       })
                                    )}
                                 </div>

                                 {!isCorrect && (
                                    <div className="mt-4 p-3 rounded-xl flex items-start gap-2" style={{ backgroundColor: CREAM, border: '1px solid rgba(26,5,1,0.06)' }}>
                                       <FiInfo className="mt-0.5" style={{ color: DARK }} size={14} />
                                       <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">
                                          Correct Answer: <span style={{ color: DARK }}>{q.correct_answer}</span>
                                          <span className="mx-2 text-gray-300">|</span>
                                          Your Answer: <span style={{ color: DARK }}>{q.selected_answer || "None"}</span>
                                       </p>
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>
            </div>
         </div>
      </div>
   );
};

export default TestReview;