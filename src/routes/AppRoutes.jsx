

import React from "react";
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from '../pages/Login';
import ForgotPassword from '../pages/ForgotPassword';
import MainLayout from './Mainlayout';
import { useAuth} from '../context/AuthContext';
import Register from "../pages/Register";
import LandingPage from "../pages/LandingPage";


const AppRoutes = () => {
   const { user, loading } = useAuth();

  if (loading) return <div>Loading...</div>; // prevents redirect
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgotpassword" element={<ForgotPassword />} />
      <Route path="/register" element={<Register />} />

      {user ? (
        <Route path="/*" element={<MainLayout />} />
      ) : (
        <Route path="*" element={<Navigate to="/login" />} />
      )}
    </Routes>
  );
};

export default AppRoutes;


