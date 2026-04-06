import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { classAPI } from "../entities/class";
import test from "../entities/test";
import Users from "../entities/users";
import {
  FaCheckCircle, FaArrowLeft, FaRandom, FaRobot, FaBrain, FaBookOpen,
} from "react-icons/fa";
import {
  FiClock, FiActivity, FiZap, FiCpu, FiAlertTriangle, FiDatabase,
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

  // ── Core state ───────────────────────────────────────────────────────────────
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(urlClassId || "");
  const [title, setTitle] = useState("");
  const [numberOfSets, setNumberOfSets] = useState(studentId ? 1 : 3);
  const [questionsPerSet, setQuestionsPerSet] = useState(10);
  const [retestStudentName, setRetestStudentName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [studentCount, setStudentCount] = useState(0);
  const [loadingStudentCount, setLoadingStudentCount] = useState(false);

  // ── AI config ────────────────────────────────────────────────────────────────
  const [aiConfig, setAiConfig] = useState({
    difficulty: "medium",
    mcq_count: 10,
    fill_blank_count: 0,
    true_false_count: 0,
    topic_focus: "",
  });
  const [aiStatus, setAiStatus] = useState(""); // "" | "generating" | "done" | "error"
  const [generatedCount, setGeneratedCount] = useState(0);
  const [usedDocs, setUsedDocs] = useState([]);

  // ── Exam config ──────────────────────────────────────────────────────────────
  const [examConfig, setExamConfig] = useState({
    examType: "UNTIMED",
    durationMinutes: 60,
    passThreshold: 5,
  });

  // ── Computed ─────────────────────────────────────────────────────────────────
  const totalAiQuestions = (aiConfig.mcq_count || 0) + (aiConfig.fill_blank_count || 0) + (aiConfig.true_false_count || 0);

  // ── Effects ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (role === "Instructor" && !urlClassId) loadClasses();
    if (studentId) loadStudentName(studentId);
  }, []);

  useEffect(() => {
    if (selectedClassId && !studentId) loadStudentCount(selectedClassId);
    setAiStatus("");
    setGeneratedCount(0);
    setUsedDocs([]);
  }, [selectedClassId]);

  useEffect(() => {
    setAiStatus("");
    setGeneratedCount(0);
  }, [numberOfSets, questionsPerSet]);

  // ── Loaders ──────────────────────────────────────────────────────────────────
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

  const updateAi = (field, val) => {
    setAiConfig(prev => ({ ...prev, [field]: val }));
    setAiStatus("");
    setGeneratedCount(0);
  };

  // ── Submit ────────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (role !== "Instructor") return setMessage("⚠️ Only Instructors can generate tests."), setMessageType("error");
    if (!title.trim()) return setMessage("❌ Test Name is required."), setMessageType("error");
    if (!selectedClassId) return setMessage("❌ Please select a class."), setMessageType("error");
    if (totalAiQuestions < 1) return setMessage("❌ Total questions must be at least 1."), setMessageType("error");
    if (questionsPerSet > totalAiQuestions) {
      return setMessage(`❌ Questions per set (${questionsPerSet}) cannot exceed total questions (${totalAiQuestions}).`), setMessageType("error");
    }
    if (!studentId && studentCount > 0 && numberOfSets > studentCount) {
      setMessage(`❌ Cannot create ${numberOfSets} sets — only ${studentCount} student(s) in class.`);
      setMessageType("error");
      return;
    }
    if (examConfig.examType === "TIMED" && !examConfig.durationMinutes) {
      return setMessage("❌ Please specify duration for TIMED exam."), setMessageType("error");
    }

    try {
      setLoading(true);
      setAiStatus("generating");
      setMessage(`🤖 Phase 1/3 — Extracting text from class PDFs and generating questions with AI…`);
      setMessageType("info");

      // Step 1: Extract text from all class docs → AI generates questions split into sets
      // Returns: { sets: [{set_number, questions:[{question_text,type,answer,options}]}], used_docs, failed_docs }
      const aiResult = await test.generateFromClassDocs(selectedClassId, {
        difficulty: aiConfig.difficulty,
        number_of_sets: numberOfSets,
        questions_per_set: questionsPerSet,
        question_types: [
          ...(aiConfig.mcq_count > 0 ? ['mcq'] : []),
          ...(aiConfig.fill_blank_count > 0 ? ['fill_in_the_blank'] : []),
          ...(aiConfig.true_false_count > 0 ? ['true_false'] : []),
        ],
        topic_focus: aiConfig.topic_focus,
      });

      const generatedSets = aiResult.sets || [];
      const flatQs = generatedSets.flatMap(s => s.questions || []);
      const docs = aiResult.used_docs || [];

      setGeneratedCount(flatQs.length);
      setUsedDocs(docs);
      setAiStatus("done");

      if (flatQs.length === 0) throw new Error("AI returned 0 questions. Ensure the class has PDFs with selectable text uploaded.");

      setMessage(`✅ AI generated ${flatQs.length} questions from ${docs.length} doc(s). Phase 2/3 — Creating test record…`);
      setMessageType("info");

      // Step 2: Create test record
      const res = await test.addTest(title, userId, selectedClassId, studentId, requestId);
      const newTestId = res.testId;

      setMessage(`⚙️ Phase 3/3 — Saving ${generatedSets.length} set(s) to database and assigning to students…`);
      setMessageType("info");

      // Step 3: Save AI-divided sets directly (one DB test_set per AI set)
      await test.createFromAISets(newTestId, {
        sets: generatedSets,
        examType: examConfig.examType,
        passThreshold: examConfig.passThreshold,
        classId: selectedClassId,
        durationMinutes: examConfig.examType === "TIMED" ? examConfig.durationMinutes : null,
      });

      setMessage(
        `✅ Done! Created ${generatedSets.length} test set(s) with ${flatQs.length} questions` +
        (docs.length > 0 ? ` from ${docs.length} class document(s)` : "") +
        ` — assigned to all students.`
      );
      setMessageType("success");
      setTimeout(() => navigate(`/${selectedClassId}/docs`), 3000);
    } catch (error) {
      setAiStatus("error");
      setMessage("❌ Generation failed: " + (error.message || "Unknown error"));
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  // ── Message colors ────────────────────────────────────────────────────────────
  const msgColors = {
    success: { bg: '#dcfce7', border: '#86efac', text: '#166534' },
    error: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b' },
    info: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: CREAM, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        @keyframes slideUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes shimmer { 0%{background-position:-200% center;} 100%{background-position:200% center;} }
        @keyframes spin { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
        @keyframes bounceIn { 0%{transform:scale(0.8);opacity:0;} 60%{transform:scale(1.05);} 100%{transform:scale(1);opacity:1;} }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:.4;} }
        .slide-up { animation: slideUp 0.5s ease-out forwards; }
        .fade-in  { animation: fadeIn 0.35s ease-out forwards; }
        .bounce-in { animation: bounceIn 0.4s ease-out forwards; }
        .card { background:white; border-radius:20px; border:1.5px solid rgba(26,5,1,0.06); box-shadow:0 4px 24px rgba(26,5,1,0.06); }
        .input-field { background:#FAEEEB; border:2px solid rgba(26,5,1,0.1); color:#1A0501; border-radius:12px; padding:12px 16px; font-weight:600; font-size:14px; transition:all 0.25s ease; outline:none; width:100%; }
        .input-field:focus { border-color:#059669; box-shadow:0 0 0 3px rgba(5,150,105,0.12); }
        .btn-submit { transition:all 0.3s ease; border-radius:16px; font-weight:900; font-size:13px; text-transform:uppercase; letter-spacing:0.1em; padding:16px 24px; width:100%; display:flex; align-items:center; justify-content:center; gap:8px; }
        .btn-submit:hover:not(:disabled) { transform:scale(1.02); box-shadow:0 12px 40px rgba(5,150,105,0.35); }
        .btn-submit:disabled { opacity:0.5; cursor:not-allowed; }
        .spin { animation: spin 1s linear infinite; }
        .section-header { font-size:9px; font-weight:900; text-transform:uppercase; letter-spacing:0.2em; color:rgba(26,5,1,0.4); margin-bottom:8px; display:block; }
        ::-webkit-scrollbar { width:4px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:rgba(26,5,1,0.15); border-radius:10px; }
        .phase-step { display:flex; align-items:center; gap:12px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:700; }
      `}</style>

      <div className="max-w-3xl mx-auto">

        {/* ── Header ── */}
        <div className="slide-up mb-8">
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
                AI reads your class PDFs and automatically generates exam question sets.
              </p>
            </div>
          </div>

          {studentId && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider"
              style={{ backgroundColor: '#ede9fe', color: '#5b21b6', border: '1.5px solid #c4b5fd' }}>
              <FaRandom size={11} />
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

        {/* ── Main Form Card ── */}
        <div className="slide-up card p-8 space-y-7" style={{ animationDelay: '80ms' }}>

          {/* How it works banner */}
          <div className="p-4 rounded-2xl flex items-start gap-4" style={{ background: 'linear-gradient(135deg,#f0fdf4,#ecfdf5)', border: '2px solid #6ee7b7' }}>
            <div className="p-2 rounded-xl flex-shrink-0" style={{ backgroundColor: '#059669' }}>
              <FaBrain className="text-white" size={18} />
            </div>
            <div>
              <p className="font-black text-sm mb-1" style={{ color: '#065f46' }}>AI from Class PDFs</p>
              <div className="flex items-center gap-3 flex-wrap">
                {["Extract text from class PDFs", "→ Send to AI API", "→ Generate question sets", "→ Assign to students"].map((step, i) => (
                  <span key={i} className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: 'white', color: '#059669', border: '1.5px solid #6ee7b7' }}>
                    {step}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="h-px" style={{ backgroundColor: 'rgba(26,5,1,0.06)' }} />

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

          {/* Retest auto-class pill */}
          {urlClassId && (
            <div className="flex items-center gap-2 p-3 rounded-xl" style={{ backgroundColor: '#f0fdf4', border: '1.5px solid #6ee7b7' }}>
              <FiDatabase size={14} style={{ color: '#059669' }} />
              <p className="text-xs font-bold" style={{ color: '#065f46' }}>
                {studentId ? "✅ Class auto-selected from retest request — " : "✅ Class set from URL — "}
                will use all PDFs uploaded to this class.
              </p>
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

          {/* ── AI Configuration ── */}
          <div className="p-6 rounded-2xl space-y-5" style={{ background: 'linear-gradient(135deg,#f0fdf4,#ecfdf5)', border: '2px solid #6ee7b7' }}>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl" style={{ backgroundColor: '#059669' }}>
                <FaBookOpen className="text-white" size={18} />
              </div>
              <div>
                <p className="font-black text-sm" style={{ color: '#065f46' }}>Question Generation Config</p>
                <p className="text-xs" style={{ color: 'rgba(6,95,70,0.6)' }}>Configure what kind of questions AI should generate</p>
              </div>
            </div>

            {/* Difficulty */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="section-header" style={{ color: 'rgba(6,95,70,0.7)' }}>Difficulty</label>
                <select className="input-field" style={{ borderColor: '#6ee7b7' }}
                  value={aiConfig.difficulty}
                  onChange={(e) => updateAi("difficulty", e.target.value)}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="section-header" style={{ color: 'rgba(6,95,70,0.7)' }}>MCQ Count</label>
                <input type="number" min="0" max="100" className="input-field text-center"
                  style={{ borderColor: '#6ee7b7' }}
                  value={aiConfig.mcq_count}
                  onChange={(e) => updateAi("mcq_count", Math.max(0, parseInt(e.target.value) || 0))} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="section-header" style={{ color: 'rgba(6,95,70,0.7)' }}>Fill-in-Blank Count</label>
                <input type="number" min="0" className="input-field text-center"
                  style={{ borderColor: '#6ee7b7' }}
                  value={aiConfig.fill_blank_count}
                  onChange={(e) => updateAi("fill_blank_count", Math.max(0, parseInt(e.target.value) || 0))} />
              </div>
              <div>
                <label className="section-header" style={{ color: 'rgba(6,95,70,0.7)' }}>True/False Count</label>
                <input type="number" min="0" className="input-field text-center"
                  style={{ borderColor: '#6ee7b7' }}
                  value={aiConfig.true_false_count}
                  onChange={(e) => updateAi("true_false_count", Math.max(0, parseInt(e.target.value) || 0))} />
              </div>
            </div>

            <div>
              <label className="section-header" style={{ color: 'rgba(6,95,70,0.7)' }}>Topic Focus <span style={{ fontWeight: 400 }}>(optional)</span></label>
              <input type="text" className="input-field"
                style={{ borderColor: '#6ee7b7' }}
                placeholder="e.g. Grid References, Contour Lines…"
                value={aiConfig.topic_focus}
                onChange={(e) => updateAi("topic_focus", e.target.value)} />
            </div>

            {/* Question total banner */}
            <div className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: 'white', border: '2px solid #6ee7b7' }}>
              <span className="text-xl">⚡</span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-black text-sm" style={{ color: '#059669' }}>{totalAiQuestions} total questions</span>
                <span className="text-xs" style={{ color: '#6ee7b7' }}>→</span>
                <span className="text-xs font-bold" style={{ color: '#059669' }}>
                  MCQ: {aiConfig.mcq_count} · Fill: {aiConfig.fill_blank_count} · T/F: {aiConfig.true_false_count}
                </span>
              </div>
            </div>

            {/* Status feedback */}
            {aiStatus === "generating" && (
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: '#f0fdf4', border: '1.5px solid #86efac' }}>
                <div className="w-5 h-5 rounded-full border-2 border-green-500 border-t-transparent spin" />
                <span className="text-sm font-bold text-green-800">AI is reading class PDFs… (may take 2–5 minutes)</span>
              </div>
            )}
            {aiStatus === "done" && generatedCount > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 p-3 rounded-xl" style={{ backgroundColor: '#dcfce7', border: '1.5px solid #86efac' }}>
                  <FaCheckCircle className="text-green-600" />
                  <span className="text-sm font-bold text-green-800">✅ {generatedCount} questions generated from {usedDocs.length} class document(s)!</span>
                </div>
                {usedDocs.length > 0 && (
                  <p className="text-xs text-green-700 pl-2">Docs used: {usedDocs.join(", ")}</p>
                )}
              </div>
            )}
          </div>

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
                    const val = parseInt(e.target.value) || 1;
                    const maxSets = studentCount > 0 ? studentCount : 26;
                    setNumberOfSets(val);
                    if (val > maxSets && studentCount > 0) {
                      setMessage(`⚠️ Warning: Maximum ${studentCount} sets for ${studentCount} student(s)!`);
                      setMessageType("error");
                    } else if (message.includes("Warning:")) {
                      setMessage("");
                    }
                  }}
                  disabled={loadingStudentCount}
                />
                <p className={`text-xs mt-1.5 font-bold ${studentCount > 0 && numberOfSets > studentCount ? "text-red-600" : "text-gray-500"}`}>
                  {studentCount > 0
                    ? numberOfSets > studentCount
                      ? `⚠️ Exceeds limit! Maximum ${studentCount} sets`
                      : `Max ${studentCount} sets (${studentCount} student${studentCount !== 1 ? "s" : ""} in class)`
                    : "How many different test variations (Set A, B, C…)"}
                </p>
              </div>
            )}

            <div>
              <label className="section-header">Questions Per Set *</label>
              <input
                type="number"
                min="1"
                className="input-field"
                value={questionsPerSet}
                onChange={(e) => { const val = parseInt(e.target.value); if (val > 0) setQuestionsPerSet(val); }}
              />
              <p className="text-xs text-gray-500 mt-1.5 font-medium">How many questions each student will receive</p>
            </div>
          </div>

          {/* Config Summary */}
          <div className="p-4 rounded-2xl" style={{ backgroundColor: '#eff6ff', border: '2px solid #bfdbfe' }}>
            <div className="flex items-start gap-3">
              <FiActivity className="text-blue-600 mt-0.5" size={18} />
              <div className="text-sm text-blue-900">
                <p className="font-black mb-2 text-xs uppercase tracking-wider">Generation Summary</p>
                <ul className="space-y-1">
                  <li className="text-xs">• AI reads <strong>all PDF documents</strong> uploaded to the selected class</li>
                  <li className="text-xs">• Generates <strong>{totalAiQuestions} questions</strong> (difficulty: <strong>{aiConfig.difficulty}</strong>)</li>
                  {!studentId && <li className="text-xs">• Distributes into <strong>{numberOfSets} test set(s)</strong> — one per student</li>}
                  <li className="text-xs">• Each student receives <strong>{questionsPerSet} questions</strong></li>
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
                type="number" min="1"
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
                  type="number" min="1"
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

          {/* ── Submit Button ── */}
          <button
            onClick={handleSubmit}
            disabled={loading || !selectedClassId || totalAiQuestions < 1}
            className="btn-submit"
            style={{ backgroundColor: '#059669', color: 'white' }}
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full spin" />
                {aiStatus === "generating"
                  ? "AI Reading Class PDFs…"
                  : "Saving Test Sets…"}
              </>
            ) : (
              <>
                <FaBrain size={20} />
                Generate {totalAiQuestions} Questions from Class PDFs
              </>
            )}
          </button>

        </div>
      </div>
    </div>
  );
};

export default GenerateTest;
