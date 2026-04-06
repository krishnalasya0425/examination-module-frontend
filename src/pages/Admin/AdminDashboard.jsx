
import { useEffect, useState, useMemo } from "react";
import api from "../../entities/axios";
import { classAPI } from "../../entities/class";
import retestAPI from "../../entities/retest";
import { useNavigate } from "react-router-dom";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaUserGraduate, FaChalkboardTeacher, FaPlus, FaSignOutAlt,
  FaEdit, FaTrash, FaCheck, FaKey, FaSearch, FaSync,
  FaFileSignature, FaChartLine, FaUsers, FaArrowRight,
  FaCogs, FaBell, FaDatabase, FaShieldAlt, FaMagic
} from "react-icons/fa";
import { FiX, FiMenu, FiChevronRight, FiGrid, FiList, FiTrendingUp, FiDownload } from "react-icons/fi";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { useAuth } from "../../context/AuthContext";
import TestMaker from "../../components/ParseQuestions";
import TestManagement from "../../components/Scoremodal";

const RANK_OPTIONS = [
  "Sepoy (Sep)", "Rifleman (RFN)", "Lance Naik (L/Nk)", "Naik (Nk)",
  "Havildar (Hav)", "Naib Subedar (Nb Sub)", "Subedar (Sub)",
  "Subedar Major (Sub Maj)", "Lieutenant (Lt)", "Captain (Capt)",
  "Major (Maj)", "Lieutenant Colonel (Lt Col)", "Colonel (Col)", "Others"
];

const COLORS = ['#D4AF37', '#8B0000', '#1A0501', '#E2725B', '#4A5568', '#718096'];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout: authLogout } = useAuth();

  // UI State
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid");

  // Data State
  const [usersInfo, setUsersInfo] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: "", rank: "", unit: "", course_no: "", army_no: "",
    role: "User", password: "", status: "", class_id: "",
  });
  const [showModal, setShowModal] = useState(false);
  const [instructorClasses, setInstructorClasses] = useState([]);
  const [allClasses, setAllClasses] = useState([]);
  const [approvingStudent, setApprovingStudent] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [retestRequests, setRetestRequests] = useState([]);
  const [loadingRetests, setLoadingRetests] = useState(false);
  const [retestHistory, setRetestHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [otpPanel, setOtpPanel] = useState(null); // { name, armyNo, otp }

  // Classes and Tests integrated state
  const [tests, setTests] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [allInstructors, setAllInstructors] = useState([]);
  const [selectedInstructorIds, setSelectedInstructorIds] = useState([]);
  const [newClassInputName, setNewClassInputName] = useState("");
  const [showManageInstructorsModal, setShowManageInstructorsModal] = useState(false);
  const [selectedClassForInstructors, setSelectedClassForInstructors] = useState(null);
  const [classInstructors, setClassInstructors] = useState([]);

  const role = localStorage.getItem("role");
  const instructorId = localStorage.getItem("id");
  const isManagement = ["Admin", "SuperAdmin", "admin"].includes(role);
  const isSuperAdmin = role === "SuperAdmin";
  const isInstructorOrExaminer = ["Instructor", "Examiner"].includes(role);

  // Auth check
  useEffect(() => {
    if (!localStorage.getItem("token")) navigate("/login");
  }, [navigate]);

  // Initial Data Fetch
  useEffect(() => {
    loadAllData();
  }, []);

  // Sync usersInfo when activeTab changes
  useEffect(() => {
    const roleMap = {
      students: "User",
      instructors: "Instructor",
      examiners: "Examiner",
      admins: "Admin"
    };

    if (roleMap[activeTab]) {
      fetchUsers(roleMap[activeTab]);
    } else if (activeTab === "retest") {
      fetchRetestRequests();
    } else if (activeTab === "history") {
      fetchRetestHistory();
    } else if (activeTab === "classes") {
      fetchInstructorClasses();
    } else if (activeTab === "tests") {
      fetchTests();
    }
  }, [activeTab]);

  const loadAllData = async () => {
    setStatsLoading(true);
    try {
      // Run stats and basic user data fetching
      await fetchAllUsersForStats();

      // Determine what to fetch based on role
      const tasks = [];

      if (isInstructorOrExaminer) {
        tasks.push(fetchInstructorClasses());
        if (role === "Examiner") tasks.push(fetchRetestRequests());
        tasks.push(fetchTests());
      }

      if (isManagement) {
        tasks.push(fetchRetestHistory());
        tasks.push(fetchInstructorClasses());
        tasks.push(fetchTests());
        tasks.push(fetchInstructors()); // For class assignments
      }

      await Promise.all(tasks).catch(err => console.error("Data fetch error:", err));
    } catch (err) {
      console.error("Critical error loading dashboard data:", err);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchInstructors = async () => {
    try {
      const res = await api.get('/otp/admin-dashboard?role=Instructor');
      // Filter out System Admin if needed, but usually fine
      setAllInstructors(res.data.filter(i => i.name !== "System Admin"));
    } catch (err) {
      console.error("Error fetching instructors:", err);
    }
  };

  const fetchTests = async () => {
    try {
      // Examiner and Management should view all tests
      const res = (isManagement || role === "Examiner") ? await api.get('/tests') : await api.get(`/tests?id=${instructorId}`);
      setTests(res.data);
    } catch (err) {
      console.error("Error fetching tests:", err);
    }
  };

  const fetchAllUsersForStats = async () => {
    try {
      // Fetch all roles to get counts
      const roles = ["User", "Instructor", "Examiner", "Admin"];
      const promises = roles.map(r => api.get(`/otp/admin-dashboard?role=${r}`));
      const results = await Promise.all(promises);
      const combined = results.flatMap((res, idx) => res.data.map(u => ({ ...u, roleLabel: roles[idx] })));
      setAllUsers(combined);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async (userRole) => {
    try {
      let queryParams = `role=${userRole}`;
      // Instructors only see their own students
      if (role === "Instructor" && userRole === 'User') {
        queryParams += `&instructorId=${instructorId}`;
      }
      const otpRes = await api.get(`/otp/admin-dashboard?${queryParams}`);
      setUsersInfo(otpRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInstructorClasses = async () => {
    try {
      // Management and Examiners see all classes, Instructors see only their assigned ones
      const classes = (isManagement || role === "Examiner")
        ? await classAPI.getAllClasses(null, role)
        : await classAPI.getAllClasses(instructorId, role);
      setInstructorClasses(classes);
    } catch (err) {
      console.error("Error fetching classes:", err);
    }
  };

  const fetchRetestRequests = async () => {
    try {
      setLoadingRetests(true);
      const res = await retestAPI.getInstructorRequests(role === 'Examiner' ? 'all' : instructorId);
      setRetestRequests(res.data);
    } catch (err) {
      console.error("Error fetching retest requests:", err);
    } finally {
      setLoadingRetests(false);
    }
  };

  const fetchRetestHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await retestAPI.getRetestHistory();
      setRetestHistory(res.data);
    } catch (err) {
      console.error("Error fetching retest history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleRetestStatus = async (requestId, status) => {
    try {
      await retestAPI.updateStatus(requestId, status);
      fetchRetestRequests();
      // Using a more modern alert would be better but keeping functionality identical
      alert(`Retest request ${status}`);
    } catch (err) {
      alert("Failed to update status");
    }
  };

  const handleCreateClass = async () => {
    if (!newClassInputName.trim()) return alert("Class name required");
    try {
      const formData = new FormData();
      formData.append("class_name", newClassInputName);
      formData.append("created_by", instructorId); // ID of the person creating it
      if (selectedInstructorIds.length > 0) {
        formData.append("instructor_ids", JSON.stringify(selectedInstructorIds));
      }

      await classAPI.adminAddClass(formData);

      setShowAddModal(false);
      setNewClassInputName("");
      setSelectedInstructorIds([]);
      fetchInstructorClasses();
      alert("Class established successfully");
    } catch (err) {
      console.error(err);
      alert(err.message || "Error creating class");
    }
  };

  const toggleInstructorSelection = (id) => {
    setSelectedInstructorIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const openManageInstructors = async (cls) => {
    setSelectedClassForInstructors(cls);
    try {
      const instructors = await classAPI.getInstructorsInClass(cls.id);
      setClassInstructors(instructors.map(i => i.id));
      setShowManageInstructorsModal(true);
    } catch (err) {
      alert("Failed to load instructors");
    }
  };

  const saveClassInstructors = async () => {
    try {
      await classAPI.updateClassInstructors(
        selectedClassForInstructors.id,
        classInstructors,
        role
      );
      alert("Registry updated successfully");
      setShowManageInstructorsModal(false);
      fetchInstructorClasses();
    } catch (err) {
      alert("Failed to update registry");
    }
  };

  const handleDeleteTest = async (testId) => {
    if (!window.confirm("Are you sure you want to decommission this examination?")) return;
    try {
      await api.delete(`/tests/${testId}`);
      fetchTests();
      alert("Examination removed from registry");
    } catch (err) {
      alert("Failed to remove examination");
    }
  };

  const handleDownloadTest = async (testId, title) => {
    try {
      const response = await api.get(`/tests/download/${testId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${title || 'test'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Failed to download documentation");
    }
  };

  const logout = () => {
    authLogout();
    navigate("/login");
  };

  const generateOtp = async (armyNo, userName) => {
    try {
      const res = await api.post("/otp/request", { armyNo });
      const generatedOtp = res.data?.otp;
      setOtpPanel({ name: userName || armyNo, armyNo, otp: generatedOtp });
      // Refresh current list
      const roleMap = { students: "User", instructors: "Instructor", examiners: "Examiner", admins: "Admin" };
      if (roleMap[activeTab]) fetchUsers(roleMap[activeTab]);
    } catch (err) {
      alert("Failed to generate OTP");
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const startEdit = async (u) => {
    setEditingUser(u);
    setForm({ ...u, class_id: u.class_id || "" });
    if (u.role === "User" || u.role === "Student" || activeTab === "students") {
      try {
        const classes = isManagement ? await classAPI.getAllClasses() : await classAPI.getAllClasses(instructorId);
        setAllClasses(classes);
      } catch (err) {
        console.error("Error fetching classes:", err);
      }
    }
    setShowModal(true);
  };

  const cancelEdit = () => {
    setEditingUser(null);
    const roleMap = { students: "User", instructors: "Instructor", examiners: "Examiner", admins: "Admin" };
    const defaultRole = roleMap[activeTab] || "User";
    setForm({
      name: "", rank: "", unit: "", course_no: "", army_no: "",
      role: defaultRole,
      status: "", class_id: "",
    });
    setAllClasses([]);
    setShowModal(false);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    try {
      editingUser
        ? await api.put(`/users/${editingUser.id}`, form)
        : await api.post("/users/register", form);
      cancelEdit();
      const roleMap = { students: "User", instructors: "Instructor", examiners: "Examiner", admins: "Admin" };
      if (roleMap[activeTab]) fetchUsers(roleMap[activeTab]);
    } catch {
      alert("Error saving user");
    }
  };

  // Stats calculation
  const stats = useMemo(() => {
    const students = allUsers.filter(u => u.roleLabel === "User");
    const instructors = allUsers.filter(u => u.roleLabel === "Instructor");
    const examiners = allUsers.filter(u => u.roleLabel === "Examiner");
    const activeRetests = retestRequests.filter(r => r.status === 'Pending').length;

    // Fake trend data for charts
    const registrationTrend = [
      { name: 'Jan', count: 12 }, { name: 'Feb', count: 19 },
      { name: 'Mar', count: 15 }, { name: 'Apr', count: 22 },
      { name: 'May', count: 30 }, { name: 'Jun', count: 45 },
    ];

    const roleDistribution = [
      { name: 'Students', value: students.length },
      { name: 'Instructors', value: instructors.length },
      { name: 'Examiners', value: examiners.length },
    ];

    return {
      totalUsers: allUsers.length,
      studentCount: students.length,
      instructorCount: instructors.length,
      examinerCount: examiners.length,
      activeRetests,
      registrationTrend,
      roleDistribution
    };
  }, [allUsers, retestRequests]);

  const filteredData = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return usersInfo.filter(u =>
      u.name?.toLowerCase().includes(query) ||
      u.army_no?.toLowerCase().includes(query) ||
      u.unit?.toLowerCase().includes(query)
    );
  }, [usersInfo, searchQuery]);

  // ─── RENDER HELPER COMPONENTS ───────────────────────────────────────────────────

  const renderClasses = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black text-[#1A0501] tracking-tight">CLASS REGISTRY</h2>
        {isManagement && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-[#1A0501] text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all"
          >
            New Class
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {instructorClasses.map((cls, idx) => (
          <motion.div
            key={cls.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="p-5 rounded-2xl bg-white border border-[#1A0501]/5 shadow-sm hover:border-gold/30 transition-all group"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#FAEEEB] flex items-center justify-center text-[#1A0501] font-black">
                {idx + 1}
              </div>
              <h3 className="font-black text-[#1A0501] tracking-tight group-hover:text-gold transition-colors">{cls.class_name}</h3>
            </div>

            <div className="mb-4">
              <p className="text-[8px] font-black text-[#1A0501]/30 uppercase tracking-widest mb-1">Assigned Staff</p>
              <p className="text-[10px] font-bold text-[#1A0501]/60 truncate">
                {cls.instructor_names || 'Unassigned'}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={() => navigate(`/${cls.id}/docs`)}
                  className="p-2 rounded-lg bg-[#FAEEEB] text-[#1A0501]/60 hover:text-[#1A0501] transition-all"
                  title="Open Class"
                >
                  <FaArrowRight size={12} />
                </button>
                <button
                  onClick={() => navigate(`/${cls.id}/generatetest`)}
                  className="p-2 rounded-lg bg-gold/10 text-gold hover:bg-gold hover:text-white transition-all"
                  title="Generate Test"
                >
                  <FaMagic size={12} />
                </button>
                {isManagement && (
                  <button
                    onClick={() => openManageInstructors(cls)}
                    className="p-2 rounded-lg bg-[#FAEEEB] text-[#1A0501]/60 hover:text-gold transition-all"
                    title="Manage Personnel"
                  >
                    <FaUsers size={12} />
                  </button>
                )}
              </div>
              <span className="text-[8px] font-black text-[#1A0501]/20 uppercase tracking-widest">Protocol ID: {cls.id}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const renderTests = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex justify-between items-center text-[#1A0501]">
        <h2 className="text-xl font-black tracking-tight">EXAMINATION BANK</h2>
        <button
          onClick={() => setShowAddModal(true)} // Reusing add modal logic or similar
          className="px-4 py-2 rounded-xl bg-[#1A0501] text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg flex items-center gap-2"
        >
          <FaPlus /> New Test
        </button>
      </div>
      <div className="space-y-3">
        {tests.map((test, idx) => (
          <motion.div
            key={test.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.03 }}
            className="p-4 rounded-xl bg-white border border-[#1A0501]/5 shadow-sm flex items-center justify-between hover:bg-[#FAEEEB]/50 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 rounded-lg bg-[#FAEEEB] flex items-center justify-center text-[10px] font-black text-[#1A0501]">
                {idx + 1}
              </div>
              <div>
                <h4 className="text-xs font-black text-[#1A0501] group-hover:text-gold transition-colors">{test.title || test.test_title}</h4>
                <p className="text-[9px] font-bold text-[#1A0501]/40 uppercase tracking-widest">{test.class_name || 'General Registry'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleDownloadTest(test.id, test.title || test.test_title)}
                  className="p-2 rounded-lg bg-[#FAEEEB] text-[#1A0501]/40 hover:text-gold transition-all"
                  title="Download Protocol"
                >
                  <FiDownload size={14} />
                </button>
                <button
                  onClick={() => navigate(`/${test.id}/review`)}
                  className="p-2 rounded-lg bg-[#FAEEEB] text-[#1A0501]/40 hover:text-[#1A0501] transition-all"
                  title="View Results"
                >
                  <FaArrowRight size={14} />
                </button>
                {isManagement && (
                  <button
                    onClick={() => handleDeleteTest(test.id)}
                    className="p-2 rounded-lg bg-red-50 text-red-500/40 hover:text-red-500 transition-all"
                    title="Decommission"
                  >
                    <FaTrash size={14} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))}
        {tests.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-[10px] font-black text-[#1A0501]/20 uppercase tracking-widest">No Examinations Found In Registry</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderStatsCard = (title, value, sub, icon, color) => {
    return (
      <motion.div
        whileHover={{ y: -5, scale: 1.01 }}
        className="relative overflow-hidden p-5 rounded-2xl bg-white border border-[#1A0501]/5 shadow-sm group cursor-default"
      >
        <div className="flex items-start justify-between relative z-10">
          <div>
            <p className="text-[#1A0501]/40 text-[9px] font-black uppercase tracking-[0.2em] mb-1">{title}</p>
            <h3 className="text-2xl font-black text-[#1A0501] mb-1 tracking-tighter">{value}</h3>
            <p className="text-[#1A0501]/30 text-[9px] font-medium">{sub}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAEEEB] text-xl shadow-sm" style={{ color }}>
            {icon}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-1.5 text-[9px] font-black text-green-600 uppercase tracking-widest">
            <FaChartLine />
            <span>+12%</span>
          </div>
          <div className="w-10 h-1 bg-[#1A0501]/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "70%" }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="h-full bg-current"
              style={{ color }}
            />
          </div>
        </div>
      </motion.div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {renderStatsCard("Students", stats.studentCount, "Active registration", <FaUserGraduate />, "#D4AF37")}
        {renderStatsCard("Instructors", stats.instructorCount, "Staff members", <FaChalkboardTeacher />, "#8B0000")}
        {renderStatsCard("Examiners", stats.examinerCount, "Validation team", <FaFileSignature />, "#1A0501")}
        {renderStatsCard("Retests", stats.activeRetests, "Pending approval", <FaSync />, "#E2725B")}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 p-6 rounded-2xl bg-white border border-[#1A0501]/5 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-sm font-black text-[#1A0501] uppercase tracking-widest flex items-center gap-2">
              <FaChartLine className="text-gold" /> Performance Trend
            </h4>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.registrationTrend}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#1A0501" opacity={0.2} fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#1A0501" opacity={0.2} fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid rgba(26, 5, 1, 0.1)', borderRadius: '12px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="count" stroke="#D4AF37" strokeWidth={2} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#1A0501]/5 shadow-sm">
          <h4 className="text-sm font-black text-[#1A0501] uppercase tracking-widest mb-6 flex items-center gap-2">
            <FiGrid className="text-red-800" /> User Split
          </h4>
          <div className="h-[240px] w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.roleDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {stats.roleDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center">
              <span className="text-xl font-black text-[#1A0501]">{stats.totalUsers}</span>
              <span className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest">Total</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderUserList = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="relative w-full md:w-96">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1A0501]/20" />
          <input
            type="text"
            placeholder="Search registry..."
            className="w-full bg-white border border-[#1A0501]/10 rounded-xl py-3 pl-12 pr-4 text-[#1A0501] placeholder:text-[#1A0501]/20 outline-none focus:border-gold/50 transition-all text-xs font-bold"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            className="p-3 rounded-xl bg-white border border-[#1A0501]/10 text-[#1A0501]/40 hover:text-[#1A0501] transition-all"
          >
            {viewMode === 'grid' ? <FiList /> : <FiGrid />}
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1A0501] text-white font-black text-[10px] uppercase tracking-[0.2em] hover:scale-105 transition-all shadow-lg active:scale-95"
          >
            <FaPlus /> New {activeTab === 'students' ? 'Student' : 'Staff'}
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredData.map((u, i) => (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.02 }}
              key={u.id}
              className="group p-5 rounded-2xl bg-white border border-[#1A0501]/5 shadow-sm hover:border-gold/30 transition-all relative overflow-hidden"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FAEEEB] flex items-center justify-center text-[#1A0501] font-black text-lg border border-[#1A0501]/5">
                    {u.name?.charAt(0)}
                  </div>
                  <div
                    className="cursor-pointer hover:opacity-70 transition-opacity"
                    onClick={() => activeTab === 'students' ? navigate(`/student/${u.id}`) : null}
                  >
                    <h5 className="text-[#1A0501] font-black text-sm leading-tight mb-0.5">{u.name}</h5>
                    <p className="text-[#1A0501]/30 text-[8px] font-black uppercase tracking-widest">{u.rank || u.Role || "UNRANKED"}</p>
                  </div>
                </div>
                <div className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${u.status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                  {u.status || 'Pending'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5 p-3 rounded-xl bg-[#FAEEEB]/30 border border-[#1A0501]/5">
                <div>
                  <p className="text-[#1A0501]/30 text-[8px] font-black uppercase mb-0.5">Army No</p>
                  <p className="text-[#1A0501] text-[10px] font-black">{u.army_no}</p>
                </div>
                <div>
                  <p className="text-[#1A0501]/30 text-[8px] font-black uppercase mb-0.5">Unit</p>
                  <p className="text-[#1A0501]/70 text-[10px] truncate font-bold">{u.unit || "-"}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Approve button — only for pending */}
                {(u.status === 'Pending' || !u.status) && isManagement && (
                  <button
                    onClick={async () => {
                      try {
                        await api.put(`/users/${u.id}/status`, { status: 'Approved' });
                        const roleMap = { students: 'User', instructors: 'Instructor', examiners: 'Examiner', admins: 'Admin' };
                        if (roleMap[activeTab]) fetchUsers(roleMap[activeTab]);
                      } catch { alert('Approval failed'); }
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-green-50 border border-green-200 text-green-600 hover:bg-green-500 hover:text-white hover:border-green-500 transition-all text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1"
                  >
                    <FaCheck size={10} /> Approve
                  </button>
                )}
                <button
                  onClick={() => startEdit(u)}
                  className="flex-1 py-2.5 rounded-xl bg-white border border-[#1A0501]/10 text-[#1A0501]/40 hover:text-[#1A0501] hover:bg-[#FAEEEB] transition-all text-[9px] font-black uppercase tracking-widest"
                >
                  Edit
                </button>
                <button
                  onClick={() => generateOtp(u.army_no, u.name)}
                  className="p-2.5 rounded-xl bg-[#FAEEEB] text-[#1A0501]/60 hover:text-[#1A0501] transition-all"
                  title="Generate OTP"
                >
                  <FaKey size={12} />
                </button>
                <button
                  onClick={async () => {
                    if (window.confirm(`Delete ${u.name}?`)) {
                      try {
                        await api.delete(`/users/${u.id}`);
                        fetchUsers(activeTab === 'students' ? 'User' : 'Instructor');
                      } catch (err) { alert('Deletion failed'); }
                    }
                  }}
                  className="p-2.5 rounded-xl bg-red-50 text-red-400 hover:bg-red-500 hover:text-white transition-all"
                >
                  <FaTrash size={12} />
                </button>
              </div>

            </motion.div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#1A0501]/10 bg-white shadow-sm">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#1A0501]/5 text-[9px] font-black uppercase tracking-widest text-[#1A0501]/30 bg-[#FAEEEB]/30">
                <th className="px-6 py-4">Officer / Student</th>
                <th className="px-6 py-4">Identity</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-center">Protocol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A0501]/5">
              {filteredData.map((u) => (
                <tr key={u.id} className="hover:bg-[#FAEEEB]/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#FAEEEB] flex items-center justify-center text-[10px] font-black text-[#1A0501]">
                        {u.name?.charAt(0)}
                      </div>
                      <div
                        className="cursor-pointer hover:opacity-70 transition-opacity"
                        onClick={() => activeTab === 'students' ? navigate(`/student/${u.id}`) : null}
                      >
                        <p className="text-xs font-black text-[#1A0501]">{u.name}</p>
                        <p className="text-[8px] font-bold text-[#1A0501]/30 uppercase tracking-widest">{u.rank || u.Role || "Sep"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-[10px] font-bold text-[#1A0501]/60">{u.army_no}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase ${u.status === 'Approved' ? 'text-green-600' : 'text-orange-600'}`}>
                      {u.status || 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-3">
                      {(u.status === 'Pending' || !u.status) && isManagement && (
                        <button
                          onClick={async () => {
                            try {
                              await api.put(`/users/${u.id}/status`, { status: 'Approved' });
                              const roleMap = { students: 'User', instructors: 'Instructor', examiners: 'Examiner', admins: 'Admin' };
                              if (roleMap[activeTab]) fetchUsers(roleMap[activeTab]);
                            } catch { alert('Approval failed'); }
                          }}
                          className="text-green-500 hover:text-green-700 transition-colors"
                          title="Approve"
                        ><FaCheck size={12} /></button>
                      )}
                      <button onClick={() => startEdit(u)} className="text-[#1A0501]/30 hover:text-[#1A0501] transition-colors"><FaEdit size={12} /></button>
                      <button onClick={() => generateOtp(u.army_no, u.name)} className="text-[#1A0501]/30 hover:text-gold transition-colors" title="Generate OTP"><FaKey size={12} /></button>
                      <button onClick={async () => {
                        if (window.confirm(`Delete ${u.name}?`)) {
                          try { await api.delete(`/users/${u.id}`); fetchUsers(activeTab === 'students' ? 'User' : 'Instructor'); }
                          catch { alert('Deletion failed'); }
                        }
                      }} className="text-[#1A0501]/30 hover:text-red-500 transition-colors"><FaTrash size={12} /></button>
                    </div>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderRetestRequests = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
      {retestRequests.length === 0 ? (
        <div className="p-20 text-center rounded-2xl border border-dashed border-[#1A0501]/10 bg-white/50">
          <p className="text-[#1A0501]/20 font-black uppercase tracking-widest text-[10px]">Registry Clear · No Pending Requests</p>
        </div>
      ) : (
        retestRequests.map((req, i) => (
          <motion.div
            key={req.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="p-5 rounded-2xl bg-white border border-[#1A0501]/5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 hover:border-gold/30 transition-all"
          >
            <div className="flex items-center gap-4 flex-1">
              <div className="w-12 h-12 rounded-xl bg-[#FAEEEB] flex items-center justify-center text-[#1A0501]">
                <FiTrendingUp size={20} />
              </div>
              <div>
                <h5 className="text-[#1A0501] font-black text-sm mb-0.5">{req.student_name}</h5>
                <div className="flex gap-3 text-[8px] font-black text-[#1A0501]/30 uppercase tracking-[0.15em]">
                  <span>{req.class_name}</span>
                  <span>•</span>
                  <span>{req.test_title}</span>
                  <span>•</span>
                  <span className="text-red-800">Score: {req.score}/{req.total_questions}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {req.status === 'Pending' ? (
                <>
                  <button
                    onClick={() => handleRetestStatus(req.id, 'Approved')}
                    className="px-5 py-2.5 rounded-xl bg-green-50 text-green-700 font-black text-[9px] uppercase tracking-widest hover:bg-green-600 hover:text-white transition-all shadow-sm"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => handleRetestStatus(req.id, 'Denied')}
                    className="px-5 py-2.5 rounded-xl bg-red-50 text-red-700 font-black text-[9px] uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-sm"
                  >
                    Reject
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="px-5 py-2.5 rounded-xl bg-[#FAEEEB] text-[#1A0501]/40 font-black text-[9px] uppercase tracking-widest border border-[#1A0501]/5">
                    {req.status}
                  </div>
                  {req.status === 'Approved' && (
                    <button
                      onClick={() => navigate(`/${req.class_id}/generatetest?studentId=${req.student_id}&requestId=${req.id}`)}
                      className="px-5 py-2.5 rounded-xl bg-gold text-[#1A0501] font-black text-[9px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg active:scale-95 flex items-center gap-2"
                    >
                      <FaMagic size={10} />
                      Prepare Retest
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ))
      )}
    </div>
  );

  const renderHistoryLogs = () => (
    <div className="animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="overflow-hidden rounded-2xl border border-[#1A0501]/10 bg-white shadow-sm">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[#1A0501]/5 text-[9px] font-black uppercase tracking-widest text-[#1A0501]/30 bg-[#FAEEEB]/30">
              <th className="px-6 py-4">Officer / Student</th>
              <th className="px-6 py-4">Class Designation</th>
              <th className="px-6 py-4">Initial %</th>
              <th className="px-6 py-4">Retest %</th>
              <th className="px-6 py-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A0501]/5">
            {retestHistory.map((h, i) => (
              <tr key={i} className="hover:bg-[#FAEEEB]/30 transition-colors">
                <td className="px-6 py-4 text-xs font-black text-[#1A0501]">{h.student_name}</td>
                <td className="px-6 py-4 text-[10px] font-bold text-[#1A0501]/60">{h.class_name}</td>
                <td className="px-6 py-4 text-[10px] font-black text-red-800">{Math.round((h.score / h.total_questions) * 100)}%</td>
                <td className="px-6 py-4 text-[10px] font-black text-green-700">{Math.round((h.retest_score / h.total_questions) * 100)}%</td>
                <td className="px-6 py-4 text-[10px] text-[#1A0501]/30 font-bold">{new Date(h.retest_submitted_at || h.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderModals = () => (
    <AnimatePresence>
      {(showModal || approvingStudent || showAddModal || showManageInstructorsModal) && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setShowModal(false);
              setApprovingStudent(null);
              setShowAddModal(false);
              setShowManageInstructorsModal(false);
            }}
            className="absolute inset-0 bg-[#1A0501]/20 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-white border border-[#1A0501]/10 rounded-3xl shadow-2xl overflow-hidden p-8"
          >
            <button onClick={() => {
              setShowModal(false);
              setApprovingStudent(null);
              setShowAddModal(false);
              setShowManageInstructorsModal(false);
            }} className="absolute top-6 right-6 text-[#1A0501]/20 hover:text-[#1A0501] transition-colors">
              <FiX size={20} />
            </button>

            {showAddModal && activeTab === 'tests' ? (
              // Test Creation Selection Modal
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-black text-[#1A0501] tracking-tight uppercase">Initiate Examination</h3>
                  <p className="text-[10px] font-black text-[#1A0501]/40 uppercase tracking-widest mt-1">Select class to begin generation protocol</p>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto p-2">
                    {instructorClasses.map(cls => (
                      <button
                        key={cls.id}
                        onClick={() => navigate(`/${cls.id}/generatetest`)}
                        className="w-full p-4 rounded-2xl bg-[#FAEEEB] border border-[#1A0501]/5 text-left hover:border-gold/50 hover:bg-white transition-all group flex items-center justify-between"
                      >
                        <span className="text-xs font-black text-[#1A0501] uppercase tracking-wider">{cls.class_name}</span>
                        <FaArrowRight className="text-[#1A0501]/20 group-hover:text-gold transition-colors" size={12} />
                      </button>
                    ))}
                    {instructorClasses.length === 0 && (
                      <div className="py-10 text-center">
                        <p className="text-[8px] font-black text-[#1A0501]/20 uppercase tracking-widest">No classes available for testing</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : showAddModal ? (
              // New Class Modal
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-black text-[#1A0501] tracking-tight uppercase">Registry Entry</h3>
                  <p className="text-[10px] font-black text-[#1A0501]/40 uppercase tracking-widest mt-1">Creation of new training class</p>
                </div>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Class Designation</label>
                    <input
                      placeholder="e.g. Map Reading Alpha-23"
                      className="w-full bg-[#FAEEEB] border border-[#1A0501]/10 rounded-xl py-4 px-6 text-[#1A0501] font-bold text-sm outline-none focus:border-gold/50 transition-all text-center"
                      value={newClassInputName}
                      onChange={(e) => setNewClassInputName(e.target.value)}
                      autoFocus
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Assign Instructors (Optional)</label>
                    <div className="max-h-48 overflow-y-auto p-4 rounded-xl bg-[#FAEEEB]/50 border border-[#1A0501]/5 space-y-2">
                      {allInstructors.map(inst => (
                        <div key={inst.id} className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-[#1A0501] rounded"
                            checked={selectedInstructorIds.includes(inst.id)}
                            onChange={() => toggleInstructorSelection(inst.id)}
                          />
                          <span className="text-[10px] font-black text-[#1A0501]/60 uppercase tracking-wider">{inst.rank || 'Offr'} {inst.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleCreateClass}
                  className="w-full py-4 rounded-2xl bg-[#1A0501] text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:scale-[1.02] transition-all"
                >
                  Establish Class
                </button>
              </div>
            ) : showManageInstructorsModal ? (
              // Manage Instructors Modal
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-black text-[#1A0501] tracking-tight uppercase">Faculty Management</h3>
                  <p className="text-[10px] font-black text-[#1A0501]/40 uppercase tracking-widest mt-1">Update Personnel for {selectedClassForInstructors?.class_name}</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Assigned Instructors</label>
                  <div className="max-h-64 overflow-y-auto p-4 rounded-xl bg-[#FAEEEB]/50 border border-[#1A0501]/5 space-y-2">
                    {allInstructors.map(inst => (
                      <div key={inst.id} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-[#1A0501] rounded"
                          checked={classInstructors.includes(inst.id)}
                          onChange={() => setClassInstructors(prev => prev.includes(inst.id) ? prev.filter(i => i !== inst.id) : [...prev, inst.id])}
                        />
                        <span className="text-[10px] font-black text-[#1A0501]/60 uppercase tracking-wider">{inst.rank || 'Offr'} {inst.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={saveClassInstructors}
                  className="w-full py-4 rounded-2xl bg-[#1A0501] text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:scale-[1.02] transition-all"
                >
                  Commit Personnel Update
                </button>
              </div>
            ) : approvingStudent ? (
              // Approval Modal Content
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-black text-[#1A0501] tracking-tight uppercase">Officer Approval</h3>
                  <p className="text-[10px] font-black text-[#1A0501]/40 uppercase tracking-widest mt-1">Class Assignment Protocol</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAEEEB]/50 border border-[#1A0501]/5">
                  <p className="text-xs font-bold text-[#1A0501]">Assign <span className="text-gold uppercase">{approvingStudent.name}</span> to a training class to authorize access.</p>
                </div>
                <select
                  className="w-full bg-[#FAEEEB] border border-[#1A0501]/10 rounded-xl py-3 px-5 text-[#1A0501] font-bold text-xs outline-none focus:border-gold/50 transition-all appearance-none"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  <option value="">Select Target Class</option>
                  {instructorClasses.map(cls => <option key={cls.id} value={cls.id}>{cls.class_name}</option>)}
                </select>
                <button
                  onClick={async () => {
                    try {
                      await api.put(`/users/${approvingStudent.id}/status`, { status: "Approved", classId: selectedClassId });
                      setApprovingStudent(null);
                      fetchUsers(activeTab === 'students' ? 'User' : 'Instructor');
                    } catch (err) { alert('Approval failed'); }
                  }}
                  className="w-full py-4 rounded-2xl bg-[#1A0501] text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:scale-[1.02] transition-all"
                  disabled={!selectedClassId}
                >
                  Confirm Assignment
                </button>
              </div>
            ) : (
              // User Form Modal Content
              <form onSubmit={submitForm} className="space-y-6">
                <div>
                  <h3 className="text-xl font-black text-[#1A0501] tracking-tight uppercase">{editingUser ? 'Update Profile' : 'New Registration'}</h3>
                  <p className="text-[10px] font-black text-[#1A0501]/40 uppercase tracking-widest mt-1">Personnel Management System</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Full Name</label>
                    <input name="name" value={form.name} onChange={handleChange} className="w-full bg-[#FAEEEB] border border-[#1A0501]/10 rounded-xl py-3 px-5 text-[#1A0501] font-bold text-xs outline-none focus:border-gold/50 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Rank</label>
                    <select name="rank" value={form.rank} onChange={handleChange} className="w-full bg-[#FAEEEB] border border-[#1A0501]/10 rounded-xl py-3 px-5 text-[#1A0501] font-bold text-xs outline-none focus:border-gold/50 transition-all">
                      <option value="">Select Rank</option>
                      {RANK_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Army Number</label>
                    <input name="army_no" value={form.army_no} onChange={handleChange} className="w-full bg-[#FAEEEB] border border-[#1A0501]/10 rounded-xl py-3 px-5 text-[#1A0501] font-bold text-xs outline-none focus:border-gold/50 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-[#1A0501]/40 uppercase tracking-widest ml-1">Branch / Unit</label>
                    <input name="unit" value={form.unit} onChange={handleChange} className="w-full bg-[#FAEEEB] border border-[#1A0501]/10 rounded-xl py-3 px-5 text-[#1A0501] font-bold text-xs outline-none focus:border-gold/50 transition-all" />
                  </div>
                </div>
                <button type="submit" className="w-full py-4 rounded-2xl bg-[#1A0501] text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:scale-[1.02] transition-all">
                  Commit Changes
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  // ─── MAIN LAYOUT ─────────────────────────────────────────────────────────────

  const renderContent = () => {
    switch (activeTab) {
      case "overview": return renderOverview();
      case "students":
      case "instructors":
      case "examiners":
      case "admins": return renderUserList();
      case "classes": return renderClasses();
      case "tests": return <TestManagement />;
      case "test-maker": return <TestMaker />;
      case "retest": return renderRetestRequests();
      case "history": return renderHistoryLogs();
      default: return renderOverview();
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FAEEEB] text-[#1A0501] font-inter">
      {/* Styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        .font-inter { font-family: 'Inter', sans-serif; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(26, 5, 1, 0.1); border-radius: 10px; }
        .text-gold { color: #D4AF37; }
        .bg-gold { background-color: #D4AF37; }
        body { background-color: #FAEEEB; }
      `}</style>

      {/* Sidebar - Dark Glass Contrast */}
      <aside
        className={`${sidebarCollapsed ? 'w-20' : 'w-64'} h-full bg-[#1A0501] transition-all duration-500 ease-in-out flex flex-col z-50 shadow-2xl relative`}
      >
        <div className="p-6 flex items-center justify-between">
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-center gap-2"
            >
              <div className="w-8 h-8 rounded-lg bg-gold flex items-center justify-center text-[#1A0501] font-black italic text-lg shadow-lg shadow-gold/20">M</div>
              <div>
                <h2 className="text-sm font-black text-white tracking-widest leading-none">Exam Model</h2>
                <p className="text-[7px] text-white/30 font-black uppercase tracking-[0.3em] mt-1">Admin Panel</p>
              </div>
            </motion.div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 rounded-xl bg-white/5 border border-white/5 text-white/40 hover:text-white transition-all ml-auto"
          >
            {sidebarCollapsed ? <FiMenu size={16} /> : <FiX size={16} />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {[
            { id: 'overview', label: 'Dashboard', icon: <FiGrid /> },
            { id: 'students', label: 'Students', icon: <FaUserGraduate /> },
            { id: 'instructors', label: 'Instructors', icon: <FaChalkboardTeacher />, hide: !isManagement },
            { id: 'examiners', label: 'Examiners', icon: <FaFileSignature />, hide: !isManagement },
            { id: 'classes', label: 'Classes', icon: <FaUsers /> },
            { id: 'test-maker', label: 'Test Maker', icon: <FaMagic />, hide: role !== "Examiner" },
            { id: 'tests', label: 'Exam Bank', icon: <FaFileSignature /> },
            { id: 'retest', label: 'Requests', icon: <FaSync />, badge: retestRequests.filter(r => r.status === 'Pending').length, hide: role !== 'Examiner' },
            { id: 'history', label: 'Protocol Logs', icon: <FaDatabase />, hide: !isManagement },
          ].map(item => !item.hide && (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all relative ${activeTab === item.id ? 'bg-[#FAEEEB] text-[#1A0501] font-black shadow-lg shadow-black/20' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
            >
              <span className="text-base">{item.icon}</span>
              {!sidebarCollapsed && <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>}
              {item.badge > 0 && !sidebarCollapsed && (
                <span className="ml-auto px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[8px] font-black">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/10">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-red-500/60 hover:text-red-500 hover:bg-red-500/5 transition-all"
          >
            <FaSignOutAlt size={16} />
            {!sidebarCollapsed && <span className="text-[10px] font-black uppercase tracking-widest">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 h-full overflow-y-auto relative">
        <header className="sticky top-0 z-40 bg-[#FAEEEB]/80 backdrop-blur-md px-10 py-6 border-b border-[#1A0501]/5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#1A0501] tracking-tighter uppercase">{activeTab}</h1>
            <div className="flex items-center gap-2 mt-1">
              {/* <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> */}
              {/* <p className="text-[9px] text-[#1A0501]/40 font-black uppercase tracking-[0.2em]">Operational Pulse</p> */}
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-[8px] text-[#1A0501]/30 font-black uppercase tracking-widest">{role}</p>
              <p className="text-xs font-black text-[#1A0501]">{localStorage.getItem("name") || "Officer"}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#1A0501] border-2 border-gold/20 flex items-center justify-center text-gold">
              <FaUsers />
            </div>
          </div>
        </header>

        <div className="p-10 max-w-[1600px] mx-auto pb-32">
          {renderContent()}
        </div>
      </main>

      {/* Modals Container */}
      {renderModals()}

      {/* ── OTP Display Panel ── */}
      <AnimatePresence>
        {otpPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1A0501]/70 backdrop-blur-sm p-6"
            onClick={() => setOtpPanel(null)}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 24 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="relative w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-7 pt-7 pb-5 border-b border-black/5" style={{ background: 'linear-gradient(135deg,#1A0501 0%,#2d0a02 100%)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#D4AF37] flex items-center justify-center shadow-lg">
                      <FaKey size={14} className="text-[#1A0501]" />
                    </div>
                    <div>
                      <p className="text-[8px] font-black uppercase tracking-[0.2em] text-[#D4AF37]/70">OTP Generated</p>
                      <p className="text-xs font-black text-white mt-0.5 truncate max-w-[180px]">{otpPanel.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setOtpPanel(null)}
                    className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/10 transition-all"
                  >
                    <FiX size={16} />
                  </button>
                </div>
              </div>

              {/* OTP Body */}
              <div className="px-7 py-8 flex flex-col items-center">
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1A0501]/30 mb-4">One-Time Password</p>
                <div
                  className="w-full py-5 rounded-2xl flex items-center justify-center cursor-pointer select-all group relative"
                  style={{ background: 'linear-gradient(135deg,#FAEEEB,#f5e0d5)', border: '2px solid #D4AF37' }}
                  onClick={() => { navigator.clipboard.writeText(otpPanel.otp); }}
                  title="Click to copy"
                >
                  <span className="text-4xl font-black tracking-[0.4em] text-[#1A0501] pl-4">{otpPanel.otp}</span>
                  <span className="absolute top-2 right-3 text-[8px] font-black uppercase tracking-widest text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity">Copy</span>
                </div>
                <p className="mt-3 text-[8px] font-bold text-[#1A0501]/30 text-center">Army No: <span className="text-[#1A0501]/50 font-black">{otpPanel.armyNo}</span></p>
                <p className="mt-1 text-[8px] text-[#1A0501]/20 font-bold text-center">Share this OTP with the student to reset their password</p>
              </div>

              {/* Footer */}
              <div className="px-7 pb-6 flex gap-3">
                <button
                  onClick={() => { navigator.clipboard.writeText(otpPanel.otp); }}
                  className="flex-1 py-3 rounded-xl bg-[#D4AF37] text-[#1A0501] text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  <FaKey size={10} /> Copy OTP
                </button>
                <button
                  onClick={() => setOtpPanel(null)}
                  className="px-5 py-3 rounded-xl bg-[#FAEEEB] text-[#1A0501]/50 text-[9px] font-black uppercase tracking-widest hover:bg-[#1A0501]/5 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}