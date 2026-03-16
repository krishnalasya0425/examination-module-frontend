import React, { useState, useEffect, useRef } from "react";
import testAPI from "../entities/test";
import classAPI from "../entities/class";
import {
    FiX,
    FiZap,
    FiCheckCircle,
    FiAlertCircle,
    FiAlertTriangle,
    FiSettings,
    FiFileText,
    FiList,
    FiClock,
    FiAward,
    FiRefreshCw,
    FiChevronDown,
    FiChevronUp,
    FiInfo,
} from "react-icons/fi";
import { FaFilePdf, FaRobot, FaBrain, FaMagic } from "react-icons/fa";

/* ─────────────────────────────────────────────────────────────────────────────
   AIGenerateModal
   Props:
     classId   - ID of the currently selected class
     testId    - optional; if provided, questions are auto-saved to this test
     onClose   - callback to close the modal
     onSuccess - callback(questions) called when generation succeeds
   ─────────────────────────────────────────────────────────────────────────── */
const AIGenerateModal = ({ classId, testId, onClose, onSuccess }) => {
    // ── Phase tracking ────────────────────────────────────────────────────────
    // "check"  → checking PDFs existence
    // "no_pdf" → no PDF found popup
    // "config" → configuration form
    // "loading"→ AI is generating
    // "done"   → results preview
    // "error"  → generation error
    const [phase, setPhase] = useState("check");

    // ── PDF info ──────────────────────────────────────────────────────────────
    const [classPdfs, setClassPdfs] = useState([]);

    // ── Generation config ─────────────────────────────────────────────────────
    const [numQuestions, setNumQuestions] = useState(6);
    const [numMcq, setNumMcq] = useState(3);
    const [numTfTrue, setNumTfTrue] = useState(1);
    const [numTfFalse, setNumTfFalse] = useState(1);
    const [numFitb, setNumFitb] = useState(1);
    const [language, setLanguage] = useState("english");
    const [difficulty, setDifficulty] = useState("medium");
    const [showAdvanced, setShowAdvanced] = useState(false);

    // ── Results ───────────────────────────────────────────────────────────────
    const [generatedQuestions, setGeneratedQuestions] = useState([]);
    const [pdfsUsed, setPdfsUsed] = useState([]);
    const [errorMsg, setErrorMsg] = useState("");

    // ── Progress animation ────────────────────────────────────────────────────
    const [loadingStep, setLoadingStep] = useState(0);
    const stepTimerRef = useRef(null);

    const LOADING_STEPS = [
        { icon: "📄", text: "Reading class PDFs…" },
        { icon: "🔍", text: "Extracting text & building context…" },
        { icon: "🧠", text: "AI is crafting questions from your material…" },
        { icon: "✅", text: "Validating & packaging questions…" },
    ];

    // Keep cycling through steps while loading
    useEffect(() => {
        if (phase === "loading") {
            stepTimerRef.current = setInterval(() => {
                setLoadingStep((s) => (s + 1) % LOADING_STEPS.length);
            }, 3500);
        }
        return () => clearInterval(stepTimerRef.current);
    }, [phase]);

    // ── On mount: check PDFs ──────────────────────────────────────────────────
    useEffect(() => {
        checkClassPdfs();
    }, [classId]);

    const checkClassPdfs = async () => {
        try {
            setPhase("check");
            const res = await classAPI.getDocs(classId);
            const docs = res.docs || [];
            const pdfs = docs.filter((d) => d.file_type?.includes("pdf"));
            setClassPdfs(pdfs);
            if (pdfs.length === 0) {
                setPhase("no_pdf");
            } else {
                setPhase("config");
            }
        } catch (err) {
            console.error("Failed to check PDFs:", err);
            setPhase("no_pdf"); // Treat as no PDFs if fetch fails
        }
    };

    // ── Derived: validate question sum ────────────────────────────────────────
    const sum = numMcq + numTfTrue + numTfFalse + numFitb;
    const sumValid = sum === numQuestions;

    // Auto-adjust numQuestions when breakdown changes
    const handleBreakdownChange = (setter, field, value) => {
        setter(value);
    };

    // ── Start generation ──────────────────────────────────────────────────────
    const handleGenerate = async () => {
        if (!sumValid) return;
        setPhase("loading");
        setLoadingStep(0);
        setErrorMsg("");

        try {
            const result = await testAPI.generateAIMCQs(classId, {
                num_questions: numQuestions,
                num_mcq: numMcq,
                num_tf_true: numTfTrue,
                num_tf_false: numTfFalse,
                num_fitb: numFitb,
                language,
                difficulty,
            });

            clearInterval(stepTimerRef.current);
            setGeneratedQuestions(result.questions || []);
            setPdfsUsed(result.pdfs_used || []);
            setPhase("done");
        } catch (err) {
            clearInterval(stepTimerRef.current);
            setErrorMsg(err.message || "AI generation failed. Please try again.");
            setPhase("error");
        }
    };

    // ── Pass questions up and close ───────────────────────────────────────────
    const handleUseQuestions = () => {
        onSuccess && onSuccess(generatedQuestions);
        onClose();
    };

    // ── Helpers ───────────────────────────────────────────────────────────────
    const typeColor = (type) => {
        if (type === "mcq") return "bg-blue-100 text-blue-700 border-blue-200";
        if (type === "fitb-mcq") return "bg-purple-100 text-purple-700 border-purple-200";
        if (type === "tf") return "bg-amber-100 text-amber-700 border-amber-200";
        return "bg-gray-100 text-gray-600 border-gray-200";
    };

    const typeLabel = (type) => {
        if (type === "mcq") return "MCQ";
        if (type === "fitb-mcq") return "Fill-in-Blank";
        if (type === "tf") return "True / False";
        return type;
    };

    // ════════════════════════════════════════════════════════════════════════════
    // RENDER
    // ════════════════════════════════════════════════════════════════════════════
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div
                className="bg-white rounded-3xl shadow-2xl w-full flex flex-col overflow-hidden"
                style={{ maxWidth: 680, maxHeight: "92vh" }}
            >
                {/* ── Header ── */}
                <div
                    className="p-6 text-white flex items-center justify-between flex-shrink-0"
                    style={{ background: "linear-gradient(135deg, #074F06 0%, #1a7a18 100%)" }}
                >
                    <div className="flex items-center gap-4">
                        <div className="p-2.5 bg-white/15 rounded-xl border border-white/20">
                            <FaRobot size={26} className="text-white" />
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold tracking-wide">AI Question Generator</h2>
                            <p className="text-xs text-white/70 mt-0.5">
                                Automatically generates MCQs from your class study material
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/15 rounded-full transition-colors"
                    >
                        <FiX size={22} />
                    </button>
                </div>

                {/* ── Scrollable Body ── */}
                <div className="overflow-y-auto flex-1">

                    {/* ════════ CHECK PHASE ════════ */}
                    {phase === "check" && (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="w-12 h-12 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
                            <p className="text-gray-500 font-medium">Checking class documents…</p>
                        </div>
                    )}

                    {/* ════════ NO PDF PHASE ════════ */}
                    {phase === "no_pdf" && (
                        <div className="p-8 flex flex-col items-center text-center gap-6">
                            {/* Alert icon */}
                            <div className="w-24 h-24 rounded-full bg-red-50 border-4 border-red-200 flex items-center justify-center">
                                <FaFilePdf size={40} className="text-red-400" />
                            </div>

                            <div>
                                <h3 className="text-2xl font-bold text-gray-800 mb-2">No PDFs Found</h3>
                                <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
                                    This class does not have any PDF study materials uploaded yet. The AI
                                    needs PDFs to generate questions.
                                </p>
                            </div>

                            {/* Steps to fix */}
                            <div className="w-full bg-amber-50 border border-amber-200 rounded-2xl p-5 text-left">
                                <p className="font-bold text-amber-900 mb-3 flex items-center gap-2">
                                    <FiAlertTriangle className="text-amber-600" size={18} />
                                    What to do:
                                </p>
                                <ol className="list-decimal list-inside space-y-2 text-sm text-amber-800">
                                    <li>Go to the class <strong>Documents</strong> page</li>
                                    <li>Click <strong>Upload</strong> and select a PDF (e.g., study notes, syllabus)</li>
                                    <li>Come back here and try again</li>
                                </ol>
                            </div>

                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={checkClassPdfs}
                                    className="flex-1 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:brightness-110"
                                    style={{ backgroundColor: "#074F06" }}
                                >
                                    <FiRefreshCw size={16} />
                                    Re-check PDFs
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ════════ CONFIG PHASE ════════ */}
                    {phase === "config" && (
                        <div className="p-6 space-y-5">
                            {/* PDFs detected banner */}
                            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-2xl">
                                <FiCheckCircle className="text-green-600 flex-shrink-0" size={22} />
                                <div>
                                    <p className="font-bold text-green-800 text-sm">
                                        {classPdfs.length} PDF{classPdfs.length > 1 ? "s" : ""} detected in this class
                                    </p>
                                    <p className="text-xs text-green-700 mt-0.5">
                                        {classPdfs.map((d) => d.doc_title || "PDF").join(" · ")}
                                    </p>
                                </div>
                            </div>

                            {/* Total Questions */}
                            <div>
                                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                                    <FiList className="text-green-700" size={16} />
                                    Total Questions
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    value={numQuestions}
                                    onChange={(e) => {
                                        const v = Math.max(1, parseInt(e.target.value) || 1);
                                        setNumQuestions(v);
                                        // Auto-distribute: keep proportions roughly
                                        const newMcq = Math.max(1, Math.floor(v * 0.5));
                                        const newFitb = Math.max(0, Math.floor(v * 0.17));
                                        const newTfT = Math.max(0, Math.floor(v * 0.17));
                                        const newTfF = v - newMcq - newFitb - newTfT;
                                        setNumMcq(newMcq > 0 ? newMcq : 1);
                                        setNumFitb(newFitb >= 0 ? newFitb : 0);
                                        setNumTfTrue(newTfT >= 0 ? newTfT : 0);
                                        setNumTfFalse(newTfF >= 0 ? newTfF : 0);
                                    }}
                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-green-600 outline-none font-bold text-lg transition-all"
                                />
                            </div>

                            {/* Difficulty & Language Row */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                                        <FiAward className="text-green-700" size={16} />
                                        Difficulty
                                    </label>
                                    <select
                                        value={difficulty}
                                        onChange={(e) => setDifficulty(e.target.value)}
                                        className="w-full px-3 py-3 border-2 border-gray-200 rounded-xl focus:border-green-600 outline-none bg-white font-medium transition-all"
                                    >
                                        <option value="easy">Easy</option>
                                        <option value="medium">Medium</option>
                                        <option value="hard">Hard</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                                        <FiFileText className="text-green-700" size={16} />
                                        Language
                                    </label>
                                    <select
                                        value={language}
                                        onChange={(e) => setLanguage(e.target.value)}
                                        className="w-full px-3 py-3 border-2 border-gray-200 rounded-xl focus:border-green-600 outline-none bg-white font-medium transition-all"
                                    >
                                        <option value="english">English</option>
                                        <option value="hindi">Hindi</option>
                                        <option value="roman-hindi">Roman Hindi</option>
                                    </select>
                                </div>
                            </div>

                            {/* Advanced: Question Type Breakdown */}
                            <div
                                className="border-2 border-gray-100 rounded-2xl overflow-hidden"
                            >
                                <button
                                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-bold text-gray-700"
                                    onClick={() => setShowAdvanced((v) => !v)}
                                >
                                    <span className="flex items-center gap-2">
                                        <FiSettings size={15} className="text-green-700" />
                                        Advanced: Question Type Breakdown
                                    </span>
                                    {showAdvanced ? <FiChevronUp size={18} /> : <FiChevronDown size={18} />}
                                </button>

                                {showAdvanced && (
                                    <div className="p-4 space-y-4">
                                        <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-2">
                                            <FiInfo className="text-blue-500 flex-shrink-0 mt-0.5" size={15} />
                                            <p className="text-xs text-blue-800">
                                                The four values below must add up to <strong>{numQuestions}</strong> (total questions).
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            {[
                                                { label: "MCQ (4 options)", value: numMcq, setter: setNumMcq, color: "blue" },
                                                { label: "Fill-in-Blank MCQ", value: numFitb, setter: setNumFitb, color: "purple" },
                                                { label: "True/False (True)", value: numTfTrue, setter: setNumTfTrue, color: "amber" },
                                                { label: "True/False (False)", value: numTfFalse, setter: setNumTfFalse, color: "orange" },
                                            ].map(({ label, value, setter, color }) => (
                                                <div key={label}>
                                                    <label className="text-xs font-bold text-gray-600 mb-1.5 block">
                                                        {label}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={value}
                                                        onChange={(e) =>
                                                            handleBreakdownChange(setter, label, Math.max(0, parseInt(e.target.value) || 0))
                                                        }
                                                        className={`w-full px-3 py-2.5 border-2 rounded-xl outline-none font-bold transition-all
                              ${color === "blue" ? "border-blue-200 focus:border-blue-500" : ""}
                              ${color === "purple" ? "border-purple-200 focus:border-purple-500" : ""}
                              ${color === "amber" ? "border-amber-200 focus:border-amber-500" : ""}
                              ${color === "orange" ? "border-orange-200 focus:border-orange-500" : ""}
                            `}
                                                    />
                                                </div>
                                            ))}
                                        </div>

                                        {/* Sum indicator */}
                                        <div
                                            className={`flex items-center gap-2 p-3 rounded-xl text-sm font-bold ${sumValid
                                                    ? "bg-green-50 border border-green-200 text-green-800"
                                                    : "bg-red-50 border border-red-200 text-red-800"
                                                }`}
                                        >
                                            {sumValid ? (
                                                <FiCheckCircle size={16} />
                                            ) : (
                                                <FiAlertCircle size={16} />
                                            )}
                                            Sum: {sum} / {numQuestions}
                                            {!sumValid && ` — please adjust to equal ${numQuestions}`}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Warning about time */}
                            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                                <FiClock className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                                <p className="text-xs text-amber-800 leading-relaxed">
                                    <strong>Note:</strong> AI generation can take <strong>2–5 minutes</strong> depending on the
                                    number of questions and model load. Please do not close this window.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ════════ LOADING PHASE ════════ */}
                    {phase === "loading" && (
                        <div className="flex flex-col items-center justify-center py-16 px-8 gap-6">
                            {/* Pulsing brain icon */}
                            <div className="relative">
                                <div className="w-28 h-28 rounded-full flex items-center justify-center"
                                    style={{ background: "linear-gradient(135deg, #074F06, #1a7a18)" }}>
                                    <FaBrain size={52} className="text-white" />
                                </div>
                                <div
                                    className="absolute inset-0 rounded-full border-4 border-green-400 opacity-50 animate-ping"
                                    style={{ animationDuration: "1.5s" }}
                                />
                            </div>

                            <div className="text-center">
                                <h3 className="text-xl font-extrabold text-gray-800 mb-1">
                                    Generating Questions…
                                </h3>
                                <p className="text-gray-400 text-sm">This may take a few minutes</p>
                            </div>

                            {/* Animated step list */}
                            <div className="w-full max-w-sm space-y-3">
                                {LOADING_STEPS.map((step, idx) => (
                                    <div
                                        key={idx}
                                        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all duration-700 ${idx === loadingStep
                                                ? "bg-green-50 border-green-300 shadow-sm scale-[1.02]"
                                                : idx < loadingStep
                                                    ? "bg-gray-50 border-gray-100 opacity-40"
                                                    : "bg-white border-gray-100 opacity-30"
                                            }`}
                                    >
                                        <span className="text-xl">{step.icon}</span>
                                        <span
                                            className={`text-sm font-semibold ${idx === loadingStep ? "text-green-800" : "text-gray-500"
                                                }`}
                                        >
                                            {step.text}
                                        </span>
                                        {idx < loadingStep && (
                                            <FiCheckCircle className="text-green-500 ml-auto" size={16} />
                                        )}
                                        {idx === loadingStep && (
                                            <div className="ml-auto w-4 h-4 border-2 border-green-300 border-t-green-700 rounded-full animate-spin" />
                                        )}
                                    </div>
                                ))}
                            </div>

                            <p className="text-xs text-gray-400 text-center">
                                The AI is reading your class PDFs and crafting{" "}
                                <strong>{numQuestions}</strong> unique questions on {difficulty} difficulty.
                            </p>
                        </div>
                    )}

                    {/* ════════ DONE PHASE ════════ */}
                    {phase === "done" && (
                        <div className="p-6 space-y-5">
                            {/* Success banner */}
                            <div className="flex items-center gap-4 p-4 bg-green-50 border-2 border-green-300 rounded-2xl">
                                <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center flex-shrink-0">
                                    <FiCheckCircle className="text-white" size={24} />
                                </div>
                                <div>
                                    <p className="font-extrabold text-green-900 text-lg">
                                        {generatedQuestions.length} Questions Generated!
                                    </p>
                                    <p className="text-xs text-green-700 mt-0.5">
                                        From: {pdfsUsed.join(", ")}
                                    </p>
                                </div>
                            </div>

                            {/* Question preview */}
                            <div>
                                <p className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                                    <FiList size={15} />
                                    Preview (first {Math.min(generatedQuestions.length, 5)} questions)
                                </p>
                                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                                    {generatedQuestions.slice(0, 5).map((q, idx) => (
                                        <div
                                            key={q.id || idx}
                                            className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <p className="text-sm font-semibold text-gray-800 flex-1">
                                                    {idx + 1}. {q.question_text}
                                                </p>
                                                <span
                                                    className={`text-xs font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${typeColor(q.type)}`}
                                                >
                                                    {typeLabel(q.type)}
                                                </span>
                                            </div>

                                            {q.options && q.options.length > 0 && (
                                                <div className="grid grid-cols-2 gap-1">
                                                    {q.options.map((opt) => (
                                                        <div
                                                            key={opt.label}
                                                            className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium ${opt.label === q.answer
                                                                    ? "bg-green-100 border-green-300 text-green-800"
                                                                    : "bg-white border-gray-200 text-gray-600"
                                                                }`}
                                                        >
                                                            <span className="font-bold">{opt.label}.</span> {opt.text}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {q.type === "tf" && (
                                                <div className="flex gap-2">
                                                    {["True", "False"].map((v) => (
                                                        <span
                                                            key={v}
                                                            className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${v[0] === q.answer
                                                                    ? "bg-green-100 border-green-300 text-green-800"
                                                                    : "bg-white border-gray-200 text-gray-500"
                                                                }`}
                                                        >
                                                            {v}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    {generatedQuestions.length > 5 && (
                                        <p className="text-xs text-center text-gray-400 py-2">
                                            …and {generatedQuestions.length - 5} more questions
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ════════ ERROR PHASE ════════ */}
                    {phase === "error" && (
                        <div className="p-8 flex flex-col items-center gap-6 text-center">
                            <div className="w-24 h-24 rounded-full bg-red-50 border-4 border-red-200 flex items-center justify-center">
                                <FiAlertCircle size={48} className="text-red-500" />
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-gray-800 mb-2">Generation Failed</h3>
                                <p className="text-sm text-gray-500 leading-relaxed max-w-sm">{errorMsg}</p>
                            </div>

                            <div className="w-full bg-red-50 border border-red-200 rounded-2xl p-5 text-left">
                                <p className="font-bold text-red-900 mb-2 text-sm">Common Fixes:</p>
                                <ul className="list-disc list-inside space-y-1.5 text-xs text-red-800">
                                    <li>Make sure the Python MCQ API is running on port 8000</li>
                                    <li>Run: <code className="bg-red-100 px-1 rounded">uvicorn api:app --reload --port 8000</code></li>
                                    <li>Check that PDFs in the class contain selectable text</li>
                                    <li>Try reducing the number of questions</li>
                                </ul>
                            </div>

                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={() => setPhase("config")}
                                    className="flex-1 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:brightness-110"
                                    style={{ backgroundColor: "#074F06" }}
                                >
                                    <FiRefreshCw size={16} />
                                    Try Again
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Footer Actions ── */}
                {(phase === "config" || phase === "done") && (
                    <div className="p-5 bg-gray-50 border-t border-gray-100 flex gap-3 flex-shrink-0">
                        <button
                            onClick={onClose}
                            className="px-6 py-3 font-bold text-gray-500 hover:text-gray-700 transition-colors"
                        >
                            Cancel
                        </button>

                        {phase === "config" && (
                            <button
                                onClick={handleGenerate}
                                disabled={!sumValid}
                                className="flex-1 py-3 text-white rounded-2xl font-bold text-base shadow-lg shadow-green-900/20 hover:shadow-xl hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:translate-y-0 disabled:cursor-not-allowed"
                                style={{ background: "linear-gradient(135deg, #074F06, #1a7a18)" }}
                            >
                                <FaMagic size={18} />
                                Generate {numQuestions} AI Questions
                            </button>
                        )}

                        {phase === "done" && (
                            <>
                                <button
                                    onClick={() => setPhase("config")}
                                    className="px-5 py-3 text-green-700 border-2 border-green-200 rounded-2xl font-bold hover:bg-green-50 transition-all flex items-center gap-2"
                                >
                                    <FiRefreshCw size={16} />
                                    Regenerate
                                </button>
                                <button
                                    onClick={handleUseQuestions}
                                    className="flex-1 py-3 text-white rounded-2xl font-bold shadow-lg shadow-green-900/20 hover:shadow-xl hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2"
                                    style={{ background: "linear-gradient(135deg, #074F06, #1a7a18)" }}
                                >
                                    <FiZap size={18} />
                                    Use These Questions
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AIGenerateModal;
