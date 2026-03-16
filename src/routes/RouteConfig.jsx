import React from "react";
import ForgotPassword from "../pages/ForgotPassword";
import AdminDashboard from "../pages/Admin/AdminDashboard";
import Classes from "../pages/Instructor/Classes";
import Docs from "../pages/Instructor/Docs";
import Test from "../components/TestQuestions";
import TestMaker from "../components/ParseQuestions";
import StudentDashboard from "../pages/StudentDashboard";
import GenerateTest from "../components/GenerateTest";
import Scoremodal from "../components/Scoremodal";
import ClassWiseScore from "../components/ClassWiseScore";
import TestReview from "../components/TestReview";
import StudentDetails from "../pages/Admin/StudentDetails";
import Subtopics from "../components/Subtopics";
import SubtopicsPage from "../components/SubtopicsPageProgress";

// ─── Role Constants ────────────────────────────────────────────────────────────
// SuperAdmin  - EdgeForce company
// Admin       - Head given the application by SuperAdmin
// Instructor  - Manages classroom data
// Examiner    - Manages test creation & validation
// User        - Writes/takes the test
// ──────────────────────────────────────────────────────────────────────────────

const MANAGEMENT = ['SuperAdmin', 'Admin'];
const STAFF      = ['SuperAdmin', 'Admin', 'Instructor', 'Examiner'];
const ALL_AUTH   = ['SuperAdmin', 'Admin', 'Instructor', 'Examiner', 'User'];

// Legacy role names (kept for backward-compat during transition)
const LEGACY_ADMIN  = [...MANAGEMENT, 'admin'];
const LEGACY_STAFF  = [...STAFF, 'Instructor'];
const LEGACY_ALL    = [...ALL_AUTH, 'Student'];

const routesConfig = [
  // Public routes (no role restriction)
  { path: '/forgotpassword', element: <ForgotPassword /> },

  // SuperAdmin dashboard (EdgeForce) — reuses AdminDashboard UI until dedicated page is built
  {
    path: '/super-admin-dashboard',
    element: <AdminDashboard />,
    roles: ['SuperAdmin'],
    label: 'SuperAdmin Dashboard'
  },

  // Admin & Management dashboard
  {
    path: '/dashboard',
    element: <AdminDashboard />,
    roles: [...MANAGEMENT, 'Instructor', 'Examiner', 'admin'],
    label: 'Dashboard'
  },

  // Examiner dashboard — reuses AdminDashboard UI until dedicated page is built
  {
    path: '/examiner-dashboard',
    element: <AdminDashboard />,
    roles: ['Examiner'],
    label: 'Examiner Dashboard'
  },

  // User (student) dashboard
  {
    path: '/student-dashboard',
    element: <StudentDashboard />,
    roles: ['User', 'Student'],
    label: 'Dashboard'
  },
  { path: '/as', element: <StudentDashboard />, roles: ['User', 'Student'] },

  // Student/User details (viewed by management & instructors)
  {
    path: '/student/:studentId',
    element: <StudentDetails />,
    roles: [...MANAGEMENT, 'Instructor', 'admin']
  },

  // Classes - visible to all
  {
    path: '/classes',
    element: <Classes />,
    roles: [...ALL_AUTH, 'Student', 'admin'],
    label: 'Classes'
  },

  // Docs - visible to all
  {
    path: '/:classId/docs',
    element: <Docs />,
    roles: [...ALL_AUTH, 'Student', 'admin']
  },

  // Student progress
  {
    path: '/:classId/:studentId/progress',
    element: <SubtopicsPage />,
    roles: [...ALL_AUTH, 'Student', 'admin']
  },

  // Subtopics management (staff only)
  {
    path: '/:classId/subtopics',
    element: <Subtopics />,
    roles: [...MANAGEMENT, 'Instructor', 'Examiner', 'admin']
  },

  // Test generation (Examiner + management + Instructor)
  {
    path: '/:classId/generatetest',
    element: <GenerateTest />,
    roles: [...MANAGEMENT, 'Instructor', 'Examiner', 'admin']
  },

  // Test Maker tool
  {
    path: '/test-maker',
    element: <TestMaker />,
    roles: ['Instructor', 'Examiner', ...MANAGEMENT, 'admin'],
    label: 'Test Maker'
  },

  // Taking a test (User only)
  {
    path: '/:testId/questions',
    element: <Test />,
    roles: ['User', 'Student']
  },

  // Review scores
  {
    path: '/:testId/review',
    element: <ClassWiseScore />,
    roles: [...ALL_AUTH, 'Student', 'admin']
  },

  // Scores
  {
    path: '/scores',
    element: <Scoremodal />,
    roles: [...ALL_AUTH, 'Student', 'admin'],
    label: 'Tests'
  },

  // Test review detail
  {
    path: '/review/:test_set_id/:student_id',
    element: <TestReview />,
    roles: [...ALL_AUTH, 'Student', 'admin']
  },
];

export default routesConfig;