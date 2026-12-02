import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import JobList from './pages/JobList'
import JobDetail from './pages/JobDetail'
import AddJob from './pages/AddJob'
import JobSearch from './pages/JobSearch'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import ProtectedRoute from './ProtectedRoutes'
import PublicOnlyRoute from './PublicOnlyRoute'
import PageNotFound from './pages/PageNotFound'
import ForgotPassword from './pages/ForgotPassword'
import LandingPage from './pages/LandingPage'

export default function pageRoutes() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route element={<PublicOnlyRoute />}>
                    <Route path="/" element={<LandingPage />} />
                </Route>
                <Route element={<ProtectedRoute />}>
                    <Route path="dashboard" element={<JobList />} />
                    <Route path="search" element={<JobSearch />} />
                    <Route path="addjob" element={<AddJob />} />
                    <Route path="jobs/:id" element={<JobDetail />} />
                    <Route path="profile" element={<Profile />} />
                </Route>
            </Route>
            <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>
            <Route path="*" element={<PageNotFound />} />
        </Routes>

    )
}