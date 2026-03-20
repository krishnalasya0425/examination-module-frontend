import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import setTestAPI from "../entities/settest";
import scoreAPI from "../entities/score";
import {
    FiDownload, FiArrowLeft, FiClock, FiFileText,
    FiAward, FiTrash2, FiUsers, FiCheckCircle, FiXCircle
} from "react-icons/fi";

const GOLD = '#D4AF37';
const DARK = '#1A0501';
const CREAM = '#FAEEEB';

const ClassWiseScore = () => {
    const navigate = useNavigate();
    const { testId } = useParams();
    const [testSetResults, setTestSetResults] = useState(null);
    const [selectedSetId, setSelectedSetId] = useState(null);
    const [selectedSetName, setSelectedSetName] = useState("");
    const [loadingResults, setLoadingResults] = useState(false);

    const [data, setData] = useState({
        test_id: null,
        total_sets: 0,
        sets: []
    });

    useEffect(() => {
        fetchData();
    }, [testId]);

    const fetchData = async () => {
        try {
            const data1 = await setTestAPI.getSetTest(testId);
            setData(data1);
            if (data1.sets.length > 0 && !selectedSetId) {
                handleTestData(data1.sets[0].set_id, data1.sets[0].set_name);
            }
        } catch (err) {
            console.error("Failed to load score data", err);
        }
    };

    const handleTestData = async (testSetId, setName) => {
        try {
            setTestSetResults(null);
            setSelectedSetId(testSetId);
            setSelectedSetName(setName);
            setLoadingResults(true);

            const data2 = await scoreAPI.getTestSetResults(testSetId);
            setTestSetResults(data2);
        } catch (err) {
            console.error("Failed to load test set results", err);
            const errorMessage = err.message || "Failed to load test set results";
            alert(`Error: ${errorMessage}\n\nPlease check your connection or permissions.`);
            setSelectedSetId(null);
            setSelectedSetName("");
            setTestSetResults(null);
        } finally {
            setLoadingResults(false);
        }
    };

    const handleDeleteSet = async (e, setId) => {
        e.stopPropagation();
        if (window.confirm("Are you sure you want to delete this sub-test?")) {
            try {
                await setTestAPI.deleteSubTest(setId);
                alert("Sub-test deleted successfully");
                if (selectedSetId === setId) {
                    setTestSetResults(null);
                    setSelectedSetId(null);
                }
                fetchData();
            } catch (err) {
                alert("Failed to delete sub-test");
            }
        }
    };

    const calculateStats = () => {
        if (!testSetResults?.results) return { attempted: 0, passed: 0, failed: 0, notAttempted: 0 };
        const passed = testSetResults.results.filter(s => s.score !== null && s.score >= testSetResults.pass_threshold).length;
        const failed = testSetResults.results.filter(s => s.score !== null && s.score < testSetResults.pass_threshold).length;
        const notAttempted = testSetResults.results.filter(s => s.score === null).length;
        const attempted = passed + failed;
        return { attempted, passed, failed, notAttempted, total: testSetResults.results.length };
    };

    const stats = calculateStats();

    return (
        <div className="min-h-screen pb-16" style={{ backgroundColor: CREAM, fontFamily: "'Inter', sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
                @keyframes slideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
                .slide-up { animation: slideUp 0.5s ease-out forwards; }
                .card { background:white; border-radius:16px; border:1.5px solid rgba(26,5,1,0.06); box-shadow:0 4px 24px rgba(26,5,1,0.06); }
                .tab:hover { background:rgba(212,175,55,0.06); }
                ::-webkit-scrollbar { width:4px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:rgba(26,5,1,0.15); border-radius:10px; }
            `}</style>

            {/* ── Sticky Header ── */}
            <div className="sticky top-0 z-20 border-b" style={{ backgroundColor: 'rgba(250,238,235,0.92)', backdropFilter: 'blur(16px)', borderColor: 'rgba(26,5,1,0.08)' }}>
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2.5 rounded-xl transition-all hover:scale-110 flex items-center justify-center"
                            style={{ backgroundColor: DARK, color: GOLD }}
                        >
                            <FiArrowLeft size={18} />
                        </button>
                        <div>
                            <h1 className="text-base font-black tracking-tight" style={{ color: DARK }}>Test Analytics</h1>
                            <p className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: 'rgba(26,5,1,0.35)' }}>Monitor Sub-sets</p>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/tests/download/${testId}`, "_blank")}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:scale-105"
                            style={{ backgroundColor: 'white', color: DARK, border: `1.5px solid ${DARK}` }}
                        >
                            <FiDownload size={14} /> Questions PDF
                        </button>
                        <button
                            onClick={() => window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/score/report/all-sets/${testId}`, "_blank")}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:scale-105 shadow-xl"
                            style={{ backgroundColor: DARK, color: GOLD }}
                        >
                            <FiDownload size={14} /> Full Report
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 mt-8 space-y-8">

                {/* Section 1: Sub-Test Sets */}
                <div className="card p-6 slide-up" style={{ animationDelay: '50ms' }}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2.5 rounded-xl" style={{ backgroundColor: DARK, color: GOLD }}>
                            <FiFileText size={18} />
                        </div>
                        <div>
                            <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: DARK }}>Available Sub-Sets</h2>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{data.total_sets} Sets Available</p>
                        </div>
                    </div>

                    {data.sets.length === 0 ? (
                        <div className="text-center py-12 rounded-2xl border border-dashed" style={{ borderColor: 'rgba(26,5,1,0.15)' }}>
                            <FiFileText size={24} style={{ color: 'rgba(26,5,1,0.2)', margin: '0 auto 12px' }} />
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">No sub-sets found</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {data.sets.map((set) => {
                                const isSelected = selectedSetId === set.set_id;
                                return (
                                    <div
                                        key={set.set_id}
                                        onClick={() => handleTestData(set.set_id, set.set_name)}
                                        className="relative p-4 rounded-2xl cursor-pointer transition-all border-2 flex flex-col justify-between"
                                        style={{
                                            backgroundColor: isSelected ? 'white' : CREAM,
                                            borderColor: isSelected ? GOLD : 'transparent',
                                            boxShadow: isSelected ? `0 8px 24px rgba(212,175,55,0.15)` : 'none',
                                            minHeight: '120px'
                                        }}
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <h3 className="font-black text-sm" style={{ color: DARK }}>{set.set_name}</h3>
                                            <span className="px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest" style={{ backgroundColor: DARK, color: GOLD }}>
                                                {set.exam_type || 'U'}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 mt-auto">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/subtest/download/${set.set_id}`, "_blank"); }}
                                                className="flex items-center justify-center py-2 rounded-xl text-[9px] font-black uppercase transition-all"
                                                style={{ backgroundColor: 'white', color: DARK, border: '1px solid rgba(26,5,1,0.1)' }}
                                            >
                                                Questions
                                            </button>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/subtest/download-results/${set.set_id}`, "_blank"); }}
                                                    className="flex-1 flex items-center justify-center py-2 rounded-xl text-[9px] font-black uppercase transition-all"
                                                    style={{ backgroundColor: DARK, color: GOLD }}
                                                >
                                                    Results
                                                </button>
                                                <button
                                                    onClick={(e) => handleDeleteSet(e, set.set_id)}
                                                    className="w-8 flex items-center justify-center rounded-xl transition-all"
                                                    style={{ backgroundColor: '#fff', color: '#ef4444', border: '1px solid #fee2e2' }}
                                                >
                                                    <FiTrash2 size={12} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Section 2: Results */}
                {loadingResults ? (
                    <div className="card p-12 text-center slide-up" style={{ animationDelay: '100ms' }}>
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto mb-3" style={{ borderColor: GOLD }}></div>
                        <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'rgba(26,5,1,0.4)' }}>Loading Data...</p>
                    </div>
                ) : testSetResults && (
                    <div className="card overflow-hidden slide-up flex flex-col min-h-[500px]" style={{ animationDelay: '100ms' }}>
                        <div className="p-6 border-b flex flex-col md:flex-row md:items-center md:justify-between gap-4" style={{ backgroundColor: 'white', borderColor: 'rgba(26,5,1,0.06)' }}>
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl" style={{ backgroundColor: DARK, color: GOLD }}>
                                    <FiAward size={18} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: DARK }}>{selectedSetName} Results</h2>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Performance Analysis</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="px-4 py-2 rounded-xl flex items-center gap-2" style={{ backgroundColor: CREAM }}>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-gray-500">Pass Mark:</span>
                                    <span className="text-xs font-black" style={{ color: DARK }}>{testSetResults.pass_threshold}</span>
                                </div>
                                <button
                                    onClick={() => window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/subtest/download-results/${selectedSetId}`, "_blank")}
                                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:scale-105 shadow-xl"
                                    style={{ backgroundColor: DARK, color: GOLD }}
                                >
                                    <FiDownload size={14} /> Full Set Report
                                </button>
                            </div>
                        </div>

                        {/* Stats Widgets */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6" style={{ backgroundColor: CREAM }}>
                            {[
                                { label: 'Total', value: stats.total, icon: <FiUsers />, color: DARK },
                                { label: 'Passed', value: stats.passed, icon: <FiCheckCircle />, color: '#16a34a' },
                                { label: 'Failed', value: stats.failed, icon: <FiXCircle />, color: '#dc2626' },
                                { label: 'Pending', value: stats.notAttempted, icon: <FiClock />, color: '#d97706' },
                            ].map((s, i) => (
                                <div key={i} className="bg-white p-4 rounded-2xl flex items-center justify-between border shadow-sm" style={{ borderColor: 'rgba(26,5,1,0.04)' }}>
                                    <div>
                                        <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1">{s.label}</p>
                                        <p className="text-xl font-black" style={{ color: s.color }}>{s.value}</p>
                                    </div>
                                    <div className="p-2.5 rounded-xl" style={{ backgroundColor: CREAM, color: s.color }}>
                                        {s.icon}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="overflow-x-auto flex-grow">
                            <table className="w-full text-left bg-white">
                                <thead>
                                    <tr style={{ backgroundColor: CREAM }}>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.2em] text-gray-400 w-16">#</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Student</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Course / Unit</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.2em] text-gray-400 text-center">Score</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y" style={{ borderColor: 'rgba(26,5,1,0.05)' }}>
                                    {testSetResults.results?.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center border-b-0">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">No students assigned</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        testSetResults.results?.map((student, index) => {
                                            const attempted = student.score !== null;
                                            const passed = attempted && student.score >= testSetResults.pass_threshold;

                                            return (
                                                <tr key={student.student_id} className="tab transition-colors">
                                                    <td className="px-6 py-4 font-black text-xs" style={{ color: 'rgba(26,5,1,0.3)' }}>
                                                        {(index + 1).toString().padStart(2, '0')}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-white uppercase" style={{ backgroundColor: DARK }}>
                                                                {student.name?.charAt(0) || 'S'}
                                                            </div>
                                                            <div>
                                                                <p className="font-black text-sm" style={{ color: DARK }}>{student.name}</p>
                                                                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mt-0.5">{student.army_no}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className="font-black text-xs" style={{ color: DARK }}>{student.course_no}</p>
                                                        <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mt-0.5">{student.unit}</p>
                                                    </td>
                                                    <td className="px-6 py-4 text-center">
                                                        {attempted ? (
                                                            <div className="flex flex-col items-center gap-1.5">
                                                                <span className="font-black text-base" style={{ color: DARK }}>
                                                                    {student.score} <span className="text-xs" style={{ color: 'rgba(26,5,1,0.3)' }}>/ {testSetResults.results[0]?.total_questions || '0'}</span>
                                                                </span>
                                                                <span className="px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest" style={{
                                                                    backgroundColor: passed ? '#dcfce7' : '#fee2e2',
                                                                    color: passed ? '#166534' : '#991b1b'
                                                                }}>
                                                                    {passed ? 'Pass' : 'Fail'}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest mx-auto flex items-center gap-1 w-fit" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
                                                                <FiClock size={10} /> Pending
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                disabled={!attempted}
                                                                onClick={() => window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/score/download/${selectedSetId}/${student.student_id}`, "_blank")}
                                                                className="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all disabled:opacity-50"
                                                                style={{ backgroundColor: CREAM, color: DARK }}
                                                            >
                                                                PDF
                                                            </button>
                                                            <button
                                                                disabled={!attempted}
                                                                onClick={() => navigate(`/review/${testSetResults.test_set_id}/${student.student_id}`)}
                                                                className="px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                                                                style={{ backgroundColor: DARK, color: GOLD }}
                                                            >
                                                                Review
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClassWiseScore;