
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../entities/axios";
import { classAPI } from "../../entities/class";
import testAPI from "../../entities/test";
import {
    FiUser, FiBook, FiFileText, FiArrowLeft, FiArrowRight, FiAward, FiHash,
    FiShield, FiDownload, FiCheckCircle, FiBarChart2, FiX
} from "react-icons/fi";
import { FaBook, FaImage, FaVideo } from 'react-icons/fa';
import progressAPI from "../../entities/progress";
import ProgressBar from "../../components/ProgressBar";
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid
} from 'recharts';
import SubtopicsPageProgress from "../../components/SubtopicsPageProgress";

const GOLD = '#D4AF37';
const DARK = '#1A0501';
const CREAM = '#FAEEEB';

const StudentDetails = () => {
    const { studentId } = useParams();
    const navigate = useNavigate();
    const [student, setStudent] = useState(null);
    const [classes, setClasses] = useState([]);
    const [classesProgress, setClassesProgress] = useState([]);
    const [tests, setTests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedClassId, setSelectedClassId] = useState(null);
    const [activeSection, setActiveSection] = useState('overview');

    useEffect(() => {
        fetchStudentData();
    }, [studentId]);

    const fetchStudentData = async () => {
        try {
            setLoading(true);
            let userData = null;
            try {
                const userRes = await api.get(`/users/${studentId}`);
                userData = userRes.data;
            } catch (e) {
                console.warn("Individual user fetch failed, trying collection fetch...");
            }
            if (!userData || !userData.army_no) {
                const allStudentsRes = await api.get(`/otp/admin-dashboard?role=User`);
                const foundStudent = (allStudentsRes.data || []).find(s => String(s.id) === String(studentId));
                if (foundStudent) userData = { ...userData, ...foundStudent };
            }
            setStudent(userData);

            const classesData = await classAPI.getAllClasses(studentId, "User");
            const currentRole = localStorage.getItem("role");
            const currentUserId = localStorage.getItem("id");
            let filteredClasses = classesData || [];
            if (currentRole === "Instructor" && currentUserId) {
                filteredClasses = filteredClasses.filter(cls => String(cls.instructor_id) === String(currentUserId));
            }
            setClasses(filteredClasses);

            const testsData = await testAPI.getAllTests(studentId, "User");
            let filteredTests = testsData || [];
            if (currentRole === "Instructor" && currentUserId) {
                filteredTests = filteredTests.filter(t => String(t.instructor_id) === String(currentUserId));
            }
            setTests(filteredTests);

            const progressRes = await progressAPI.getStudentAllClassesProgress(studentId);
            if (progressRes.data.success) {
                let progressData = progressRes.data.data || [];
                if (currentRole === "Instructor" && currentUserId) {
                    progressData = progressData.filter(p => filteredClasses.some(cls => cls.id === p.class_id));
                }
                setClassesProgress(progressData);
            }
        } catch (err) {
            console.error("Error fetching student details:", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: CREAM }}>
                <style>{`
                  @keyframes spin3d { from { transform: rotate3d(1,1,0,0deg); } to { transform: rotate3d(1,1,0,360deg); } }
                  .loader { width: 48px; height: 48px; border-radius: 50%; border: 3px solid rgba(26,5,1,0.1); border-top-color: #D4AF37; animation: spin3d 1s linear infinite; }
                `}</style>
                <div className="text-center">
                    <div className="loader mx-auto mb-4" />
                    <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'rgba(26,5,1,0.4)' }}>Loading Profile...</p>
                </div>
            </div>
        );
    }

    if (!student) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: CREAM }}>
                <p className="text-xl font-black mb-4" style={{ color: DARK }}>Student not found</p>
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-sm"
                    style={{ backgroundColor: DARK, color: GOLD }}
                >
                    <FiArrowLeft /> Go Back
                </button>
            </div>
        );
    }

    const attemptedTests = tests.filter(t => t.score !== null);
    const avgScore = attemptedTests.length > 0
        ? Math.round(attemptedTests.reduce((sum, t) => sum + (t.score / t.total_questions) * 100, 0) / attemptedTests.length)
        : 0;

    return (
        <div className="min-h-screen pb-16" style={{ backgroundColor: CREAM, fontFamily: "'Inter', sans-serif" }}>
            <style>{`
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
              @keyframes slideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
              @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
              @keyframes shimmer { 0%{background-position:-200% center;} 100%{background-position:200% center;} }
              @keyframes barGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
              .slide-up { animation: slideUp 0.5s ease-out forwards; }
              .fade-in { animation: fadeIn 0.4s ease-out forwards; }
              .gold-text { background: linear-gradient(90deg,#D4AF37,#F7E98E,#D4AF37); background-size:200% auto; animation: shimmer 3s linear infinite; -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; }
              .card { background:white; border-radius:16px; border:1.5px solid rgba(26,5,1,0.06); box-shadow:0 4px 24px rgba(26,5,1,0.06); }
              .nav-tab { padding:8px 16px; border-radius:12px; font-size:10px; font-weight:900; text-transform:uppercase; letter-spacing:0.15em; cursor:pointer; transition:all 0.25s ease; }
              .nav-tab:hover { background:rgba(26,5,1,0.05); }
              .nav-tab.active { background:#1A0501; color:#D4AF37; }
              .test-row { transition:all 0.2s ease; }
              .test-row:hover { background:rgba(212,175,55,0.06); }
              ::-webkit-scrollbar { width:4px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:rgba(26,5,1,0.15); border-radius:10px; }
            `}</style>

            {/* ── Sticky Header ── */}
            <div className="sticky top-0 z-20 border-b" style={{ backgroundColor: 'rgba(250,238,235,0.92)', backdropFilter: 'blur(16px)', borderColor: 'rgba(26,5,1,0.08)' }}>
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2.5 rounded-xl transition-all hover:scale-110"
                            style={{ backgroundColor: DARK, color: GOLD }}
                        >
                            <FiArrowLeft size={18} />
                        </button>
                        <div>
                            <h1 className="text-base font-black tracking-tight" style={{ color: DARK }}>Student Profile</h1>
                            <p className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: 'rgba(26,5,1,0.35)' }}>Management Console</p>
                        </div>
                    </div>
                    <button
                        onClick={() => window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/users/download-profile/${studentId}`, "_blank")}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:scale-105"
                        style={{ backgroundColor: DARK, color: GOLD }}
                    >
                        <FiDownload size={14} />
                        Download PDF
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 mt-8">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

                    {/* ── LEFT: Profile Card ── */}
                    <div className="lg:col-span-1 space-y-5 slide-up" style={{ animationDelay: '50ms' }}>
                        {/* Profile Card */}
                        <div className="card overflow-hidden">
                            <div className="h-20 relative" style={{ background: `linear-gradient(135deg, ${DARK}, #3d0c04)` }}>
                                <div className="absolute -bottom-8 left-6">
                                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center border-4" style={{ backgroundColor: CREAM, borderColor: CREAM }}>
                                        <FiUser size={32} style={{ color: DARK }} />
                                    </div>
                                </div>
                            </div>
                            <div className="pt-12 pb-6 px-6">
                                <h2 className="text-xl font-black tracking-tight mb-0.5" style={{ color: DARK }}>{student.name}</h2>
                                <p className="text-sm font-bold mb-1" style={{ color: GOLD }}>{student.rank || "Unknown Rank"}</p>
                                <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'rgba(26,5,1,0.4)' }}>
                                    Army No: {student.army_no || student.armyNo || "N/A"}
                                </p>

                                <div className="mt-5 space-y-3">
                                    {[
                                        { icon: <FiShield size={14} />, label: 'Unit', value: student.unit || "N/A" },
                                        { icon: <FiHash size={14} />, label: 'Course No.', value: student.course_no || student.courseNo || "N/A" },
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ backgroundColor: CREAM }}>
                                            <div className="p-1.5 rounded-lg" style={{ backgroundColor: DARK, color: GOLD }}>{item.icon}</div>
                                            <div>
                                                <p className="text-[8px] font-black uppercase tracking-wider" style={{ color: 'rgba(26,5,1,0.4)' }}>{item.label}</p>
                                                <p className="text-xs font-bold" style={{ color: DARK }}>{item.value}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="card p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <FiAward style={{ color: GOLD }} size={16} />
                                <p className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: DARK }}>Quick Stats</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { label: 'Tests Done', value: `${attemptedTests.length}/${tests.length}` },
                                    { label: 'Classes', value: classes.length },
                                    { label: 'Avg Score', value: `${avgScore}%` },
                                    { label: 'Pending', value: tests.length - attemptedTests.length },
                                ].map((s, i) => (
                                    <div key={i} className="p-3 rounded-xl text-center" style={{ backgroundColor: CREAM }}>
                                        <p className="text-xl font-black" style={{ color: DARK }}>{s.value}</p>
                                        <p className="text-[8px] font-black uppercase tracking-wider mt-0.5" style={{ color: 'rgba(26,5,1,0.4)' }}>{s.label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* ── RIGHT: Content Tabs ── */}
                    <div className="lg:col-span-3 slide-up" style={{ animationDelay: '100ms' }}>
                        {/* Tab Nav */}
                        <div className="flex items-center gap-2 mb-6 p-1.5 rounded-2xl" style={{ backgroundColor: 'white', border: '1.5px solid rgba(26,5,1,0.06)' }}>
                            {[
                                { id: 'overview', label: 'Overview', icon: <FiBarChart2 size={13} /> },
                                { id: 'progress', label: 'Progress', icon: <FiBook size={13} /> },
                                { id: 'tests', label: 'Tests', icon: <FiFileText size={13} /> },
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveSection(tab.id)}
                                    className={`nav-tab flex items-center gap-1.5 flex-1 justify-center ${activeSection === tab.id ? 'active' : ''}`}
                                    style={activeSection !== tab.id ? { color: 'rgba(26,5,1,0.5)' } : {}}
                                >
                                    {tab.icon} {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* ── OVERVIEW TAB (Progress Chart) ── */}
                        {activeSection === 'overview' && (
                            <div className="fade-in space-y-6">
                                <div className="card p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <div>
                                            <h3 className="text-base font-black" style={{ color: DARK }}>Class Progress Overview</h3>
                                            <p className="text-[9px] font-black uppercase tracking-wider mt-0.5" style={{ color: 'rgba(26,5,1,0.35)' }}>
                                                {classes.length} {classes.length === 1 ? 'Class' : 'Classes'} Enrolled
                                            </p>
                                        </div>
                                        <span className="chip" style={{ backgroundColor: DARK, color: GOLD }}>
                                            {classes.length} total
                                        </span>
                                    </div>

                                    {classes.length === 0 ? (
                                        <div className="py-12 text-center border border-dashed rounded-2xl" style={{ borderColor: 'rgba(26,5,1,0.15)' }}>
                                            <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'rgba(26,5,1,0.3)' }}>No classes assigned yet</p>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="h-52 w-full rounded-2xl overflow-hidden p-3" style={{ backgroundColor: CREAM }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart
                                                        data={classes.map(cls => {
                                                            const progress = classesProgress.find(p => p.class_id === cls.id);
                                                            return {
                                                                name: cls.class_name,
                                                                id: cls.id,
                                                                progress: parseFloat(progress?.overall_completion_percentage || 0)
                                                            };
                                                        })}
                                                        margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
                                                        onClick={(state) => {
                                                            if (state && state.activePayload) {
                                                                const clickedId = state.activePayload[0].payload.id;
                                                                setSelectedClassId(clickedId === selectedClassId ? null : clickedId);
                                                            }
                                                        }}
                                                    >
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(26,5,1,0.06)" />
                                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'rgba(26,5,1,0.5)', fontSize: 9, fontWeight: 700 }} interval={0} />
                                                        <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'rgba(26,5,1,0.3)', fontSize: 9 }} tickFormatter={(v) => `${v}%`} />
                                                        <Tooltip
                                                            cursor={false}
                                                            content={({ active, payload }) => {
                                                                if (active && payload?.length) {
                                                                    return (
                                                                        <div className="px-3 py-2 rounded-xl shadow-2xl" style={{ backgroundColor: DARK, border: 'none' }}>
                                                                            <p className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{payload[0].payload.name}</p>
                                                                            <p className="text-lg font-black" style={{ color: GOLD }}>{payload[0].value.toFixed(0)}%</p>
                                                                        </div>
                                                                    );
                                                                }
                                                                return null;
                                                            }}
                                                        />
                                                        <Bar dataKey="progress" radius={[6, 6, 0, 0]} barSize={36} className="cursor-pointer">
                                                            {classes.map((cls, index) => (
                                                                <Cell
                                                                    key={`cell-${index}`}
                                                                    fill={selectedClassId === cls.id ? GOLD : DARK}
                                                                />
                                                            ))}
                                                        </Bar>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>

                                            {!selectedClassId && (
                                                <div className="mt-4 text-center p-3 rounded-xl" style={{ backgroundColor: CREAM }}>
                                                    <p className="text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2" style={{ color: 'rgba(26,5,1,0.5)' }}>
                                                        <FiArrowRight size={12} /> Click a bar to see detailed progress
                                                    </p>
                                                </div>
                                            )}

                                            {selectedClassId && (() => {
                                                const p = classesProgress.find(cp => cp.class_id === selectedClassId);
                                                return (
                                                    <div className="mt-4 fade-in rounded-2xl overflow-hidden" style={{ border: `2px solid ${GOLD}` }}>
                                                        <div className="flex items-center justify-between px-5 py-3.5" style={{ backgroundColor: DARK }}>
                                                            <div>
                                                                <h4 className="font-black text-white text-sm">
                                                                    {classes.find(c => c.id === selectedClassId)?.class_name}
                                                                </h4>
                                                                <p className="text-[8px] font-black uppercase tracking-wider mt-0.5" style={{ color: 'rgba(212,175,55,0.7)' }}>Detailed Progress Breakdown</p>
                                                            </div>
                                                            <button
                                                                onClick={() => setSelectedClassId(null)}
                                                                className="p-1.5 rounded-lg hover:bg-white/10 transition-all"
                                                                style={{ color: 'rgba(255,255,255,0.6)' }}
                                                            >
                                                                <FiX size={14} />
                                                            </button>
                                                        </div>
                                                        <div className="p-5 space-y-4" style={{ backgroundColor: 'white' }}>
                                                            {!p ? (
                                                                <p style={{ color: 'rgba(26,5,1,0.4)' }} className="text-sm">No detailed progress found.</p>
                                                            ) : (
                                                                <>
                                                                    <div className="flex items-center justify-between">
                                                                        <div>
                                                                            <p className="text-[9px] font-black uppercase tracking-wider mb-1" style={{ color: 'rgba(26,5,1,0.4)' }}>Overall Completion</p>
                                                                            <div className="flex items-baseline gap-3">
                                                                                <span className="text-4xl font-black" style={{ color: DARK }}>
                                                                                    {parseFloat(p.overall_completion_percentage || 0).toFixed(0)}%
                                                                                </span>
                                                                                <span className="text-xs font-black px-2 py-0.5 rounded-lg" style={{ backgroundColor: CREAM, color: DARK }}>
                                                                                    {p.completed_documents}/{p.total_documents} Items
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        <FiAward size={40} style={{ color: GOLD }} />
                                                                    </div>
                                                                    <ProgressBar percentage={parseFloat(p.overall_completion_percentage || 0)} height="h-3" />
                                                                    <div className="grid grid-cols-3 gap-3">
                                                                        {[
                                                                            { icon: <FaBook />, label: 'PDF', pct: p.pdf_completion_percentage, color: '#ef4444', bg: '#fef2f2' },
                                                                            { icon: <FaImage />, label: 'Image', pct: p.image_completion_percentage, color: '#3b82f6', bg: '#eff6ff' },
                                                                            { icon: <FaVideo />, label: 'Video', pct: p.video_completion_percentage, color: '#8b5cf6', bg: '#f5f3ff' },
                                                                        ].map((item, i) => (
                                                                            <div key={i} className="p-3 rounded-xl" style={{ backgroundColor: item.bg }}>
                                                                                <div className="flex items-center gap-1.5 mb-2" style={{ color: item.color }}>
                                                                                    {item.icon}
                                                                                    <span className="text-[9px] font-black uppercase tracking-wider text-gray-600">{item.label}</span>
                                                                                </div>
                                                                                <p className="text-2xl font-black" style={{ color: item.color }}>{Math.round(item.pct)}%</p>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                    <button
                                                                        onClick={() => navigate(`/${selectedClassId}/docs`)}
                                                                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:scale-[1.02]"
                                                                        style={{ backgroundColor: DARK, color: GOLD }}
                                                                    >
                                                                        <FiBook size={14} /> View Course Content <FiArrowRight size={14} />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ── PROGRESS TAB ── */}
                        {activeSection === 'progress' && (
                            <div className="fade-in space-y-5">
                                {classes.length === 0 ? (
                                    <div className="card p-12 text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'rgba(26,5,1,0.3)' }}>No enrolled classes</p>
                                    </div>
                                ) : classes.map((cls, index) => (
                                    <div key={cls.id} className="card overflow-hidden">
                                        <div className="flex items-center gap-3 px-5 py-4" style={{ backgroundColor: DARK }}>
                                            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black" style={{ backgroundColor: GOLD, color: DARK }}>
                                                {index + 1}
                                            </div>
                                            <h4 className="font-black text-white text-sm flex-1">{cls.class_name}</h4>
                                        </div>
                                        <div className="p-5">
                                            <SubtopicsPageProgress classId={cls.id} studentId={studentId} embedded={true} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* ── TESTS TAB ── */}
                        {activeSection === 'tests' && (
                            <div className="fade-in">
                                <div className="card overflow-hidden">
                                    <div className="flex items-center justify-between px-6 py-4" style={{ backgroundColor: DARK }}>
                                        <div className="flex items-center gap-2">
                                            <FiFileText style={{ color: GOLD }} size={16} />
                                            <h3 className="font-black text-white text-sm uppercase tracking-wide">Attempted Tests</h3>
                                        </div>
                                        <span className="chip" style={{ backgroundColor: GOLD, color: DARK }}>
                                            {attemptedTests.length} done
                                        </span>
                                    </div>
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr style={{ backgroundColor: CREAM }}>
                                                <th className="px-6 py-3.5 text-[8px] font-black uppercase tracking-[0.2em]" style={{ color: 'rgba(26,5,1,0.5)' }}>Test Name</th>
                                                <th className="px-6 py-3.5 text-[8px] font-black uppercase tracking-[0.2em]" style={{ color: 'rgba(26,5,1,0.5)' }}>Status</th>
                                                <th className="px-6 py-3.5 text-[8px] font-black uppercase tracking-[0.2em] text-center" style={{ color: 'rgba(26,5,1,0.5)' }}>Score</th>
                                                <th className="px-6 py-3.5 text-[8px] font-black uppercase tracking-[0.2em] text-right" style={{ color: 'rgba(26,5,1,0.5)' }}>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y" style={{ borderColor: 'rgba(26,5,1,0.05)' }}>
                                            {tests.map((t) => {
                                                const attempted = t.score !== null;
                                                return (
                                                    <tr key={t.id} className="test-row">
                                                        <td className="px-6 py-4">
                                                            <p className="font-black text-sm" style={{ color: DARK }}>{t.title || t.test_title}</p>
                                                            <p className="text-[8px] font-black uppercase tracking-wider mt-0.5" style={{ color: 'rgba(26,5,1,0.35)' }}>{t.exam_type || 'STANDARD'}</p>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <span className="chip" style={{
                                                                backgroundColor: attempted ? '#dcfce7' : CREAM,
                                                                color: attempted ? '#166534' : 'rgba(26,5,1,0.5)'
                                                            }}>
                                                                {attempted ? '✓ Done' : 'Pending'}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            {attempted ? (
                                                                <div className="flex flex-col items-center">
                                                                    <span className="font-black text-base" style={{ color: DARK }}>
                                                                        {t.score} <span className="text-xs font-bold" style={{ color: 'rgba(26,5,1,0.3)' }}>/ {t.total_questions}</span>
                                                                    </span>
                                                                    <div className="w-16 h-1.5 rounded-full mt-1.5" style={{ backgroundColor: CREAM }}>
                                                                        <div
                                                                            className="h-full rounded-full"
                                                                            style={{
                                                                                width: `${(t.score / t.total_questions) * 100}%`,
                                                                                backgroundColor: GOLD
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <span style={{ color: 'rgba(26,5,1,0.2)' }} className="font-black">—</span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 text-right">
                                                            {attempted && (
                                                                <button
                                                                    onClick={() => navigate(`/review/${t.test_set_id}/${studentId}`)}
                                                                    className="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all hover:scale-105"
                                                                    style={{ backgroundColor: DARK, color: GOLD }}
                                                                >
                                                                    View Review
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            {tests.length === 0 && (
                                                <tr>
                                                    <td colSpan="4" className="px-6 py-12 text-center text-[10px] font-black uppercase tracking-widest" style={{ color: 'rgba(26,5,1,0.3)' }}>
                                                        No test history found
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDetails;
