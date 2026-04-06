import React, { useState, useEffect, useRef } from "react";
import testAPI from "../entities/test";
import {
    FiX, FiZap, FiCheckCircle, FiAlertCircle, FiAlertTriangle,
    FiSettings, FiFileText, FiList, FiClock, FiAward,
    FiRefreshCw, FiChevronDown, FiChevronUp, FiInfo, FiUpload, FiTrash2,
} from "react-icons/fi";
import { FaRobot, FaBrain, FaMagic, FaFilePdf, FaFileWord, FaFilePowerpoint } from "react-icons/fa";

/* ─────────────────────────────────────────────────────────────────────────────
   AIGenerateModal  (v2 – Document-upload AI generation)

   Props:
     classId   - ID of the currently selected class (kept for context)
     testId    - optional; if provided, questions are auto-saved to this test
     onClose   - callback to close the modal
     onSuccess - callback(questions[]) called when user clicks "Use These Questions"
   ───────────────────────────────────────────────────────────────────────────── */

const GOLD = '#D4AF37';
const DARK = '#1A0501';
const CREAM = '#FAEEEB';

const ACCEPTED_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];
const ACCEPTED_EXT = '.pdf,.doc,.docx,.ppt,.pptx';

function fileIcon(file) {
    if (!file) return <FiUpload size={28} className="text-gray-400" />;
    const m = file.type || '';
    if (m.includes('pdf')) return <FaFilePdf size={28} style={{ color: '#ef4444' }} />;
    if (m.includes('word') || m.includes('docx') || m.includes('doc'))
        return <FaFileWord size={28} style={{ color: '#2563eb' }} />;
    return <FaFilePowerpoint size={28} style={{ color: '#ea580c' }} />;
}

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

const LOADING_STEPS = [
    { icon: "📤", text: "Uploading document to server…" },
    { icon: "📝", text: "Extracting text from document…" },
    { icon: "✂️", text: "Splitting into chunks for AI…" },
    { icon: "🧠", text: "AI is crafting questions from your material…" },
    { icon: "✅", text: "Validating & packaging questions…" },
];

const AIGenerateModal = ({ classId, testId, onClose, onSuccess }) => {

    // ── Phase ─────────────────────────────────────────────────────────────────
    // "upload"  → file selection + config
    // "loading" → AI processing
    // "done"    → preview results
    // "error"   → failure state
    const [phase, setPhase] = useState("upload");

    // ── File state ────────────────────────────────────────────────────────────
    const [docFile, setDocFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef();

    // ── Config ────────────────────────────────────────────────────────────────
    const [difficulty, setDifficulty] = useState("medium");
    const [mcqCount, setMcqCount] = useState(10);
    const [fillBlankCount, setFillBlankCount] = useState(0);
    const [trueFalseCount, setTrueFalseCount] = useState(0);
    const [topicFocus, setTopicFocus] = useState("");
    const [showAdvanced, setShowAdvanced] = useState(false);

    const totalQuestions = mcqCount + fillBlankCount + trueFalseCount;

    // ── Results ───────────────────────────────────────────────────────────────
    const [generatedQuestions, setGeneratedQuestions] = useState([]);
    const [errorMsg, setErrorMsg] = useState("");

    // ── Loading animation ─────────────────────────────────────────────────────
    const [loadingStep, setLoadingStep] = useState(0);
    const stepTimerRef = useRef(null);

    useEffect(() => {
        if (phase === "loading") {
            setLoadingStep(0);
            stepTimerRef.current = setInterval(() => {
                setLoadingStep(s => Math.min(s + 1, LOADING_STEPS.length - 1));
            }, 4000);
        }
        return () => clearInterval(stepTimerRef.current);
    }, [phase]);

    // ── Drag-and-drop ─────────────────────────────────────────────────────────
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && ACCEPTED_TYPES.includes(file.type)) setDocFile(file);
        else alert("Only PDF, DOC, DOCX, PPT, PPTX files are supported.");
    };

    // ── Generate ──────────────────────────────────────────────────────────────
    const handleGenerate = async () => {
        if (!docFile) return;
        setPhase("loading");
        setErrorMsg("");

        try {
            const result = await testAPI.generateFromDocument(docFile, {
                difficulty,
                mcq_count: mcqCount,
                fill_blank_count: fillBlankCount,
                true_false_count: trueFalseCount,
                topic_focus: topicFocus,
            });

            clearInterval(stepTimerRef.current);
            setGeneratedQuestions(result.questions || []);
            setPhase("done");
        } catch (err) {
            clearInterval(stepTimerRef.current);
            setErrorMsg(err.message || "AI generation failed. Please try again.");
            setPhase("error");
        }
    };

    // ── Use questions ─────────────────────────────────────────────────────────
    const handleUseQuestions = () => {
        onSuccess && onSuccess(generatedQuestions);
        onClose();
    };

    // ── Helpers ───────────────────────────────────────────────────────────────
    const typeColor = (type) => {
        if (!type) return "bg-gray-100 text-gray-600 border-gray-200";
        const t = type.toLowerCase();
        if (t === "mcq" || t === "multiple_choice") return "bg-blue-100 text-blue-700 border-blue-200";
        if (t === "true_false") return "bg-amber-100 text-amber-700 border-amber-200";
        if (t === "fill_in_blank") return "bg-purple-100 text-purple-700 border-purple-200";
        return "bg-gray-100 text-gray-600 border-gray-200";
    };

    const typeLabel = (type) => {
        if (!type) return "Unknown";
        const t = type.toLowerCase();
        if (t === "mcq" || t === "multiple_choice") return "MCQ";
        if (t === "true_false") return "True / False";
        if (t === "fill_in_blank") return "Fill-in-Blank";
        return type;
    };

    // ════════════════════════════════════════════════════════════════════════════
    // RENDER
    // ════════════════════════════════════════════════════════════════════════════
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div
                className="bg-white rounded-3xl shadow-2xl w-full flex flex-col overflow-hidden"
                style={{ maxWidth: 720, maxHeight: "95vh" }}
            >
                {/* ── Header ── */}
                <div
                    className="p-6 text-white flex items-center justify-between flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${DARK} 0%, #3d0c04 100%)` }}
                >
                    <div className="flex items-center gap-4">
                        <div className="p-2.5 rounded-xl border border-white/20" style={{ backgroundColor: 'rgba(212,175,55,0.15)' }}>
                            <FaRobot size={26} style={{ color: GOLD }} />
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold tracking-wide">AI Question Generator</h2>
                            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                Upload a document → AI extracts text → generates exam questions
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full transition-colors hover:bg-white/10"
                    >
                        <FiX size={22} />
                    </button>
                </div>

                {/* ── Scrollable Body ── */}
                <div className="overflow-y-auto flex-1">

                    {/* ════════ UPLOAD / CONFIG PHASE ════════ */}
                    {phase === "upload" && (
                        <div className="p-6 space-y-5">

                            {/* Drop zone */}
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-gray-500 block mb-2">
                                    Step 1 — Upload Document *
                                </label>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                    onDragLeave={() => setIsDragging(false)}
                                    onDrop={handleDrop}
                                    className="relative flex flex-col items-center justify-center gap-3 p-8 rounded-2xl cursor-pointer transition-all"
                                    style={{
                                        border: `2.5px dashed ${isDragging ? GOLD : docFile ? '#22c55e' : '#d1d5db'}`,
                                        background: isDragging ? '#fffbeb' : docFile ? '#f0fdf4' : '#fafafa',
                                        minHeight: 140,
                                    }}
                                >
                                    <div className="flex flex-col items-center gap-2">
                                        {fileIcon(docFile)}
                                        {docFile ? (
                                            <div className="text-center">
                                                <p className="font-bold text-sm text-green-700">{docFile.name}</p>
                                                <p className="text-xs text-gray-400 mt-0.5">{formatBytes(docFile.size)}</p>
                                            </div>
                                        ) : (
                                            <div className="text-center">
                                                <p className="font-bold text-sm text-gray-600">
                                                    {isDragging ? "Drop it here!" : "Click to browse or drag & drop"}
                                                </p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    Supported: PDF, DOCX, DOC, PPTX, PPT (max 50 MB)
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept={ACCEPTED_EXT}
                                        className="sr-only"
                                        onChange={(e) => {
                                            const f = e.target.files[0];
                                            if (f) setDocFile(f);
                                        }}
                                    />
                                </div>

                                {docFile && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setDocFile(null); }}
                                        className="mt-2 flex items-center gap-1.5 text-xs text-red-500 font-bold hover:text-red-700 transition-colors"
                                    >
                                        <FiTrash2 size={13} /> Remove file
                                    </button>
                                )}
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-gray-100" />

                            {/* Config section */}
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-gray-500 block mb-4">
                                    Step 2 — Configure Question Generation
                                </label>

                                {/* Difficulty + Topic */}
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-600 mb-1.5 flex items-center gap-1.5">
                                            <FiAward size={13} style={{ color: GOLD }} /> Difficulty
                                        </label>
                                        <select
                                            value={difficulty}
                                            onChange={(e) => setDifficulty(e.target.value)}
                                            className="w-full px-3 py-2.5 rounded-xl border-2 border-gray-200 focus:border-yellow-400 outline-none bg-white font-semibold text-sm transition-all"
                                        >
                                            <option value="easy">Easy</option>
                                            <option value="medium">Medium</option>
                                            <option value="hard">Hard</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-600 mb-1.5 flex items-center gap-1.5">
                                            <FiFileText size={13} style={{ color: GOLD }} /> MCQ Count
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={50}
                                            value={mcqCount}
                                            onChange={(e) => setMcqCount(Math.max(1, parseInt(e.target.value) || 1))}
                                            className="w-full px-3 py-2.5 rounded-xl border-2 border-gray-200 focus:border-yellow-400 outline-none font-bold text-sm transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Topic Focus */}
                                <div className="mb-4">
                                    <label className="text-xs font-bold text-gray-600 mb-1.5 flex items-center gap-1.5">
                                        <FiList size={13} style={{ color: GOLD }} /> Topic Focus
                                        <span className="font-normal text-gray-400">(optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={topicFocus}
                                        onChange={(e) => setTopicFocus(e.target.value)}
                                        placeholder="e.g. Map Reading, Grid References…"
                                        className="w-full px-3 py-2.5 rounded-xl border-2 border-gray-200 focus:border-yellow-400 outline-none text-sm transition-all"
                                    />
                                </div>

                                {/* Advanced: additional question types */}
                                <div className="rounded-2xl border-2 border-gray-100 overflow-hidden">
                                    <button
                                        className="w-full flex items-center justify-between p-3.5 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-bold text-gray-700"
                                        onClick={() => setShowAdvanced(v => !v)}
                                    >
                                        <span className="flex items-center gap-2">
                                            <FiSettings size={14} style={{ color: GOLD }} />
                                            Advanced: Additional Question Types
                                        </span>
                                        {showAdvanced ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
                                    </button>

                                    {showAdvanced && (
                                        <div className="p-4 space-y-4">
                                            <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-2">
                                                <FiInfo className="text-blue-500 flex-shrink-0 mt-0.5" size={14} />
                                                <p className="text-xs text-blue-800">
                                                    These are in addition to MCQ count. Total questions sent to AI:&nbsp;
                                                    <strong>{totalQuestions}</strong>
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="text-xs font-bold text-gray-600 mb-1.5 block">Fill-in-Blank</label>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={fillBlankCount}
                                                        onChange={(e) => setFillBlankCount(Math.max(0, parseInt(e.target.value) || 0))}
                                                        className="w-full px-3 py-2 rounded-xl border-2 border-purple-200 focus:border-purple-400 outline-none font-bold text-sm"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-xs font-bold text-gray-600 mb-1.5 block">True / False</label>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={trueFalseCount}
                                                        onChange={(e) => setTrueFalseCount(Math.max(0, parseInt(e.target.value) || 0))}
                                                        className="w-full px-3 py-2 rounded-xl border-2 border-amber-200 focus:border-amber-400 outline-none font-bold text-sm"
                                                    />
                                                </div>
                                            </div>

                                            {/* Total badge */}
                                            <div className="flex items-center gap-2 p-3 rounded-xl text-sm font-bold"
                                                style={{ backgroundColor: '#fffbeb', border: '1.5px solid #fde68a', color: '#92400e' }}>
                                                <FiZap size={15} />
                                                Total questions AI will generate: {totalQuestions}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Time warning */}
                            <div className="flex items-start gap-3 p-4 rounded-2xl"
                                style={{ backgroundColor: '#fffbeb', border: '1.5px solid #fde68a' }}>
                                <FiClock className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                                <p className="text-xs text-amber-800 leading-relaxed">
                                    <strong>Note:</strong> The AI service may take <strong>2–5 minutes</strong> to generate questions.
                                    Please do not close this window during generation.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ════════ LOADING PHASE ════════ */}
                    {phase === "loading" && (
                        <div className="flex flex-col items-center justify-center py-16 px-8 gap-6">
                            {/* Pulsing brain */}
                            <div className="relative">
                                <div
                                    className="w-28 h-28 rounded-full flex items-center justify-center"
                                    style={{ background: `linear-gradient(135deg, ${DARK}, #3d0c04)` }}
                                >
                                    <FaBrain size={52} style={{ color: GOLD }} />
                                </div>
                                <div
                                    className="absolute inset-0 rounded-full border-4 opacity-50"
                                    style={{ borderColor: GOLD, animation: 'ping 1.5s cubic-bezier(0,0,0.2,1) infinite' }}
                                />
                            </div>

                            <div className="text-center">
                                <h3 className="text-xl font-extrabold text-gray-800 mb-1">Generating Questions…</h3>
                                <p className="text-gray-400 text-sm">This may take a few minutes — please wait</p>
                            </div>

                            {/* Step list */}
                            <div className="w-full max-w-sm space-y-3">
                                {LOADING_STEPS.map((step, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center gap-3 p-3 rounded-xl border-2 transition-all duration-700"
                                        style={{
                                            borderColor: idx === loadingStep ? GOLD : idx < loadingStep ? '#e5e7eb' : '#f3f4f6',
                                            backgroundColor: idx === loadingStep ? '#fffbeb' : idx < loadingStep ? '#f9fafb' : 'white',
                                            opacity: idx > loadingStep ? 0.35 : 1,
                                            transform: idx === loadingStep ? 'scale(1.02)' : 'scale(1)',
                                        }}
                                    >
                                        <span className="text-xl">{step.icon}</span>
                                        <span className={`text-sm font-semibold ${idx === loadingStep ? 'text-yellow-800' : 'text-gray-400'}`}>
                                            {step.text}
                                        </span>
                                        {idx < loadingStep && <FiCheckCircle className="text-green-500 ml-auto" size={16} />}
                                        {idx === loadingStep && (
                                            <div className="ml-auto w-4 h-4 border-2 rounded-full"
                                                style={{ borderColor: '#fde68a', borderTopColor: GOLD, animation: 'spin 1s linear infinite' }} />
                                        )}
                                    </div>
                                ))}
                            </div>

                            <p className="text-xs text-gray-400 text-center">
                                AI is reading <strong>{docFile?.name || 'your document'}</strong> and crafting{" "}
                                <strong>{totalQuestions}</strong> questions on <strong>{difficulty}</strong> difficulty.
                            </p>
                        </div>
                    )}

                    {/* ════════ DONE PHASE ════════ */}
                    {phase === "done" && (
                        <div className="p-6 space-y-5">
                            {/* Success banner */}
                            <div className="flex items-center gap-4 p-4 rounded-2xl"
                                style={{ backgroundColor: '#f0fdf4', border: '2px solid #86efac' }}>
                                <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center flex-shrink-0">
                                    <FiCheckCircle className="text-white" size={24} />
                                </div>
                                <div>
                                    <p className="font-extrabold text-green-900 text-lg">
                                        {generatedQuestions.length} Questions Generated!
                                    </p>
                                    <p className="text-xs text-green-700 mt-0.5">
                                        From: <strong>{docFile?.name}</strong>
                                        {' · '}{difficulty} difficulty{' · '}{totalQuestions} requested
                                    </p>
                                </div>
                            </div>

                            {/* Question breakdown */}
                            <div className="flex gap-3 flex-wrap">
                                {['MCQ', 'TRUE_FALSE', 'FILL_IN_BLANK'].map(t => {
                                    const count = generatedQuestions.filter(q => q.type === t).length;
                                    if (count === 0) return null;
                                    return (
                                        <div key={t} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${typeColor(t)}`}>
                                            {typeLabel(t)}: {count}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Preview */}
                            <div>
                                <p className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                                    <FiList size={15} />
                                    Preview (first {Math.min(generatedQuestions.length, 5)} of {generatedQuestions.length} questions)
                                </p>
                                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                                    {generatedQuestions.slice(0, 5).map((q, idx) => (
                                        <div key={idx} className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                                            <div className="flex items-start justify-between gap-3">
                                                <p className="text-sm font-semibold text-gray-800 flex-1">
                                                    {idx + 1}. {q.question_text}
                                                </p>
                                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${typeColor(q.type)}`}>
                                                    {typeLabel(q.type)}
                                                </span>
                                            </div>

                                            {q.options && q.options.length > 0 && (
                                                <div className="grid grid-cols-2 gap-1">
                                                    {q.options.map(opt => (
                                                        <div
                                                            key={opt.label}
                                                            className="text-xs px-2.5 py-1.5 rounded-lg border font-medium"
                                                            style={
                                                                opt.label === q.answer
                                                                    ? { backgroundColor: '#dcfce7', borderColor: '#86efac', color: '#166534' }
                                                                    : { backgroundColor: 'white', borderColor: '#e5e7eb', color: '#4b5563' }
                                                            }
                                                        >
                                                            <span className="font-bold">{opt.label}.</span> {opt.text}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {q.type === "TRUE_FALSE" && (
                                                <div className="flex gap-2 text-xs">
                                                    <span className="font-semibold text-gray-500">Answer:</span>
                                                    <span className="font-bold text-green-700">{q.answer}</span>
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
                                    <li>Ensure the AI service is running at <code className="bg-red-100 px-1 rounded">http://172.30.200.31:8000</code></li>
                                    <li>Make sure your document contains selectable text (not a scanned image)</li>
                                    <li>Try a smaller document or reduce the question count</li>
                                    <li>Check network connectivity to the AI server</li>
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
                                    onClick={() => setPhase("upload")}
                                    className="flex-1 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:brightness-110"
                                    style={{ backgroundColor: DARK }}
                                >
                                    <FiRefreshCw size={16} style={{ color: GOLD }} />
                                    Try Again
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Footer Actions ── */}
                {(phase === "upload" || phase === "done") && (
                    <div
                        className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0"
                        style={{ backgroundColor: '#fafafa' }}
                    >
                        <button
                            onClick={onClose}
                            className="px-6 py-3 font-bold text-gray-500 hover:text-gray-700 transition-colors"
                        >
                            Cancel
                        </button>

                        {phase === "upload" && (
                            <button
                                onClick={handleGenerate}
                                disabled={!docFile || totalQuestions < 1}
                                className="flex-1 py-3 text-white rounded-2xl font-bold text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:translate-y-0 disabled:cursor-not-allowed"
                                style={{ background: `linear-gradient(135deg, ${DARK}, #3d0c04)` }}
                            >
                                <FaMagic size={18} style={{ color: GOLD }} />
                                Generate {totalQuestions} AI Questions
                            </button>
                        )}

                        {phase === "done" && (
                            <>
                                <button
                                    onClick={() => setPhase("upload")}
                                    className="px-5 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all hover:bg-gray-100"
                                    style={{ color: DARK, border: `2px solid ${DARK}` }}
                                >
                                    <FiRefreshCw size={16} />
                                    Regenerate
                                </button>
                                <button
                                    onClick={handleUseQuestions}
                                    className="flex-1 py-3 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                                    style={{ background: `linear-gradient(135deg, ${DARK}, #3d0c04)` }}
                                >
                                    <FiZap size={18} style={{ color: GOLD }} />
                                    Use These Questions
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>

            <style>{`
                @keyframes ping  { 0%{transform:scale(1);opacity:1} 75%,100%{transform:scale(2);opacity:0} }
                @keyframes spin  { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
            `}</style>
        </div>
    );
};

export default AIGenerateModal;
