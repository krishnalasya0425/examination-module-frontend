
import React, { useState, useEffect } from "react";
import test from "../entities/test.jsx";
import { classAPI } from "../entities/class";
import { useNavigate } from "react-router-dom";
import {
   FiUpload, FiCheckCircle, FiFileText, FiList, FiClock,
   FiActivity, FiLayers, FiAlertTriangle, FiCpu, FiZap, FiSettings, FiTrash2, FiSearch
} from "react-icons/fi";
import {
   FaClipboardList, FaFilePdf, FaLayerGroup, FaRandom, FaRobot,
   FaBrain, FaLanguage, FaChartBar, FaCheckCircle, FaMagic, FaMicrochip
} from "react-icons/fa";

export default function TestMaker() {
   const navigate = useNavigate();
   const role = localStorage.getItem("role");
   const userId = localStorage.getItem("id");

   const [classes, setClasses] = useState([]);
   const [selectedClassId, setSelectedClassId] = useState("");
   const [title, setTitle] = useState("");
   const [numberOfSets, setNumberOfSets] = useState(3);
   const [questionsPerSet, setQuestionsPerSet] = useState(10);
   const [questionBankFile, setQuestionBankFile] = useState(null);
   const [loading, setLoading] = useState(false);
   const [message, setMessage] = useState("");
   const [messageType, setMessageType] = useState(""); 
   const [generationMode, setGenerationMode] = useState("manual"); // "manual"|"ai"

   const [aiConfig, setAiConfig] = useState({
      language: "english",
      difficulty: "medium",
      num_questions: 30,
      num_mcq: 15,
      num_tf_true: 5,
      num_tf_false: 5,
      num_fitb: 5,
   });

   useEffect(() => {
      if (role === "Instructor" || role === "admin") loadClasses();
   }, []);

   useEffect(() => {
      const total = Math.max(1, numberOfSets * questionsPerSet);
      const base = Math.floor(total / 4);
      setAiConfig((prev) => ({
         ...prev,
         num_questions: total,
         num_mcq: base * 2,
         num_tf_true: base,
         num_tf_false: base,
         num_fitb: total - base * 4,
      }));
   }, [numberOfSets, questionsPerSet]);

   const loadClasses = async () => {
      try {
         const data = await classAPI.getAllClasses(userId);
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
         const res = await test.addTest(title, userId, selectedClassId);
         const formData = new FormData();
         formData.append("questionBank", questionBankFile);
         formData.append("numberOfSets", numberOfSets);
         formData.append("questionsPerSet", questionsPerSet);
         formData.append("examType", "UNTIMED");
         formData.append("passThreshold", 5);
         formData.append("classId", selectedClassId);
         
         await test.generateSetsFromQuestionBank(res.testId, formData);
         setMessage("Success! Redirection in progress...");
         setMessageType("success");
         setTimeout(() => navigate(`/${selectedClassId}/docs`), 2000);
      } catch (err) { 
         setMessage("Failed: " + err.message); 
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
      setLoading(true); setMessage("AI is generating questions..."); setMessageType("info");
      try {
         const aiRes = await test.generateAIMCQs(selectedClassId, aiConfig);
         const res = await test.addTest(title, userId, selectedClassId);
         await test.generateSetsFromAI(res.testId, {
            questions: aiRes.questions,
            numberOfSets,
            questionsPerSet,
            examType: "UNTIMED",
            passThreshold: 5,
            classId: selectedClassId
         });
         setMessage("AI Generation Successful!");
         setMessageType("success");
         setTimeout(() => navigate(`/${selectedClassId}/docs`), 2000);
      } catch (err) {
         setMessage("AI Failed: " + err.message);
         setMessageType("error");
      } finally {
         setLoading(false);
      }
   };

   const isAI = generationMode === "ai";
   const totalRequired = numberOfSets * questionsPerSet;

   return (
      <div className="h-full flex flex-col overflow-hidden bg-white">
         <div className="flex-1 overflow-y-auto px-8 py-6">
            
            <div className="flex items-center justify-between mb-8 border-b border-black/5 pb-6">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1A0501] flex items-center justify-center text-[#D4AF37] shadow-lg"><FaBrain size={20}/></div>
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
               <div className="space-y-6">
                  <div className="p-6 rounded-3xl bg-[#FAEEEB]/40 border border-black/5">
                     <h3 className="text-[10px] font-black uppercase tracking-widest text-black/30 mb-5 pb-3 border-b border-black/5">Test Details</h3>
                     
                     <div className="space-y-4">
                        <div>
                           <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Test Name</label>
                           <input className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold transition-all" placeholder="e.g. Mid-Term Exam" value={title} onChange={e => setTitle(e.target.value)}/>
                        </div>
                        <div>
                           <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Select Class</label>
                           <select className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold transition-all" value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)}>
                              <option value="">Choose Class...</option>
                              {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                           </select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Number of Sets</label>
                              <input type="number" className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold" value={numberOfSets} onChange={e => setNumberOfSets(e.target.value)}/>
                           </div>
                           <div>
                              <label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Questions Per Set</label>
                              <input type="number" className="w-full px-4 py-3 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold" value={questionsPerSet} onChange={e => setQuestionsPerSet(e.target.value)}/>
                           </div>
                        </div>
                     </div>
                  </div>

                  {!isAI && (
                    <div className="p-6 rounded-3xl border-2 border-dashed border-[#D4AF37]/20 flex flex-col items-center justify-center gap-3 bg-white hover:bg-[#FAEEEB]/20 transition-all cursor-pointer relative group">
                        <input type="file" accept=".pdf" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => setQuestionBankFile(e.target.files[0])}/>
                        <div className="w-10 h-10 rounded-full bg-[#FAEEEB] flex items-center justify-center text-[#D4AF37] group-hover:scale-110 transition-transform"><FiUpload size={18}/></div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-black/40">{questionBankFile ? questionBankFile.name : "Upload Question Bank PDF"}</p>
                    </div>
                  )}
               </div>

               <div className="space-y-6">
                  <div className="p-6 rounded-3xl bg-[#1A0501] text-[#D4AF37] shadow-2xl relative overflow-hidden min-h-[300px] flex flex-col justify-between">
                     <div className="absolute top-0 right-0 p-10 opacity-5"><FaRobot size={120}/></div>
                     
                     <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-6">
                           <div className="p-1.5 rounded-full bg-[#D4AF37]"/>
                           <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-60">Test Summary</span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                           <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                              <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-3">Total Questions</p>
                              <p className="text-3xl font-black">{totalRequired}</p>
                           </div>
                           <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                              <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-3">Unique Sets</p>
                              <p className="text-3xl font-black">{numberOfSets}</p>
                           </div>
                        </div>

                        {isAI && (
                          <div className="mt-8 space-y-3">
                             {[
                               { label: "Language", val: aiConfig.language },
                               { label: "Difficulty", val: aiConfig.difficulty }
                             ].map((opt, i) => (
                               <div key={i} className="flex items-center justify-between py-2 border-b border-white/5">
                                  <span className="text-[8px] font-black uppercase tracking-widest opacity-40">{opt.label}</span>
                                  <span className="text-[10px] font-black uppercase">{opt.val}</span>
                               </div>
                             ))}
                          </div>
                        )}
                     </div>

                     <button onClick={isAI ? handleAISubmit : handleManualSubmit} disabled={loading} className="relative z-10 w-full py-4 rounded-2xl bg-[#D4AF37] text-[#1A0501] font-black text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all hover:scale-[1.02] shadow-xl disabled:opacity-50">
                        {loading ? <FiActivity size={16} className="animate-spin"/> : <><FiZap size={16}/> Create Test</>}
                     </button>
                  </div>

                  {message && (
                     <div className={`p-4 rounded-2xl text-[9px] font-black uppercase tracking-widest text-center border transition-all ${messageType === 'error' ? 'bg-red-50 text-red-500 border-red-100' : messageType === 'success' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-[#FAEEEB] text-[#1A0501] border-black/5'}`}>
                        {message}
                     </div>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}
