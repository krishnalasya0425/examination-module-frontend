import React, { useEffect } from "react";
import { useRoutes, useLocation, Navigate } from "react-router-dom";
import RouteConfig from "./RouteConfig";
import Header from "../components/Header";
import { useAuth } from "../context/AuthContext";

export default function MainLayout() {

  const role = localStorage.getItem("role")

  const location = useLocation();

  // Store last visited page
  useEffect(() => {
    localStorage.setItem("lastPage", location.pathname);
  }, [location]);

  // Filter routes based on role
  const allowedRoutes = RouteConfig.filter(
    route => !route.roles || route.roles.includes(role)
  );

  const routes = useRoutes(allowedRoutes);

  // Check if user is authorized to access route
  const currentRoute = RouteConfig.find(r => r.path === location.pathname);
  const isAuthorized =
    !currentRoute || !currentRoute.roles || currentRoute.roles.includes(role);

  if (!isAuthorized) {
    return <Navigate to="/" replace />;
  }

  const isDashboard = ['/dashboard', '/super-admin-dashboard', '/examiner-dashboard', '/student-dashboard', '/as'].includes(location.pathname);
  const isUnifiedView = location.pathname === '/classes' || location.pathname === '/test-maker' || location.pathname === '/scores' || location.pathname.includes('/docs') || location.pathname.includes('/review');
  const isTestPage = location.pathname.endsWith('/questions');

  const hideHeader = isTestPage || isDashboard || isUnifiedView;

  return (
    <div className={`w-screen h-screen flex flex-col text-black overflow-hidden ${hideHeader ? 'bg-[#1A0501]' : 'bg-gradient-to-br from-green-50 to-green-100'}`}>
      {!hideHeader && <Header role={role} />}
      <div className={`flex-grow overflow-auto ${hideHeader ? '' : 'bg-gradient-to-br from-green-50 to-green-100'}`}>
        {routes}
      </div>
    </div>
  );
}
