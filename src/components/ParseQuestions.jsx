import React, { useState, useEffect } from "react";
import test from "../entities/test.jsx";
import { classAPI } from "../entities/class";
import { useNavigate } from "react-router-dom";
import {
  FiUpload,
  FiCheckCircle,
  FiFileText,
  FiList,
  FiClock,
  FiActivity,
  FiLayers,
  FiAlertTriangle,
  FiCpu,
  FiZap,
} from "react-icons/fi";
import {
  FaClipboardList,
  FaFilePdf,
  FaLayerGroup,
  FaRandom,
  FaRobot,
  FaBrain,
  FaLanguage,
  FaChartBar,
  FaCheckCircle,
} from "react-icons/fa";

export default function TestMaker() {
  const navigate = useNavigate();

  const role = localStorage.getItem("role");
  const userId = localStorage.getItem("id");

  // ── Core state ────────────────────────────────────────────────────────────
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [title, setTitle] = useState("");
  const [numberOfSets, setNumberOfSets] = useState(3);
  const [questionsPerSet, setQuestionsPerSet] = useState(10);
  const [questionBankFile, setQuestionBankFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState(""); // "success"|"error"|"info"
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [showFormatGuide, setShowFormatGuide] = useState(false);
  const [generationMode, setGenerationMode] = useState("manual"); // "manual"|"ai"

  // ── AI config state ───────────────────────────────────────────────────────
  const [aiConfig, setAiConfig] = useState({
    language: "english",
    difficulty: "medium",
    num_questions: 30, // numberOfSets(3) × questionsPerSet(10)
    num_mcq: 15,
    num_tf_true: 5,
    num_tf_false: 5,
    num_fitb: 5,
  });
  const [aiStatus, setAiStatus] = useState(""); // ""|"generating"|"done"|"error"
  const [aiQuestions, setAiQuestions] = useState([]);

  // ── Exam config ───────────────────────────────────────────────────────────
  const [examConfig, setExamConfig] = useState({
    examType: "UNTIMED",
    durationMinutes: 60,
    startTime: "",
    endTime: "",
    passThreshold: 5,
  });

  // ── Effects ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (role === "Instructor" || role === "admin") loadClasses();
  }, []);

  useEffect(() => {
    setAiQuestions([]);
    setAiStatus("");
  }, [selectedClassId]);

  // Auto-compute total AI questions = numberOfSets × questionsPerSet
  useEffect(() => {
    const total = Math.max(1, numberOfSets * questionsPerSet);
    const base = Math.floor(total / 4);
    const remainder = total - base * 4; // goes to FITB
    setAiConfig((prev) => ({
      ...prev,
      num_questions: total,
      num_mcq: base * 2,
      num_tf_true: base,
      num_tf_false: base,
      num_fitb: remainder,
    }));
    setAiQuestions([]);
    setAiStatus("");
  }, [numberOfSets, questionsPerSet]);

  const loadClasses = async () => {
    try {
      const data = await classAPI.getAllClasses(userId);
      setClasses(data);
    } catch (err) {
      console.error("Failed to load classes", err);
    }
  };

  // ── AI helpers ────────────────────────────────────────────────────────────
  // Total is always locked to numberOfSets × questionsPerSet
  const computedTotal = numberOfSets * questionsPerSet;
  const aiSum =
    aiConfig.num_mcq +
    aiConfig.num_tf_true +
    aiConfig.num_tf_false +
    aiConfig.num_fitb;
  const aiSumValid = aiSum === computedTotal;

  const updateAi = (field, val) => {
    setAiConfig((prev) => ({ ...prev, [field]: val }));
    setAiQuestions([]);
    setAiStatus("");
  };

  // ── Manual submit ─────────────────────────────────────────────────────────
  const handleManualSubmit = async () => {
    if (!title.trim() || !selectedClassId) {
      setMessage("❌ Please provide a Test Name and select a Class.");
      setMessageType("error");
      return;
    }
    if (!questionBankFile) {
      setMessage("❌ Please upload a Question Bank PDF file.");
      setMessageType("error");
      return;
    }
    if (examConfig.examType === "TIMED" && !examConfig.durationMinutes) {
      setMessage("❌ Please specify duration for TIMED exam.");
      setMessageType("error");
      return;
    }
    if (numberOfSets < 1 || questionsPerSet < 1) {
      setMessage("❌ Number of sets and questions per set must be at least 1.");
      setMessageType("error");
      return;
    }

    setUploading(true);
    setMessage("🔄 Processing... Please wait.");
    setMessageType("info");

    try {
      const res = await test.addTest(title, userId, selectedClassId);
      const newTestId = res.testId;

      const formData = new FormData();
      formData.append("questionBank", questionBankFile);
      formData.append("numberOfSets", numberOfSets);
      formData.append("questionsPerSet", questionsPerSet);
      formData.append("examType", examConfig.examType);
      formData.append("passThreshold", examConfig.passThreshold);
      formData.append("classId", selectedClassId);
      if (examConfig.durationMinutes)
        formData.append("durationMinutes", examConfig.durationMinutes);
      if (examConfig.startTime)
        formData.append("startTime", examConfig.startTime);
      if (examConfig.endTime) formData.append("endTime", examConfig.endTime);

      const result = await test.generateSetsFromQuestionBank(newTestId, formData);
      setMessage(
        `✅ Success! Created ${result.numberOfSets} sets with ${result.questionsPerSet} questions each from a bank of ${result.totalQuestions} questions!`
      );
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
        setMessage("");
      } else {
        setMessage("❌ Failed: " + errorMsg);
        setMessageType("error");
      }
    } finally {
      setUploading(false);
    }
  };

  // ── AI submit — 3 phases ──────────────────────────────────────────────────
  const handleAISubmit = async () => {
    if (!title.trim() || !selectedClassId) {
      setMessage("❌ Please provide a Test Name and select a Class.");
      setMessageType("error");
      return;
    }
    if (!aiSumValid) {
      setMessage(
        `❌ Question type counts must sum to ${aiConfig.num_questions}. Current sum: ${aiSum}.`
      );
      setMessageType("error");
      return;
    }
    if (questionsPerSet > aiConfig.num_questions) {
      setMessage(
        `❌ Questions per set (${questionsPerSet}) cannot exceed total AI questions (${aiConfig.num_questions}).`
      );
      setMessageType("error");
      return;
    }

    setUploading(true);
    try {
      // Phase 1 — AI generates questions
      setAiStatus("generating");
      setMessage(
        "🤖 Phase 1/3 — AI is reading class PDFs and generating questions… (may take 1–3 min)"
      );
      setMessageType("info");

      const aiResult = await test.generateAIMCQs(selectedClassId, {
        num_questions: aiConfig.num_questions,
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

      if (generatedQs.length === 0)
        throw new Error(
          "AI returned 0 questions. Make sure the class has uploaded PDFs."
        );

      // Phase 2 — Create test container
      setMessage(
        `✅ AI generated ${generatedQs.length} questions! Phase 2/3 — Creating test record…`
      );
      setMessageType("info");

      const res = await test.addTest(title, userId, selectedClassId);
      const newTestId = res.testId;

      // Phase 3 — Distribute into sets
      setMessage(
        `⚙️ Phase 3/3 — Distributing questions across ${numberOfSets} test set${numberOfSets !== 1 ? "s" : ""}…`
      );
      setMessageType("info");

      const setsResult = await test.generateSetsFromAI(newTestId, {
        questions: generatedQs,
        numberOfSets,
        questionsPerSet,
        examType: examConfig.examType,
        durationMinutes:
          examConfig.examType === "TIMED" ? examConfig.durationMinutes : null,
        passThreshold: examConfig.passThreshold,
        classId: selectedClassId,
      });

      setMessage(
        `✅ Done! AI generated ${generatedQs.length} questions → created ${setsResult.numberOfSets} test sets (${setsResult.questionsPerSet} questions each) and assigned to all students.`
      );
      setMessageType("success");
      setTimeout(() => navigate(`/${selectedClassId}/docs`), 3000);
    } catch (error) {
      setAiStatus("error");
      setMessage(
        "❌ AI generation failed: " + (error.message || "Unknown error")
      );
      setMessageType("error");
    } finally {
      setUploading(false);
    }
  };

  const isAI = generationMode === "ai";

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: "#f0fdf4" }}>
      <div className="max-w-4xl mx-auto">

        {/* ── Header ── */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-lg" style={{ backgroundColor: "#074F06" }}>
              <FaRandom className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-bold" style={{ color: "#074F06" }}>
                Test Maker
              </h1>
              <p className="text-gray-600">
                Upload a question bank PDF <em>or</em> let AI generate
                questions from your class PDFs automatically.
              </p>
            </div>
          </div>

          {/* Status message */}
          {message && (
            <div
              className={`mt-4 p-3 rounded-lg flex items-center gap-2 ${messageType === "success"
                ? "bg-green-100"
                : messageType === "error"
                  ? "bg-red-100"
                  : "bg-blue-100"
                }`}
            >
              {messageType === "success" && (
                <FaCheckCircle className="text-green-600 flex-shrink-0" size={16} />
              )}
              {messageType === "error" && (
                <FiAlertTriangle className="text-red-600 flex-shrink-0" size={16} />
              )}
              {messageType === "info" && (
                <FiCpu className="text-blue-600 flex-shrink-0" size={16} />
              )}
              <p
                className={`text-sm font-medium ${messageType === "success"
                  ? "text-green-800"
                  : messageType === "error"
                    ? "text-red-800"
                    : "text-blue-800"
                  }`}
              >
                {message}
              </p>
            </div>
          )}
        </div>

        {/* ── Mode Selector ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Manual */}
          <button
            onClick={() => setGenerationMode("manual")}
            className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all ${!isAI
              ? "border-green-500 bg-green-50 shadow-md"
              : "border-gray-200 bg-white hover:border-green-300 hover:shadow-sm"
              }`}
          >
            <div
              className="p-3 rounded-xl flex-shrink-0"
              style={{ backgroundColor: !isAI ? "#074F06" : "#e5e7eb" }}
            >
              <FaFilePdf
                size={22}
                className={!isAI ? "text-white" : "text-gray-500"}
              />
            </div>
            <div>
              <p
                className={`font-extrabold text-base ${!isAI ? "text-green-900" : "text-gray-700"
                  }`}
              >
                Upload Question Bank
              </p>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                Upload your own PDF with pre-written questions. Questions are
                randomly distributed across sets.
              </p>
            </div>
          </button>

          {/* AI */}
          <button
            onClick={() => setGenerationMode("ai")}
            className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all ${isAI
              ? "border-purple-500 bg-purple-50 shadow-md"
              : "border-gray-200 bg-white hover:border-purple-300 hover:shadow-sm"
              }`}
          >
            <div
              className="p-3 rounded-xl flex-shrink-0"
              style={{ backgroundColor: isAI ? "#7c3aed" : "#e5e7eb" }}
            >
              <FaRobot
                size={22}
                className={isAI ? "text-white" : "text-gray-500"}
              />
            </div>
            <div>
              <p
                className={`font-extrabold text-base ${isAI ? "text-purple-900" : "text-gray-700"
                  }`}
              >
                AI Generate
                {/* <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                  Mistral
                </span> */}
              </p>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                AI reads your class PDFs and automatically writes MCQs,
                True/False, and Fill-in-the-blank questions.
              </p>
            </div>
          </button>
        </div>

        {/* ── How It Works (manual) / How AI Works (ai) ── */}
        {!isAI ? (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl shadow-md p-6 mb-6 border-2 border-blue-200">
            <div className="flex items-start gap-3 mb-3">
              <div className="p-2 rounded-lg bg-blue-600">
                <FiLayers className="text-white" size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-blue-900">How It Works</h2>
                <p className="text-sm text-blue-800 mt-1">
                  Simple 3-step process to create randomized test sets
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {[
                {
                  step: 1,
                  title: "Upload Question Bank",
                  desc: "One PDF with all your questions (e.g., 50 questions)",
                },
                {
                  step: 2,
                  title: "Configure Sets",
                  desc: "Specify how many sets and questions per set",
                },
                {
                  step: 3,
                  title: "Random Distribution",
                  desc: "Questions randomly distributed, sets assigned to students",
                },
              ].map(({ step, title: t, desc }) => (
                <div
                  key={step}
                  className="bg-white rounded-lg p-4 border-2 border-blue-200"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                      {step}
                    </div>
                    <h3 className="font-bold text-blue-900">{t}</h3>
                  </div>
                  <p className="text-sm text-gray-700">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl shadow-md p-6 mb-6 border-2 border-purple-200">
            <div className="flex items-start gap-3 mb-3">
              <div className="p-2 rounded-lg bg-purple-600">
                <FaBrain className="text-white" size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-purple-900">
                  How AI Generation Works
                </h2>
                <p className="text-sm text-purple-800 mt-1">
                  AI reads your class PDFs and auto-generates questions in 3
                  phases
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {[
                {
                  step: 1,
                  title: "AI Reads PDFs",
                  desc: "AI reads all PDFs uploaded to the selected class",
                  color: "purple",
                },
                {
                  step: 2,
                  title: "Generates Questions",
                  desc: "Creates MCQ, True/False, and Fill-in-the-blank questions",
                  color: "purple",
                },
                {
                  step: 3,
                  title: "Distributes Sets",
                  desc: "Questions split across N sets, sets assigned to students",
                  color: "purple",
                },
              ].map(({ step, title: t, desc }) => (
                <div
                  key={step}
                  className="bg-white rounded-lg p-4 border-2 border-purple-200"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">
                      {step}
                    </div>
                    <h3 className="font-bold text-purple-900">{t}</h3>
                  </div>
                  <p className="text-sm text-gray-700">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── PDF Format Guide (manual only) ── */}
        {!isAI && (
          <div
            className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl shadow-md p-6 mb-6 border-2"
            style={{ borderColor: "#D5F2D5" }}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: "#074F06" }}
                >
                  <FiFileText className="text-white" size={24} />
                </div>
                <div>
                  <h2
                    className="text-xl font-bold"
                    style={{ color: "#074F06" }}
                  >
                    PDF Format Requirements
                  </h2>
                  <p className="text-sm text-gray-700">
                    Your PDF must follow this exact format for questions to be
                    parsed correctly
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowFormatGuide(!showFormatGuide)}
                className="px-4 py-2 text-white rounded-lg font-semibold transition-all"
                style={{ backgroundColor: "#074F06" }}
                onMouseEnter={(e) =>
                  (e.target.style.backgroundColor = "#053d05")
                }
                onMouseLeave={(e) =>
                  (e.target.style.backgroundColor = "#074F06")
                }
              >
                {showFormatGuide ? "Hide" : "Show"} Example
              </button>
            </div>

            {showFormatGuide && (
              <div
                className="mt-4 bg-white rounded-lg p-6 border-2"
                style={{ borderColor: "#D5F2D5" }}
              >
                <h3
                  className="font-bold mb-3 flex items-center gap-2"
                  style={{ color: "#074F06" }}
                >
                  <FiCheckCircle style={{ color: "#074F06" }} />
                  Correct Format Example:
                </h3>
                <div
                  className="p-4 rounded-lg font-mono text-sm space-y-3 border-2 border-gray-300"
                  style={{ backgroundColor: "#f0fdf4" }}
                >
                  <div>
                    <span className="font-bold" style={{ color: "#074F06" }}>
                      1.
                    </span>{" "}
                    <span className="text-gray-800">
                      What is the capital of France?
                    </span>
                  </div>
                  <div className="ml-4 space-y-1">
                    <div>
                      <span
                        className="font-bold"
                        style={{ color: "#16a34a" }}
                      >
                        A.
                      </span>{" "}
                      London
                    </div>
                    <div>
                      <span
                        className="font-bold"
                        style={{ color: "#16a34a" }}
                      >
                        B.
                      </span>{" "}
                      Paris
                    </div>
                    <div>
                      <span
                        className="font-bold"
                        style={{ color: "#16a34a" }}
                      >
                        C.
                      </span>{" "}
                      Berlin
                    </div>
                    <div>
                      <span
                        className="font-bold"
                        style={{ color: "#16a34a" }}
                      >
                        D.
                      </span>{" "}
                      Madrid
                    </div>
                  </div>
                  <div className="ml-4">
                    <span
                      className="font-bold"
                      style={{ color: "#15803d" }}
                    >
                      Answer:
                    </span>{" "}
                    B
                  </div>
                </div>
                <div
                  className="mt-4 p-4 rounded-lg border-2"
                  style={{
                    backgroundColor: "#D5F2D5",
                    borderColor: "#074F06",
                  }}
                >
                  <h4
                    className="font-bold mb-2"
                    style={{ color: "#074F06" }}
                  >
                    📋 Important Rules:
                  </h4>
                  <ul
                    className="list-disc list-inside space-y-1 text-sm"
                    style={{ color: "#074F06" }}
                  >
                    <li>
                      Start each question with a number followed by a period
                      (1., 2., 3...)
                    </li>
                    <li>Options must start with A., B., C., or D.</li>
                    <li>
                      Each answer on a new line starting with "Answer:"
                    </li>
                    <li>PDF must contain selectable text (not scanned images)</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Access Check ── */}
        {role !== "Instructor" && role !== "admin" ? (
          <div className="bg-red-100 text-red-700 p-4 rounded-lg">
            Access Denied. Only Instructors can create tests.
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-8 space-y-6">

            {/* 1. Test Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  className="flex items-center gap-2 font-semibold text-sm mb-2"
                  style={{ color: "#074F06" }}
                >
                  <FiFileText /> Test Name *
                </label>
                <input
                  type="text"
                  className="w-full p-3 border-2 rounded-lg outline-none transition-all focus:border-green-600"
                  placeholder="e.g. Map Reading Mid-Term"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label
                  className="flex items-center gap-2 font-semibold text-sm mb-2"
                  style={{ color: "#074F06" }}
                >
                  <FiList /> Select Class *
                </label>
                <select
                  className="w-full p-3 border-2 rounded-lg outline-none transition-all bg-white focus:border-green-600"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  <option value="">-- Select Class --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* ── MANUAL: Question Bank Upload ── */}
            {!isAI && (
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border-2 border-purple-200">
                <label className="flex items-center gap-2 font-semibold text-lg mb-3 text-purple-900">
                  <FaFilePdf size={24} /> Upload Question Bank PDF *
                </label>
                <p className="text-sm text-purple-800 mb-4">
                  Upload a single PDF containing all your questions. The system
                  will randomly select questions for each set.
                </p>
                <div className="bg-white p-4 rounded-lg border-2 border-purple-300">
                  <input
                    type="file"
                    accept=".pdf"
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-100 file:text-purple-700 hover:file:bg-purple-200 cursor-pointer"
                    onChange={(e) => setQuestionBankFile(e.target.files[0])}
                  />
                  {questionBankFile && (
                    <div className="mt-3 flex items-center gap-2 text-green-700">
                      <FiCheckCircle size={20} />
                      <span className="font-semibold">
                        {questionBankFile.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── AI: Configuration Panel ── */}
            {isAI && (
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 p-6 rounded-xl border-2 border-purple-300">
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2 rounded-lg bg-purple-600">
                    <FaBrain className="text-white" size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-purple-900">
                       AI Configuration
                    </h2>
                    <p className="text-xs text-purple-700">
                      AI will read all PDFs uploaded to the selected class and
                      auto-generate questions.
                    </p>
                  </div>
                </div>

                {/* No class warning */}
                {!selectedClassId && (
                  <div className="mb-4 flex items-center gap-2 p-3 bg-amber-50 border border-amber-300 rounded-lg">
                    <FiZap className="text-amber-600" size={18} />
                    <p className="text-sm text-amber-800 font-medium">
                      Select a class above first — AI reads that class's uploaded PDFs.
                    </p>
                  </div>
                )}

                {/* Language + Difficulty */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="flex items-center gap-2 font-semibold text-sm mb-2 text-purple-900">
                      <FaLanguage /> Language
                    </label>
                    <select
                      className="w-full p-3 border-2 rounded-lg bg-white focus:border-purple-500 outline-none"
                      value={aiConfig.language}
                      onChange={(e) => updateAi("language", e.target.value)}
                    >
                      <option value="english">English</option>
                      <option value="hindi">Hindi</option>
                      <option value="roman-hindi">Roman Hindi</option>
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 font-semibold text-sm mb-2 text-purple-900">
                      <FaChartBar /> Difficulty
                    </label>
                    <select
                      className="w-full p-3 border-2 rounded-lg bg-white focus:border-purple-500 outline-none"
                      value={aiConfig.difficulty}
                      onChange={(e) => updateAi("difficulty", e.target.value)}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>

                {/* Auto-computed total banner */}
                {/* <div className="mb-4 flex items-center gap-3 p-3 bg-white border-2 border-purple-300 rounded-xl">
                  <div className="text-3xl font-black text-purple-600 leading-none">⚡</div>
                  <div>
                    <p className="text-xs text-purple-600 font-semibold uppercase tracking-wide mb-1">Auto-calculated from your set config</p>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-purple-800 font-bold">{numberOfSets} sets</span>
                      <span className="text-purple-400 font-bold">×</span>
                      <span className="text-purple-800 font-bold">{questionsPerSet} q/set</span>
                      <span className="text-purple-400 font-bold">=</span>
                      <span className="text-2xl font-black text-purple-700">{computedTotal}</span>
                      <span className="text-purple-700 font-semibold">total questions requested from AI</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Change Number of Sets or Questions Per Set below to update this.</p>
                  </div>
                </div> */}

                {/* Question type breakdown */}
                <div className="bg-white rounded-lg p-4 border border-purple-200">
                  <p className="font-semibold text-sm text-purple-900 mb-1">Question Type Breakdown</p>
                  <p className="text-xs text-gray-500 mb-3">
                    Adjust the distribution below — counts must add up to <span className="font-bold text-purple-700">{computedTotal}</span>.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { key: "num_mcq", label: "MCQ" },
                      { key: "num_tf_true", label: "True (T/F)" },
                      { key: "num_tf_false", label: "False (T/F)" },
                      { key: "num_fitb", label: "Fill in Blank" },
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">
                          {label}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={computedTotal}
                          className="w-full p-2 border-2 rounded-lg text-center font-bold focus:border-purple-500 outline-none"
                          value={aiConfig[key]}
                          onChange={(e) =>
                            updateAi(key, parseInt(e.target.value) || 0)
                          }
                        />
                      </div>
                    ))}
                  </div>

                  {/* Sum indicator */}
                  <div
                    className={`mt-3 flex items-center gap-2 text-sm font-semibold ${aiSumValid ? "text-green-700" : "text-red-600"
                      }`}
                  >
                    {aiSumValid ? <FiCheckCircle /> : <FiAlertTriangle />}
                    <span>Sum: <strong>{aiSum}</strong> / <strong>{computedTotal}</strong></span>
                    {!aiSumValid && (
                      <span className="ml-1">— difference of <strong>{Math.abs(computedTotal - aiSum)}</strong>, adjust above to fix</span>
                    )}
                  </div>
                </div>

                {/* AI status */}
                {aiStatus === "done" && aiQuestions.length > 0 && (
                  <div className="mt-3 flex items-center gap-2 bg-green-50 border border-green-300 rounded-lg p-3">
                    <FaCheckCircle className="text-green-600" />
                    <span className="text-green-800 text-sm font-semibold">
                      ✅ {aiQuestions.length} questions ready to distribute into sets!
                    </span>
                  </div>
                )}
                {aiStatus === "generating" && (
                  <div className="mt-3 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                    <span className="text-blue-800 text-sm font-semibold">
                      AI is generating questions… this may take 1–3 minutes.
                    </span>
                  </div>
                )}
              </div>
            )}

            <hr className="border-gray-100" />

            {/* 3. Set Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  className="flex items-center gap-2 font-semibold text-sm mb-3"
                  style={{ color: "#074F06" }}
                >
                  <FaLayerGroup /> Number of Sets *
                </label>
                <input
                  type="number"
                  min="1"
                  max="26"
                  className="w-full p-3 border-2 rounded-lg font-bold text-lg focus:border-green-600 outline-none"
                  value={numberOfSets}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    if (val > 0 && val <= 26) setNumberOfSets(val);
                  }}
                />
                <p className="text-xs text-gray-500 mt-1">
                  How many different test variations to create (Set A, B, C...)
                </p>
              </div>

              <div>
                <label
                  className="flex items-center gap-2 font-semibold text-sm mb-3"
                  style={{ color: "#074F06" }}
                >
                  <FiList /> Questions Per Set *
                </label>
                <input
                  type="number"
                  min="1"
                  className="w-full p-3 border-2 rounded-lg font-bold text-lg focus:border-green-600 outline-none"
                  value={questionsPerSet}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    if (val > 0) setQuestionsPerSet(val);
                  }}
                />
                <p className="text-xs text-gray-500 mt-1">
                  How many questions each student will receive
                </p>
              </div>
            </div>

            {/* AI formula banner — shown only in AI mode */}
            {/* {isAI && (
              <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-purple-300 bg-purple-50">
                <div className="text-2xl font-black text-purple-600">⚡</div>
                <div className="flex-1">
                  <p className="text-sm text-purple-700 font-semibold mb-0.5">AI Questions Calculation</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-purple-900 font-bold text-lg">{numberOfSets} sets</span>
                    <span className="text-purple-400 font-bold text-xl">×</span>
                    <span className="text-purple-900 font-bold text-lg">{questionsPerSet} questions/set</span>
                    <span className="text-purple-400 font-bold text-xl">=</span>
                    <span className="px-3 py-1 rounded-full bg-purple-600 text-white font-black text-lg">
                      {computedTotal} questions
                    </span>
                    <span className="text-purple-700 text-sm font-medium">will be requested from Mistral AI</span>
                  </div>
                </div>
              </div>
            )} */}

            {/* Info Box */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiActivity className="text-blue-600 mt-1" size={20} />
                <div className="text-sm text-blue-900">
                  <p className="font-semibold mb-1">📊 Configuration Summary:</p>
                  <ul className="space-y-1">
                    {isAI ? (
                      <>
                        <li>
                          • AI will generate{" "}
                          <span className="font-bold">
                            {aiConfig.num_questions} questions
                          </span>{" "}
                          from class PDFs using AI
                        </li>
                        <li>
                          • Questions distributed across{" "}
                          <span className="font-bold">{numberOfSets} test sets</span>
                        </li>
                        <li>
                          • Each student receives{" "}
                          <span className="font-bold">
                            {questionsPerSet} questions
                          </span>
                        </li>
                        <li>
                          • Language:{" "}
                          <span className="font-bold">{aiConfig.language}</span>{" "}
                          | Difficulty:{" "}
                          <span className="font-bold">{aiConfig.difficulty}</span>
                        </li>
                      </>
                    ) : (
                      <>
                        <li>
                          • You will create{" "}
                          <span className="font-bold">
                            {numberOfSets} different test sets
                          </span>
                        </li>
                        <li>
                          • Each set will have{" "}
                          <span className="font-bold">
                            {questionsPerSet} questions
                          </span>
                        </li>
                        <li>
                          • Questions will be{" "}
                          <span className="font-bold">randomly selected</span>{" "}
                          from your question bank
                        </li>
                        <li>
                          • Sets will be{" "}
                          <span className="font-bold">randomly assigned</span> to
                          students
                        </li>
                      </>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* 4. Exam Config */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  className="flex items-center gap-2 font-semibold text-sm mb-2"
                  style={{ color: "#074F06" }}
                >
                  Exam Type
                </label>
                <select
                  className="w-full p-3 border-2 rounded-lg bg-white focus:border-green-600 outline-none"
                  value={examConfig.examType}
                  onChange={(e) =>
                    setExamConfig({ ...examConfig, examType: e.target.value })
                  }
                >
                  <option value="UNTIMED">Untimed (Practice)</option>
                  <option value="TIMED">Timed (Duration)</option>
                </select>
              </div>
              <div>
                <label
                  className="flex items-center gap-2 font-semibold text-sm mb-2"
                  style={{ color: "#074F06" }}
                >
                  <FiCheckCircle /> Pass Threshold (Questions)
                </label>
                <input
                  type="number"
                  min="1"
                  className="w-full p-3 border-2 rounded-lg focus:border-green-600 outline-none"
                  value={examConfig.passThreshold}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setExamConfig({
                      ...examConfig,
                      passThreshold: val >= 1 ? val : 1,
                    });
                  }}
                />
              </div>
            </div>

            {examConfig.examType === "TIMED" && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex items-center gap-4">
                <FiClock className="text-blue-600" size={24} />
                <div className="flex-1">
                  <label className="font-semibold text-sm text-blue-800 block mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="w-full p-2 border rounded focus:border-blue-500 outline-none"
                    value={examConfig.durationMinutes}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setExamConfig({
                        ...examConfig,
                        durationMinutes: val >= 1 ? val : 1,
                      });
                    }}
                  />
                </div>
              </div>
            )}

            {/* ── Submit Button ── */}
            <button
              onClick={isAI ? handleAISubmit : handleManualSubmit}
              disabled={uploading || (isAI && !aiSumValid)}
              className="w-full py-4 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              style={{ backgroundColor: isAI ? "#7c3aed" : "#074F06" }}
            >
              {uploading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {isAI
                    ? "Generating with AI…"
                    : "Creating Test Sets from Question Bank…"}
                </>
              ) : isAI ? (
                <>
                  <FaBrain size={22} />
                  Generate AI Questions & Create {numberOfSets} Test Set
                  {numberOfSets !== 1 ? "s" : ""}
                </>
              ) : (
                <>
                  <FiUpload size={22} />
                  Create Test Sets from Question Bank
                </>
              )}
            </button>
          </div>
        )}

        {/* ── Format Error Modal ── */}
        {showFormatModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div
                className="p-6 rounded-t-2xl"
                style={{
                  background: "linear-gradient(to right, #074F06, #16a34a)",
                }}
              >
                <div className="flex items-center gap-3 text-white">
                  <FiActivity size={32} />
                  <div>
                    <h2 className="text-2xl font-bold">Invalid PDF Format</h2>
                    <p className="text-green-100">
                      Your PDF doesn't match the required format
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                  <h3 className="font-bold text-red-900 mb-2">
                    What went wrong?
                  </h3>
                  <ul className="list-disc list-inside mt-2 text-sm text-red-800 space-y-1">
                    <li>The PDF format doesn't match our requirements</li>
                    <li>The PDF is a scanned image (text must be selectable)</li>
                    <li>
                      Questions are not numbered correctly (must use 1., 2.,
                      3...)
                    </li>
                    <li>Options don't start with A., B., C., D.</li>
                    <li>Answer lines are missing or incorrectly formatted</li>
                  </ul>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowFormatModal(false);
                      setShowFormatGuide(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex-1 px-6 py-3 text-white rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
                    style={{ backgroundColor: "#074F06" }}
                    onMouseEnter={(e) =>
                      (e.target.style.backgroundColor = "#053d05")
                    }
                    onMouseLeave={(e) =>
                      (e.target.style.backgroundColor = "#074F06")
                    }
                  >
                    <FiFileText />
                    View Full Format Guide
                  </button>
                  <button
                    onClick={() => setShowFormatModal(false)}
                    className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition-all"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
