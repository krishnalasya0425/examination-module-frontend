
import React, { useState, useEffect, useRef } from "react";
import test from "../entities/test.jsx";
import { classAPI } from "../entities/class";
import { useNavigate } from "react-router-dom";
import {
   FiUpload, FiCheckCircle, FiFileText, FiList, FiClock,
   FiActivity, FiLayers, FiAlertTriangle, FiCpu, FiZap, FiSettings, FiTrash2, FiSearch, FiX
} from "react-icons/fi";
import {
   FaClipboardList, FaFilePdf, FaLayerGroup, FaRandom, FaRobot,
   FaBrain, FaLanguage, FaChartBar, FaCheckCircle, FaMagic, FaMicrochip,
   FaFileWord, FaFilePowerpoint
} from "react-icons/fa";

export default function TestMaker() {
   const navigate = useNavigate();
   const role = localStorage.getItem("role");
   const userId = localStorage.getItem("id");
   const aiFileRef = useRef();

   const [classes, setClasses] = useState([]);
   const [selectedClassId, setSelectedClassId] = useState("");
   const [title, setTitle] = useState("");
   const [numberOfSets, setNumberOfSets] = useState(3);
   const [questionsPerSet, setQuestionsPerSet] = useState(10);
   const [questionBankFile, setQuestionBankFile] = useState(null);
   const [loading, setLoading] = useState(false);
   const [message, setMessage] = useState("");
   const [messageType, setMessageType] = useState("");
   const [generationMode, setGenerationMode] = useState("manual");

   // AI class-docs state
   const [classDocs, setClassDocs] = useState([]);   // docs already in class
   const [loadingDocs, setLoadingDocs] = useState(false);

   const [examConfig, setExamConfig] = useState({
      examType: "UNTIMED",
      durationMinutes: 60,
      passThreshold: 5,
   });

   const [aiConfig, setAiConfig] = useState({
      difficulty: "medium",
      questions_per_set: 10,
      topic_focus: "",
      question_types: ["mcq", "fill_in_the_blank", "true_false"],
   });

   const toggleType = (type) => setAiConfig(p => {
      const already = p.question_types.includes(type);
      if (already && p.question_types.length === 1) return p; // must have at least 1
      return {
         ...p,
         question_types: already
            ? p.question_types.filter(t => t !== type)
            : [...p.question_types, type]
      };
   });

   useEffect(() => {
      if (["Instructor", "Examiner", "admin", "Admin", "SuperAdmin"].includes(role)) {
         loadClasses();
      }
   }, []);

   // When class changes in AI mode, auto-fetch its docs
   useEffect(() => {
      if (selectedClassId && generationMode === "ai") {
         setClassDocs([]);
         setLoadingDocs(true);
         test.getClassDocs(selectedClassId)
            .then(docs => setClassDocs(docs))
            .catch(() => setClassDocs([]))
            .finally(() => setLoadingDocs(false));
      }
   }, [selectedClassId, generationMode]);

   const loadClasses = async () => {
      try {
         // Examiners and Management see all classes. Instructors see their own.
         const isManagementOrExaminer = ["Examiner", "admin", "Admin", "SuperAdmin"].includes(role);
         const data = isManagementOrExaminer 
            ? await classAPI.getAllClasses(null, role)
            : await classAPI.getAllClasses(userId, role);
         setClasses(data);
      } catch (err) { console.error("Failed to load classes", err); }
   };

   const handleManualSubmit = async () => {
      if (!title.trim() || !selectedClassId || !questionBankFile) {
         setMessage("Please fill all required fields and upload a PDF.");
         setMessageType("error");
         return;
      }
      setLoading(true); setMessage("Processing your request..."); setMessageType("info");
      try {
         if (examConfig.examType === "TIMED" && !examConfig.durationMinutes) {
            setMessage("Please specify duration for TIMED exam.");
            setMessageType("error");
            setLoading(false);
            return;
         }

         const res = await test.addTest(title, userId, selectedClassId);
         const formData = new FormData();
         formData.append("questionBank", questionBankFile);
         formData.append("numberOfSets", numberOfSets);
         formData.append("questionsPerSet", questionsPerSet);
         formData.append("examType", examConfig.examType);
         formData.append("passThreshold", examConfig.passThreshold);
         if (examConfig.examType === "TIMED") {
            formData.append("durationMinutes", examConfig.durationMinutes);
         }
         formData.append("classId", selectedClassId);

         await test.generateSetsFromQuestionBank(res.testId, formData);
         setMessage("✅ Success! Redirecting...");
         setMessageType("success");
         setTimeout(() => navigate(`/${selectedClassId}/docs`), 2000);
      } catch (err) {
         setMessage("❌ Failed: " + err.message);
         setMessageType("error");
      } finally {
         setLoading(false);
      }
   };

   const handleAISubmit = async () => {
      if (!title.trim() || !selectedClassId) {
         setMessage("Please fill all required fields.");
         setMessageType("error");
         return;
      }
      if (classDocs.length === 0) {
         setMessage("No documents found in this class. Please upload documents to the class first.");
         setMessageType("error");
         return;
      }
      if (Number(numberOfSets) < 1 || Number(aiConfig.questions_per_set) < 1) {
         setMessage("Number of sets and questions per set must be ≥ 1.");
         setMessageType("error");
         return;
      }
      if (!aiConfig.question_types || aiConfig.question_types.length === 0) {
         setMessage("Select at least one question type.");
         setMessageType("error");
         return;
      }

      setLoading(true);
      setMessage(`🤖 Reading ${classDocs.length} class document(s) — AI generating ${numberOfSets} set(s) × ${aiConfig.questions_per_set} questions…`);
      setMessageType("info");

      try {
         if (examConfig.examType === "TIMED" && !examConfig.durationMinutes) {
            setMessage("Please specify duration for TIMED exam.");
            setMessageType("error");
            setLoading(false);
            return;
         }

         // Step 1 — backend reads class docs → extracts text → calls AI
         // AI returns pre-divided sets
         const aiRes = await test.generateFromClassDocs(selectedClassId, {
            difficulty: aiConfig.difficulty,
            number_of_sets: Number(numberOfSets),
            questions_per_set: Number(aiConfig.questions_per_set),
            question_types: aiConfig.question_types,
            topic_focus: aiConfig.topic_focus,
         });

         const sets = aiRes.sets || [];
         if (sets.length === 0) throw new Error("AI returned 0 sets. Try uploading richer documents.");

         const totalQ = sets.reduce((n, s) => n + (s.questions || []).length, 0);
         setMessage(`✅ ${sets.length} set(s) with ${totalQ} questions generated! Creating test records…`);
         setMessageType("info");

         // Step 2 — create test record
         const res = await test.addTest(title, userId, selectedClassId);

         // Step 3 — send pre-divided sets directly to DB (no reshuffling)
         await test.createFromAISets(res.testId, {
            sets,
            examType: examConfig.examType,
            durationMinutes: examConfig.examType === "TIMED" ? examConfig.durationMinutes : null,
            passThreshold: examConfig.passThreshold,
            classId: selectedClassId,
         });

         const usedMsg = aiRes.used_docs?.length ? ` (from: ${aiRes.used_docs.join(', ')})` : '';
         setMessage(`✅ Done! ${sets.length} set(s), ${totalQ} questions${usedMsg}. Redirecting…`);
         setMessageType("success");
         setTimeout(() => navigate(`/${selectedClassId}/docs`), 2000);
      } catch (err) {
         setMessage("❌ AI Failed: " + err.message);
         setMessageType("error");
      } finally {
         setLoading(false);
      }
   };

   const isAI = generationMode === "ai";
   const totalRequired = Number(numberOfSets) * Number(questionsPerSet);
   const totalAiQ = Number(numberOfSets) * Number(aiConfig.questions_per_set);

   // File icon helper
   const fileIcon = (file) => {
      if (!file) return <FiUpload size={18} />;
      const m = file.type || "";
      if (m.includes("pdf")) return <FaFilePdf size={18} style={{ color: '#ef4444' }} />;
      if (m.includes("word")) return <FaFileWord size={18} style={{ color: '#2563eb' }} />;
      return <FaFilePowerpoint size={18} style={{ color: '#ea580c' }} />;
   };

   return (
      <div className="h-full flex flex-col overflow-hidden bg-white">
         <div className="flex-1 overflow-y-auto px-8 py-6">

            {/* Header + mode toggle */}
            <div className="flex items-center justify-between mb-8 border-b border-black/5 pb-6">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1A0501] flex items-center justify-center text-[#D4AF37] shadow-lg">
                     <FaBrain size={20} />
                  </div>
                  <div>
                     <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#1A0501]">Test Maker</h2>
                     <p className="text-[9px] font-black uppercase tracking-widest text-black/30">Create New Exam</p>
                  </div>
               </div>

               <div className="flex bg-[#FAEEEB] p-1 rounded-xl border border-black/5">
                  <button onClick={() => setGenerationMode("manual")} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${!isAI ? 'bg-[#1A0501] text-[#D4AF37]' : 'text-black/30 hover:text-black'}`}>Manual Upload</button>
                  <button onClick={() => setGenerationMode("ai")} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${isAI ? 'bg-[#1A0501] text-[#D4AF37]' : 'text-black/30 hover:text-black'}`}>AI Generation</button>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
               {/* ── Left column ── */}
               <div className="space-y-6">
                  {/* Test details */}
                  <div className="p-6 rounded-3xl bg-[#FAEEEB]/40 border border-black/5">
                     <h3 className="text-[10px] font-black uppercase tracking-widest text-black/30 mb-5 pb-3 border-b border-black/5">Test Details</h3>

                     <div className="space-y-4">
                        <div>
                           <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Test Name</label>
                           <input className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold transition-all"
                              placeholder="e.g. Mid-Term Exam" value={title} onChange={e => setTitle(e.target.value)} />
                        </div>
                        <div>
                           <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Select Class</label>
                           <select className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold transition-all"
                              value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)}>
                              <option value="">Choose Class...</option>
                              {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                           </select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Number of Sets</label>
                              <input type="number" min="1" className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold"
                                 value={numberOfSets} onChange={e => setNumberOfSets(e.target.value)} />
                           </div>
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Questions Per Set</label>
                              <input type="number" min="1" className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold"
                                 value={questionsPerSet} onChange={e => setQuestionsPerSet(e.target.value)} />
                           </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Exam Type</label>
                              <select className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold"
                                 value={examConfig.examType} onChange={e => setExamConfig({ ...examConfig, examType: e.target.value })}>
                                 <option value="UNTIMED">Untimed (Practice)</option>
                                 <option value="TIMED">Timed (Duration)</option>
                              </select>
                           </div>
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Pass Threshold</label>
                              <input type="number" min="1" className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold"
                                 value={examConfig.passThreshold} onChange={e => setExamConfig({ ...examConfig, passThreshold: parseInt(e.target.value) || 1 })} />
                           </div>
                        </div>

                        {examConfig.examType === "TIMED" && (
                           <div className="animate-fade-in">
                              <label className="text-[8px] font-black uppercase tracking-widest text-blue-600 mb-2 block flex items-center gap-1">
                                 <FiClock size={10} /> Duration (Minutes)
                              </label>
                              <input type="number" min="1" className="w-full px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 focus:border-blue-500 outline-none text-xs font-bold text-blue-900"
                                 placeholder="e.g. 60"
                                 value={examConfig.durationMinutes} onChange={e => setExamConfig({ ...examConfig, durationMinutes: parseInt(e.target.value) || 1 })} />
                           </div>
                        )}
                     </div>
                  </div>

                  {/* Manual: PDF upload */}
                  {!isAI && (
                     <>
                        <input
                           id="question-bank-file-input"
                           type="file"
                           accept=".pdf"
                           className="hidden"
                           onChange={e => setQuestionBankFile(e.target.files[0])}
                        />
                        <label
                           htmlFor="question-bank-file-input"
                           className="p-6 rounded-3xl border-2 border-dashed border-[#D4AF37]/20 flex flex-col items-center justify-center gap-3 bg-white hover:bg-[#FAEEEB]/20 transition-all cursor-pointer group"
                        >
                           <div className="w-10 h-10 rounded-full bg-[#FAEEEB] flex items-center justify-center text-[#D4AF37] group-hover:scale-110 transition-transform pointer-events-none">
                              {questionBankFile
                                 ? <FaFilePdf size={18} style={{ color: '#ef4444' }} />
                                 : <FiUpload size={18} />
                              }
                           </div>
                           <p className="text-[10px] font-black uppercase tracking-widest text-black/40 pointer-events-none text-center">
                              {questionBankFile ? questionBankFile.name : 'Upload Question Bank PDF'}
                           </p>
                           {questionBankFile && (
                              <button
                                 type="button"
                                 onClick={e => { e.preventDefault(); setQuestionBankFile(null); }}
                                 className="mt-1 text-[8px] font-black uppercase tracking-widest text-red-400 hover:text-red-600 transition-colors"
                              >
                                 ✕ Remove
                              </button>
                           )}
                        </label>
                     </>
                  )}

                  {/* AI: Class docs auto-fetch + config */}
                  {isAI && (
                     <div className="space-y-4">

                        {/* Class docs status */}
                        <div className="p-4 rounded-2xl border border-black/5 bg-[#FAEEEB]/40">
                           <p className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-3">Class Documents</p>
                           {!selectedClassId ? (
                              <p className="text-xs text-black/30 font-medium">Select a class above to see its documents.</p>
                           ) : loadingDocs ? (
                              <div className="flex items-center gap-2">
                                 <FiActivity size={14} className="animate-spin text-[#D4AF37]" />
                                 <p className="text-xs font-bold text-[#1A0501]">Loading documents…</p>
                              </div>
                           ) : classDocs.length === 0 ? (
                              <div className="flex items-center gap-2 text-red-500">
                                 <FiAlertTriangle size={14} />
                                 <p className="text-xs font-bold">No documents in this class. Upload PDFs/DOCX/PPTX first.</p>
                              </div>
                           ) : (
                              <div className="space-y-2">
                                 {classDocs.map(doc => (
                                    <div key={doc.id} className="flex items-center gap-2.5 px-3 py-2 bg-white rounded-xl border border-black/5">
                                       <FiCheckCircle size={13} className="text-green-500 flex-shrink-0" />
                                       <span className="text-[10px] font-bold text-[#1A0501] truncate">{doc.doc_title}</span>
                                       <span className="ml-auto text-[9px] text-black/30 uppercase">{doc.file_type || 'pdf'}</span>
                                    </div>
                                 ))}
                                 <p className="text-[9px] text-black/30 mt-1">✅ {classDocs.length} document(s) will be used automatically.</p>
                              </div>
                           )}
                        </div>

                        {/* Config */}
                        <div className="p-4 rounded-2xl bg-[#FAEEEB]/40 border border-black/5 space-y-3">
                           <p className="text-[8px] font-black uppercase tracking-widest text-black/30">AI Configuration</p>

                           {/* Question Types */}
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Question Types</label>
                              <div className="flex gap-2 flex-wrap">
                                 {[
                                    { key: "mcq", label: "MCQ" },
                                    { key: "fill_in_the_blank", label: "Fill in Blank" },
                                    { key: "true_false", label: "True / False" },
                                 ].map(({ key, label }) => {
                                    const active = aiConfig.question_types.includes(key);
                                    return (
                                       <button key={key} type="button"
                                          onClick={() => toggleType(key)}
                                          className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${active
                                             ? 'bg-[#1A0501] text-[#D4AF37] border-[#1A0501]'
                                             : 'bg-white text-black/30 border-black/10 hover:border-[#D4AF37]/40'
                                             }`}
                                       >
                                          {active ? '✓ ' : ''}{label}
                                       </button>
                                    );
                                 })}
                              </div>
                           </div>

                           <div className="grid grid-cols-2 gap-3">
                              <div>
                                 <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-1.5 block">Difficulty</label>
                                 <select className="w-full px-3 py-2 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold"
                                    value={aiConfig.difficulty} onChange={e => setAiConfig(p => ({ ...p, difficulty: e.target.value }))}>
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                 </select>
                              </div>
                              <div>
                                 <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-1.5 block">Questions per Set</label>
                                 <input type="number" min="1" className="w-full px-3 py-2 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold text-center"
                                    value={aiConfig.questions_per_set} onChange={e => setAiConfig(p => ({ ...p, questions_per_set: Math.max(1, parseInt(e.target.value) || 1) }))} />
                              </div>
                           </div>
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-1.5 block">Topic Focus (optional)</label>
                              <input type="text" className="w-full px-3 py-2 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs"
                                 placeholder="e.g. Map Reading, Grid References…"
                                 value={aiConfig.topic_focus} onChange={e => setAiConfig(p => ({ ...p, topic_focus: e.target.value }))} />
                           </div>
                        </div>
                     </div>
                  )}
               </div>

               {/* ── Right column: summary card ── */}
               <div className="space-y-6">
                  <div className="p-6 rounded-3xl bg-[#1A0501] text-[#D4AF37] shadow-2xl relative overflow-hidden min-h-[300px] flex flex-col justify-between">
                     {/* <div className="absolute top-0 right-0 p-10 opacity-5"><FaRobot size={120} /></div> */}

                     <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-6">
                           <div className="p-1.5 rounded-full bg-[#D4AF37]" />
                           <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-60">Test Summary</span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                           <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                              <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-3">
                                 {isAI ? "AI Questions" : "Total Questions"}
                              </p>
                              <p className="text-3xl font-black">{isAI ? totalAiQ : totalRequired}</p>
                           </div>
                           <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                              <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-3">Unique Sets</p>
                              <p className="text-3xl font-black">{numberOfSets}</p>
                           </div>
                        </div>

                        {isAI && (
                           <div className="mt-8 space-y-3">
                              {[
                                 { label: "Docs in class", val: classDocs.length ? `${classDocs.length} file(s)` : "none" },
                                 { label: "Difficulty", val: aiConfig.difficulty },
                                 { label: "Sets × Q/Set", val: `${numberOfSets} × ${aiConfig.questions_per_set}` },
                              ].map((opt, i) => (
                                 <div key={i} className="flex items-center justify-between py-2 border-b border-white/5">
                                    <span className="text-[8px] font-black uppercase tracking-widest opacity-40">{opt.label}</span>
                                    <span className="text-[10px] font-black uppercase truncate max-w-[120px]" style={{ color: (i === 0 && classDocs.length === 0) ? '#ef4444' : '#D4AF37' }}>{opt.val}</span>
                                 </div>
                              ))}
                           </div>
                        )}
                     </div>

                     <button
                        onClick={isAI ? handleAISubmit : handleManualSubmit}
                        disabled={loading || (isAI && (classDocs.length === 0 || totalAiQ < 1))}
                        className="relative z-10 w-full py-4 rounded-2xl bg-[#D4AF37] text-[#1A0501] font-black text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all hover:scale-[1.02] shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                        {loading
                           ? <FiActivity size={16} className="animate-spin" />
                           : <><FiZap size={16} /> {isAI ? "Generate & Create Test" : "Create Test"}</>
                        }
                     </button>
                  </div>

                  {message && (
                     <div className={`p-4 rounded-2xl text-[9px] font-black uppercase tracking-widest text-center border transition-all
                        ${messageType === 'error' ? 'bg-red-50 text-red-500 border-red-100' :
                           messageType === 'success' ? 'bg-green-50 text-green-600 border-green-100' :
                              'bg-[#FAEEEB] text-[#1A0501] border-black/5'}`}>
                        {message}
                     </div>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}
