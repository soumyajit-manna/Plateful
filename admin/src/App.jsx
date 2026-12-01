import React from 'react'
import Navbar from './components/Navbar/Navbar'
import Sidebar from './components/Sidebar/Sidebar'
import { Route, Routes } from 'react-router-dom'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import Login from './pages/Login/Login'
import { adminTokenKey } from './utils/adminApi'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App = () => {

  const url = 'https://plateful-ymms.onrender.com'
  const [token, setToken] = React.useState(() => sessionStorage.getItem(adminTokenKey))

  const handleLogin = (adminToken) => {
    sessionStorage.setItem(adminTokenKey, adminToken)
    setToken(adminToken)
  }

  const handleLogout = () => {
    sessionStorage.removeItem(adminTokenKey)
    setToken(null)
  }

  if (!token) {
    return (
      <>
        <ToastContainer />
        <Login url={url} onLogin={handleLogin} />
      </>
    )
  }

  return (
    <div>
      <ToastContainer />
      <Navbar onLogout={handleLogout} />
      <hr />
      <div className='app-content'>
        <Sidebar />
        <Routes>
          <Route path='/add' element={<Add url={url} />} />
          <Route path='/list' element={<List url={url} />} />
          <Route path='/orders' element={<Orders url={url} />} />
        </Routes>
      </div>

    </div>
  )
}

export default App
