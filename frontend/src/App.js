import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { StaffRoute, AdminRoute, ClientRoute, PublicRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import OrdersList from './pages/orders/OrdersList';
import NewOrder from './pages/orders/NewOrder';
import OrderHub from './pages/orders/OrderHub';
import CustomersList from './pages/customers/CustomersList';
import CustomerHub from './pages/customers/CustomerHub';
import Inventory from './pages/Inventory';
import Services from './pages/Services';
import EmployeesList from './pages/employees/EmployeesList';
import EmployeeHub from './pages/employees/EmployeeHub';
import Financials from './pages/Financials';
import ClientDashboard from './pages/client/ClientDashboard';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />

            {/* Client Portal */}
            <Route path="/client/dashboard" element={<ClientRoute><ClientDashboard /></ClientRoute>} />

            {/* Staff Routes */}
            <Route element={<StaffRoute><Layout /></StaffRoute>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/orders" element={<OrdersList />} />
              <Route path="/orders/new" element={<NewOrder />} />
              <Route path="/orders/:id" element={<OrderHub />} />
              <Route path="/customers" element={<CustomersList />} />
              <Route path="/customers/:id" element={<CustomerHub />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/services" element={<Services />} />
              <Route path="/employees" element={<AdminRoute><EmployeesList /></AdminRoute>} />
              <Route path="/employees/:id" element={<AdminRoute><EmployeeHub /></AdminRoute>} />
              <Route path="/financials" element={<AdminRoute><Financials /></AdminRoute>} />
            </Route>

            {/* Catch-all */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
