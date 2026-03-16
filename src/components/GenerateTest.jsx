import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { classAPI } from "../entities/class";
import test from "../entities/test";
import Users from "../entities/users";
import {
  FaFilePdf, FaMagic, FaCheckCircle, FaListOl, FaFileAlt, FaArrowLeft,
  FaRandom, FaLayerGroup, FaRobot, FaBrain, FaLanguage, FaChartBar,
} from "react-icons/fa";
import {
  FiUpload, FiCheckCircle as FiCheck, FiFileText, FiList, FiClock,
  FiActivity, FiLayers, FiZap, FiCpu, FiAlertTriangle, FiX,
} from "react-icons/fi";

const GOLD = '#D4AF37';
const DARK = '#1A0501';
const CREAM = '#FAEEEB';

const GenerateTest = () => {
  const { classId: urlClassId } = useParams();
  const navigate = useNavigate();

  const role = localStorage.getItem("role");
  const userId = localStorage.getItem("id");
  const queryParams = new URLSearchParams(window.location.search);
  const studentId = queryParams.get("studentId");
  const requestId = queryParams.get("requestId");

  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(urlClassId || "");
  const [title, setTitle] = useState("");
  const [numberOfSets, setNumberOfSets] = useState(studentId ? 1 : 3);
  const [questionsPerSet, setQuestionsPerSet] = useState(10);
  const [questionBankFile, setQuestionBankFile] = useState(null);
  const [retestStudentName, setRetestStudentName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [showFormatGuide, setShowFormatGuide] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [generationMode, setGenerationMode] = useState("manual");

  const [aiConfig, setAiConfig] = useState({
    language: "english",
    difficulty: "medium",
    num_questions: 30,
    num_mcq: 15,
    num_tf_true: 5,
    num_tf_false: 5,
    num_fitb: 5,
  });
  const [aiStatus, setAiStatus] = useState("");
  const [aiQuestions, setAiQuestions] = useState([]);

  const [examConfig, setExamConfig] = useState({
    examType: "UNTIMED",
    durationMinutes: 60,
    startTime: "",
    endTime: "",
    passThreshold: 5,
  });

  const [studentCount, setStudentCount] = useState(0);
  const [loadingStudentCount, setLoadingStudentCount] = useState(false);

  useEffect(() => {
    if (role === "Instructor" && !urlClassId) loadClasses();
    if (studentId) loadStudentName(studentId);
  }, []);

  useEffect(() => {
    if (selectedClassId && !studentId) loadStudentCount(selectedClassId);
    setAiQuestions([]);
    setAiStatus("");
  }, [selectedClassId]);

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
    setAiQuestions([]);
    setAiStatus("");
  }, [numberOfSets, questionsPerSet]);

  const loadClasses = async () => {
    try {
      const data = await classAPI.getAllClasses(userId);
      setClasses(data);
    } catch {
      setMessage("Failed to load classes");
      setMessageType("error");
    }
  };

  const loadStudentName = async (id) => {
    try {
      const userData = await Users.getUserById(id);
      if (userData?.name) {
        setRetestStudentName(userData.name);
        setTitle(`Retest for ${userData.name}`);
      } else {
        setTitle(`Retest for Student #${id}`);
      }
    } catch {
      setTitle(`Retest for Student #${id}`);
    }
  };

  const loadStudentCount = async (classId) => {
    try {
      setLoadingStudentCount(true);
      const students = await classAPI.getStudentsInClass(classId);
      const count = Array.isArray(students) ? students.length : 0;
      setStudentCount(count);
      if (numberOfSets > count && count > 0) setNumberOfSets(count);
    } catch {
      setStudentCount(0);
    } finally {
      setLoadingStudentCount(false);
    }
  };

  const computedTotal = numberOfSets * questionsPerSet;
  const aiSum = aiConfig.num_mcq + aiConfig.num_tf_true + aiConfig.num_tf_false + aiConfig.num_fitb;
  const aiSumValid = aiSum === computedTotal;

  const updateAi = (field, val) => {
    setAiConfig((prev) => ({ ...prev, [field]: val }));
    setAiQuestions([]);
    setAiStatus("");
  };

  const handleManualSubmit = async () => {
    if (role === "Admin") return setMessage("⚠️ Admins cannot create tests."), setMessageType("error");
    if (role !== "Instructor") return setMessage("⚠️ Only Instructors can generate tests."), setMessageType("error");
    if (!title.trim()) return setMessage("❌ Test Name Required"), setMessageType("error");
    if (!selectedClassId) return setMessage("❌ Class Selection Required"), setMessageType("error");
    if (!userId) return setMessage("❌ Authentication Error"), setMessageType("error");
    if (!questionBankFile) return setMessage("❌ Please upload a Question Bank PDF file"), setMessageType("error");
    if (!studentId && studentCount > 0 && numberOfSets > studentCount) {
      setMessage(`❌ Cannot create ${numberOfSets} sets. Maximum is ${studentCount} (number of students in class).`);
      setMessageType("error");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (examConfig.examType === "TIMED" && !examConfig.durationMinutes) {
      return setMessage("❌ Please specify duration for TIMED exam"), setMessageType("error");
    }

    try {
      setLoading(true);
      setMessage("🔄 Processing... Please wait.");
      setMessageType("info");

      const res = await test.addTest(title, userId, selectedClassId, studentId, requestId);
      const newTestId = res.testId;

      const formData = new FormData();
      formData.append("questionBank", questionBankFile);
      formData.append("numberOfSets", numberOfSets);
      formData.append("questionsPerSet", questionsPerSet);
      formData.append("examType", examConfig.examType);
      formData.append("passThreshold", examConfig.passThreshold);
      formData.append("classId", selectedClassId);
      if (examConfig.durationMinutes) formData.append("durationMinutes", examConfig.durationMinutes);
      if (examConfig.startTime) formData.append("startTime", examConfig.startTime);
      if (examConfig.endTime) formData.append("endTime", examConfig.endTime);

      const result = await test.generateSetsFromQuestionBank(newTestId, formData);
      setMessage(`✅ Created ${result.numberOfSets} sets with ${result.questionsPerSet} questions each from ${result.totalQuestions} questions!`);
      setMessageType("success");
      setTimeout(() => navigate(`/${selectedClassId}/docs`), 2000);
    } catch (error) {
      const errorMsg = error.message || "Unknown error";
      if (
        errorMsg.includes("No questions found") ||
        errorMsg.includes("Failed to parse PDF") ||
        errorMsg.includes("corrupted") ||
        errorMsg.includes("Failed to extract text")
      ) {
        setShowFormatModal(true);
      } else {
        setMessage("❌ Failed: " + errorMsg);
        setMessageType("error");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAISubmit = async () => {
    if (role !== "Instructor") return setMessage("⚠️ Only Instructors can generate tests."), setMessageType("error");
    if (!title.trim()) return setMessage("❌ Test Name Required"), setMessageType("error");
    if (!selectedClassId) return setMessage("❌ Class Selection Required"), setMessageType("error");
    if (!aiSumValid) return setMessage(`❌ AI question types must sum to ${computedTotal}. Current sum: ${aiSum}.`), setMessageType("error");
    if (questionsPerSet > computedTotal) {
      return setMessage(`❌ Questions per set (${questionsPerSet}) cannot exceed AI total questions (${computedTotal}).`), setMessageType("error");
    }
    if (!studentId && studentCount > 0 && numberOfSets > studentCount) {
      setMessage(`❌ Cannot create ${numberOfSets} sets. Maximum is ${studentCount} students.`);
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);
      setMessage("🤖 Phase 1/3 — Asking AI to generate questions from class PDFs...");
      setMessageType("info");
      setAiStatus("generating");

      const aiResult = await test.generateAIMCQs(selectedClassId, {
        num_questions: computedTotal,
        num_mcq: aiConfig.num_mcq,
        num_tf_true: aiConfig.num_tf_true,
        num_tf_false: aiConfig.num_tf_false,
        num_fitb: aiConfig.num_fitb,
        language: aiConfig.language,
        difficulty: aiConfig.difficulty,
      });

      const generatedQs = aiResult.questions || [];
      setAiQuestions(generatedQs);
      setAiStatus("done");

      if (generatedQs.length === 0) {
        throw new Error("AI returned 0 questions. Check that the class has uploaded PDFs.");
      }

      setMessage(`✅ AI generated ${generatedQs.length} questions! Phase 2/3 — Creating test...`);
      setMessageType("info");

      const res = await test.addTest(title, userId, selectedClassId, studentId, requestId);
      const newTestId = res.testId;

      setMessage(`⚙️ Phase 3/3 — Distributing questions across ${numberOfSets} test sets...`);
      setMessageType("info");

      const setsResult = await test.generateSetsFromAI(newTestId, {
        questions: generatedQs,
        numberOfSets,
        questionsPerSet,
        examType: examConfig.examType,
        durationMinutes: examConfig.examType === "TIMED" ? examConfig.durationMinutes : null,
        passThreshold: examConfig.passThreshold,
        classId: selectedClassId,
      });

      setMessage(`✅ Done! AI generated ${generatedQs.length} questions → created ${setsResult.numberOfSets} test sets (${setsResult.questionsPerSet} questions each) and assigned to all students.`);
      setMessageType("success");
      setTimeout(() => navigate(`/${selectedClassId}/docs`), 3000);
    } catch (error) {
      setAiStatus("error");
      setMessage("❌ AI generation failed: " + (error.message || "Unknown error"));
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const isAI = generationMode === "ai";

  const msgColors = {
    success: { bg: '#dcfce7', border: '#86efac', text: '#166534' },
    error: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b' },
    info: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  };

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: CREAM, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        @keyframes slideUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes shimmer { 0%{background-position:-200% center;} 100%{background-position:200% center;} }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.5;} }
        @keyframes spin { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
        @keyframes bounceIn { 0%{transform:scale(0.8);opacity:0;} 60%{transform:scale(1.05);} 100%{transform:scale(1);opacity:1;} }
        .slide-up { animation: slideUp 0.5s ease-out forwards; }
        .fade-in { animation: fadeIn 0.35s ease-out forwards; }
        .bounce-in { animation: bounceIn 0.4s ease-out forwards; }
        .gold-text { background:linear-gradient(90deg,#D4AF37,#F7E98E,#D4AF37); background-size:200% auto; animation:shimmer 3s linear infinite; -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; }
        .card { background:white; border-radius:20px; border:1.5px solid rgba(26,5,1,0.06); box-shadow:0 4px 24px rgba(26,5,1,0.06); }
        .input-field { background:#FAEEEB; border:2px solid rgba(26,5,1,0.1); color:#1A0501; border-radius:12px; padding:12px 16px; font-weight:600; font-size:14px; transition:all 0.25s ease; outline:none; width:100%; }
        .input-field:focus { border-color:#D4AF37; box-shadow:0 0 0 3px rgba(212,175,55,0.15); }
        .mode-card { transition:all 0.35s cubic-bezier(0.25,0.46,0.45,0.94); cursor:pointer; border:2px solid transparent; background:white; border-radius:16px; padding:20px; }
        .mode-card:hover { transform:translateY(-3px); box-shadow:0 12px 40px rgba(26,5,1,0.1); }
        .mode-card.active-manual { border-color:#D4AF37; background:linear-gradient(135deg,#fffbeb,white); box-shadow:0 8px 32px rgba(212,175,55,0.2); }
        .mode-card.active-ai { border-color:#7c3aed; background:linear-gradient(135deg,#f5f3ff,white); box-shadow:0 8px 32px rgba(124,58,237,0.2); }
        .btn-submit { transition:all 0.3s ease; border-radius:16px; font-weight:900; font-size:13px; text-transform:uppercase; letter-spacing:0.1em; padding:16px 24px; width:100%; display:flex; align-items:center; justify-content:center; gap:8px; }
        .btn-submit:hover:not(:disabled) { transform:scale(1.02); box-shadow:0 12px 40px rgba(26,5,1,0.3); }
        .btn-submit:disabled { opacity:0.5; cursor:not-allowed; }
        .spin { animation: spin 1s linear infinite; }
        .pulse-ring { animation: pulse 2s ease-in-out infinite; }
        ::-webkit-scrollbar { width:4px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:rgba(26,5,1,0.15); border-radius:10px; }
        .section-header { font-size:9px; font-weight:900; text-transform:uppercase; letter-spacing:0.2em; color:rgba(26,5,1,0.4); margin-bottom:8px; display:block; }
      `}</style>

      <div className="max-w-3xl mx-auto">

        {/* ── Header ── */}
        <div className="slide-up mb-8" style={{ animationDelay: '0ms' }}>
          <button
            onClick={() => navigate(selectedClassId ? `/${selectedClassId}/docs` : "/classes")}
            className="flex items-center gap-2 mb-5 text-sm font-bold transition-all hover:gap-3"
            style={{ color: 'rgba(26,5,1,0.5)' }}
          >
            <FaArrowLeft size={14} />
            Back to {selectedClassId ? "Documents" : "Classes"}
          </button>

          <div className="flex items-center gap-4 mb-4">
            <div className="p-3.5 rounded-2xl shadow-lg" style={{ backgroundColor: DARK }}>
              <FaRandom style={{ color: GOLD }} size={26} />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter" style={{ color: DARK }}>
                {studentId ? "Generate Retest" : "Generate Test"}
              </h1>
              <p className="text-sm mt-0.5 font-medium" style={{ color: 'rgba(26,5,1,0.5)' }}>
                Upload a question bank PDF <em>or</em> let AI generate questions from your class PDFs.
              </p>
            </div>
          </div>

          {studentId && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider"
              style={{ backgroundColor: '#ede9fe', color: '#5b21b6', border: '1.5px solid #c4b5fd' }}>
              <FaMagic size={11} />
              Individual Retest for {retestStudentName || `Student #${studentId}`}
            </div>
          )}

          {/* Message Alert */}
          {message && (
            <div
              className="bounce-in mt-4 p-4 rounded-2xl flex items-center gap-3 border-2"
              style={{
                backgroundColor: msgColors[messageType]?.bg,
                borderColor: msgColors[messageType]?.border,
                color: msgColors[messageType]?.text
              }}
            >
              {messageType === "success" && <FaCheckCircle size={16} />}
              {messageType === "error" && <FiAlertTriangle size={16} />}
              {messageType === "info" && <FiCpu size={16} />}
              <p className="text-sm font-bold">{message}</p>
            </div>
          )}
        </div>

        {/* ── Generation Mode Selector ── */}
        <div className="slide-up grid grid-cols-2 gap-4 mb-6" style={{ animationDelay: '80ms' }}>
          <div
            onClick={() => setGenerationMode("manual")}
            className={`mode-card ${generationMode === "manual" ? "active-manual" : ""}`}
          >
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl flex-shrink-0" style={{
                backgroundColor: generationMode === "manual" ? DARK : '#F3F4F6'
              }}>
                <FaFilePdf size={22} style={{ color: generationMode === "manual" ? GOLD : '#9CA3AF' }} />
              </div>
              <div>
                <p className="font-black text-sm mb-1" style={{ color: generationMode === "manual" ? DARK : '#6B7280' }}>
                  Upload Question Bank
                </p>
                <p className="text-xs leading-relaxed" style={{ color: 'rgba(26,5,1,0.4)' }}>
                  Upload your own PDF with pre-written questions.
                </p>
              </div>
            </div>
          </div>

          <div
            onClick={() => setGenerationMode("ai")}
            className={`mode-card ${generationMode === "ai" ? "active-ai" : ""}`}
          >
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl flex-shrink-0" style={{
                backgroundColor: generationMode === "ai" ? '#7c3aed' : '#F3F4F6'
              }}>
                <FaRobot size={22} style={{ color: generationMode === "ai" ? 'white' : '#9CA3AF' }} />
              </div>
              <div>
                <p className="font-black text-sm mb-1" style={{ color: generationMode === "ai" ? '#5b21b6' : '#6B7280' }}>
                  AI Generate
                </p>
                <p className="text-xs leading-relaxed" style={{ color: 'rgba(26,5,1,0.4)' }}>
                  Let AI create questions from your class PDFs automatically.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── AI Warning ── */}
        {isAI && !selectedClassId && (
          <div className="slide-up mb-5 p-4 rounded-2xl flex items-center gap-3" style={{ backgroundColor: '#fffbeb', border: '2px solid #fde68a' }}>
            <FiZap className="text-yellow-600" size={18} />
            <p className="text-sm text-yellow-800 font-bold">
              Please select a class before using AI generation — the AI reads PDFs uploaded to that class.
            </p>
          </div>
        )}

        {/* ── Main Form Card ── */}
        <div className="slide-up card p-8 space-y-7" style={{ animationDelay: '160ms' }}>

          {/* Class Selection */}
          {role === "Instructor" && !urlClassId && (
            <div>
              <label className="section-header">Select Class *</label>
              <select
                className="input-field"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="">— Select Class —</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.class_name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Test Name */}
          <div>
            <label className="section-header">Test Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g., Map Reading Mid-Term"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="h-px" style={{ backgroundColor: 'rgba(26,5,1,0.06)' }} />

          {/* MANUAL: Upload */}
          {!isAI && (
            <div className="p-6 rounded-2xl space-y-4" style={{ background: 'linear-gradient(135deg, #fdf4ff, #faf5ff)', border: '2px solid #e9d5ff' }}>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl" style={{ backgroundColor: '#7c3aed' }}>
                  <FaFilePdf className="text-white" size={20} />
                </div>
                <div>
                  <p className="font-black text-base" style={{ color: '#5b21b6' }}>Upload Question Bank PDF *</p>
                  <p className="text-xs" style={{ color: 'rgba(91,33,182,0.6)' }}>Single PDF with all your pre-written questions</p>
                </div>
              </div>

              <div className="p-4 rounded-xl" style={{ backgroundColor: 'white', border: '2px dashed #c4b5fd' }}>
                <input
                  type="file"
                  accept=".pdf"
                  className="block w-full text-sm cursor-pointer"
                  style={{ color: 'rgba(26,5,1,0.5)' }}
                  onChange={(e) => setQuestionBankFile(e.target.files[0])}
                />
                {questionBankFile && (
                  <div className="mt-3 flex items-center gap-2 font-bold text-sm" style={{ color: '#059669' }}>
                    <FiCheck size={16} />
                    {questionBankFile.name}
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowFormatGuide(!showFormatGuide)}
                className="text-xs font-black uppercase tracking-wider px-4 py-2 rounded-xl transition-all hover:scale-105"
                style={{ backgroundColor: DARK, color: GOLD }}
              >
                {showFormatGuide ? "Hide" : "Show"} PDF Format Guide
              </button>

              {showFormatGuide && (
                <div className="fade-in p-4 rounded-xl" style={{ backgroundColor: 'white', border: '1.5px solid #e9d5ff' }}>
                  <h3 className="font-black mb-3 text-sm" style={{ color: DARK }}>Correct Format Example:</h3>
                  <div className="p-4 rounded-lg font-mono text-xs space-y-1.5" style={{ backgroundColor: '#1e1e1e', color: '#d4d4d4' }}>
                    <div><span style={{ color: GOLD }}>1.</span> What is the capital of France?</div>
                    <div className="ml-4"><span style={{ color: '#4ec9b0' }}>A.</span> London</div>
                    <div className="ml-4"><span style={{ color: '#4ec9b0' }}>B.</span> Paris</div>
                    <div className="ml-4"><span style={{ color: '#4ec9b0' }}>C.</span> Berlin</div>
                    <div className="ml-4"><span style={{ color: '#4ec9b0' }}>D.</span> Madrid</div>
                    <div className="ml-4"><span style={{ color: '#c586c0' }}>Answer:</span> B</div>
                  </div>
                  <ul className="mt-3 text-xs space-y-1.5" style={{ color: 'rgba(26,5,1,0.6)' }}>
                    {['Start each question with a number followed by a period (1., 2., 3...)',
                      'Options must start with A., B., C., or D.',
                      'Each answer on a new line starting with "Answer:"',
                      'PDF must contain selectable text (not a scanned image)'].map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span style={{ color: GOLD }}>•</span> {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* AI MODE: Config */}
          {isAI && (
            <div className="p-6 rounded-2xl space-y-5" style={{ background: 'linear-gradient(135deg, #f5f3ff, #ede9fe)', border: '2px solid #c4b5fd' }}>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl" style={{ backgroundColor: '#7c3aed' }}>
                  <FaBrain className="text-white" size={20} />
                </div>
                <p className="text-xs font-bold" style={{ color: '#5b21b6' }}>
                  AI will read PDFs uploaded to the selected class and generate questions automatically.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="section-header" style={{ color: 'rgba(91,33,182,0.7)' }}>Language</label>
                  <select
                    className="input-field"
                    style={{ borderColor: '#c4b5fd' }}
                    value={aiConfig.language}
                    onChange={(e) => updateAi("language", e.target.value)}
                  >
                    <option value="english">English</option>
                    <option value="hindi">Hindi</option>
                    <option value="roman-hindi">Roman Hindi</option>
                  </select>
                </div>
                <div>
                  <label className="section-header" style={{ color: 'rgba(91,33,182,0.7)' }}>Difficulty</label>
                  <select
                    className="input-field"
                    style={{ borderColor: '#c4b5fd' }}
                    value={aiConfig.difficulty}
                    onChange={(e) => updateAi("difficulty", e.target.value)}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              {/* Total Banner */}
              <div className="flex items-center gap-3 p-4 rounded-xl" style={{ backgroundColor: 'white', border: '2px solid #c4b5fd' }}>
                <span className="text-2xl">⚡</span>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-black" style={{ color: '#5b21b6' }}>{numberOfSets} sets</span>
                  <span style={{ color: '#c4b5fd' }}>×</span>
                  <span className="font-black" style={{ color: '#5b21b6' }}>{questionsPerSet} q/set</span>
                  <span style={{ color: '#c4b5fd' }}>=</span>
                  <span className="text-2xl font-black" style={{ color: '#7c3aed' }}>{computedTotal}</span>
                  <span className="font-bold text-sm" style={{ color: '#6d28d9' }}>total questions from AI</span>
                </div>
              </div>

              {/* Question type breakdown */}
              <div className="p-4 rounded-xl" style={{ backgroundColor: 'white', border: '1.5px solid #e9d5ff' }}>
                <p className="text-xs font-black uppercase tracking-wider mb-3" style={{ color: '#5b21b6' }}>Question Type Breakdown</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { key: "num_mcq", label: "MCQ" },
                    { key: "num_tf_true", label: "True (T/F)" },
                    { key: "num_tf_false", label: "False (T/F)" },
                    { key: "num_fitb", label: "Fill in Blank" },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="text-[9px] font-black uppercase tracking-wider block mb-1.5" style={{ color: 'rgba(91,33,182,0.6)' }}>{label}</label>
                      <input
                        type="number"
                        min="0"
                        className="input-field text-center"
                        style={{ borderColor: '#c4b5fd', padding: '8px' }}
                        value={aiConfig[key]}
                        onChange={(e) => updateAi(key, parseInt(e.target.value) || 0)}
                      />
                    </div>
                  ))}
                </div>
                <div className={`mt-3 flex items-center gap-2 text-xs font-bold ${aiSumValid ? "text-green-700" : "text-red-600"}`}>
                  {aiSumValid ? <FiCheck size={14} /> : <FiAlertTriangle size={14} />}
                  Sum: {aiSum} / {aiConfig.num_questions}
                  {!aiSumValid && ` — must equal ${aiConfig.num_questions}`}
                </div>
              </div>

              {aiStatus === "done" && aiQuestions.length > 0 && (
                <div className="flex items-center gap-2 p-3 rounded-xl" style={{ backgroundColor: '#dcfce7', border: '1.5px solid #86efac' }}>
                  <FaCheckCircle className="text-green-600" />
                  <span className="text-sm font-bold text-green-800">✅ {aiQuestions.length} questions generated and ready!</span>
                </div>
              )}
              {aiStatus === "generating" && (
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: '#eff6ff', border: '1.5px solid #93c5fd' }}>
                  <div className="w-5 h-5 rounded-full border-2 border-blue-500 border-t-transparent spin" />
                  <span className="text-sm font-bold text-blue-800">AI is reading class PDFs... (may take 1–3 minutes)</span>
                </div>
              )}
            </div>
          )}

          <div className="h-px" style={{ backgroundColor: 'rgba(26,5,1,0.06)' }} />

          {/* Sets + Questions per Set */}
          <div className={`grid grid-cols-1 ${!studentId ? "md:grid-cols-2" : ""} gap-6`}>
            {!studentId && (
              <div>
                <label className="section-header">Number of Sets *</label>
                <input
                  type="number"
                  min="1"
                  max={studentCount > 0 ? studentCount : 26}
                  className={`input-field ${studentCount > 0 && numberOfSets > studentCount ? "!border-red-400" : ""}`}
                  value={numberOfSets}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 0;
                    const maxSets = studentCount > 0 ? studentCount : 26;
                    if (val > maxSets && studentCount > 0) {
                      setNumberOfSets(val);
                      setMessage(`⚠️ Warning: Maximum ${studentCount} sets for ${studentCount} student${studentCount !== 1 ? "s" : ""}!`);
                      setMessageType("error");
                    } else if (val > 0) {
                      setNumberOfSets(val);
                      if (message.includes("Warning:")) setMessage("");
                    }
                  }}
                  disabled={loadingStudentCount}
                />
                <p className={`text-xs mt-1.5 font-bold ${studentCount > 0 && numberOfSets > studentCount ? "text-red-600" : "text-gray-500"}`}>
                  {studentCount > 0
                    ? numberOfSets > studentCount
                      ? `⚠️ Exceeds limit! Maximum ${studentCount} sets allowed`
                      : `Max ${studentCount} sets (${studentCount} student${studentCount !== 1 ? "s" : ""} in class)`
                    : "How many different test variations (Set A, B, C...)"}
                </p>
              </div>
            )}

            <div>
              <label className="section-header">Questions Per Set *</label>
              <input
                type="number"
                min="1"
                max={isAI ? aiConfig.num_questions : undefined}
                className="input-field"
                value={questionsPerSet}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val > 0) setQuestionsPerSet(val);
                }}
              />
              <p className="text-xs text-gray-500 mt-1.5 font-medium">
                How many questions each student will receive
                {isAI && ` (AI generates ${aiConfig.num_questions} total)`}
              </p>
            </div>
          </div>

          {/* Config Summary */}
          <div className="p-4 rounded-2xl" style={{ backgroundColor: '#eff6ff', border: '2px solid #bfdbfe' }}>
            <div className="flex items-start gap-3">
              <FiActivity className="text-blue-600 mt-0.5" size={18} />
              <div className="text-sm text-blue-900">
                <p className="font-black mb-2 text-xs uppercase tracking-wider">Configuration Summary</p>
                <ul className="space-y-1">
                  {isAI ? (
                    <>
                      <li className="text-xs">• AI will generate <strong>{aiConfig.num_questions} questions</strong> from class PDFs</li>
                      <li className="text-xs">• Questions across <strong>{numberOfSets} test sets</strong></li>
                      <li className="text-xs">• Each student receives <strong>{questionsPerSet} questions</strong></li>
                      <li className="text-xs">• Language: <strong>{aiConfig.language}</strong> | Difficulty: <strong>{aiConfig.difficulty}</strong></li>
                    </>
                  ) : studentId ? (
                    <>
                      <li className="text-xs">• Creating <strong>1 test set</strong> for individual student</li>
                      <li className="text-xs">• The set will have <strong>{questionsPerSet} questions</strong></li>
                      <li className="text-xs">• Questions will be <strong>randomly selected</strong> from your question bank</li>
                    </>
                  ) : (
                    <>
                      <li className="text-xs">• You will create <strong>{numberOfSets} different test sets</strong></li>
                      <li className="text-xs">• Each set will have <strong>{questionsPerSet} questions</strong></li>
                      <li className="text-xs">• Questions randomly selected and <strong>randomly assigned</strong> to students</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>

          <div className="h-px" style={{ backgroundColor: 'rgba(26,5,1,0.06)' }} />

          {/* Exam Config */}
          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="section-header">Exam Type</label>
              <select
                className="input-field"
                value={examConfig.examType}
                onChange={(e) => setExamConfig({ ...examConfig, examType: e.target.value })}
              >
                <option value="UNTIMED">Untimed (Practice)</option>
                <option value="TIMED">Timed (Duration)</option>
              </select>
            </div>
            <div>
              <label className="section-header">Pass Threshold (Questions)</label>
              <input
                type="number"
                min="1"
                className="input-field"
                value={examConfig.passThreshold}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  setExamConfig({ ...examConfig, passThreshold: val >= 1 ? val : 1 });
                }}
              />
            </div>
          </div>

          {examConfig.examType === "TIMED" && (
            <div className="fade-in p-4 rounded-2xl flex items-center gap-4" style={{ backgroundColor: '#eff6ff', border: '1.5px solid #93c5fd' }}>
              <FiClock className="text-blue-600 flex-shrink-0" size={22} />
              <div className="flex-1">
                <label className="section-header text-blue-700">Duration (Minutes)</label>
                <input
                  type="number"
                  min="1"
                  className="input-field"
                  style={{ borderColor: '#93c5fd' }}
                  value={examConfig.durationMinutes}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setExamConfig({ ...examConfig, durationMinutes: val >= 1 ? val : 1 });
                  }}
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={isAI ? handleAISubmit : handleManualSubmit}
            disabled={loading || (isAI && !aiSumValid)}
            className="btn-submit"
            style={{
              backgroundColor: isAI ? '#7c3aed' : DARK,
              color: isAI ? 'white' : GOLD,
            }}
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full spin" />
                {isAI ? "Generating with AI..." : "Creating Test Sets..."}
              </>
            ) : isAI ? (
              <>
                <FaBrain size={20} />
                Generate AI Questions & Create {numberOfSets} Test Set{numberOfSets !== 1 ? "s" : ""}
              </>
            ) : (
              <>
                <FiUpload size={20} />
                {studentId ? "Create Retest Sets" : "Create Test Sets from Question Bank"}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Format Error Modal */}
      {showFormatModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ backgroundColor: 'rgba(26,5,1,0.6)', backdropFilter: 'blur(10px)' }}>
          <div className="bounce-in w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl" style={{ backgroundColor: 'white' }}>
            <div className="p-6" style={{ background: `linear-gradient(135deg, ${DARK}, #3d0c04)` }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-white">
                  <FiActivity size={24} style={{ color: GOLD }} />
                  <div>
                    <h2 className="font-black text-lg">Invalid PDF Format</h2>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>Your PDF doesn't match the required format</p>
                  </div>
                </div>
                <button onClick={() => setShowFormatModal(false)} className="p-2 rounded-xl hover:bg-white/10 transition-all" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  <FiX size={18} />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl" style={{ backgroundColor: '#fef2f2', border: '1.5px solid #fca5a5' }}>
                <h3 className="font-black text-sm text-red-900 mb-2">What went wrong?</h3>
                <ul className="text-xs text-red-800 space-y-1.5">
                  {["The PDF format doesn't match our requirements",
                    "The PDF is a scanned image (text must be selectable)",
                    "Questions are not numbered correctly (must use 1., 2., 3...)",
                    "Options don't start with A., B., C., D.",
                    "Answer lines are missing or incorrectly formatted"].map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-red-500 font-black">•</span> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setShowFormatModal(false); setShowFormatGuide(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className="flex-1 px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:scale-105"
                  style={{ backgroundColor: DARK, color: GOLD }}
                >
                  View Format Guide
                </button>
                <button
                  onClick={() => setShowFormatModal(false)}
                  className="px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:bg-gray-100"
                  style={{ backgroundColor: CREAM, color: DARK }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenerateTest;
